import { NextResponse } from 'next/server'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import {
  calculateOrderTotals,
  checkoutInputSchema,
  DEFAULT_SHIPPING_RULE,
  roundGbp,
} from '@/lib/admin/orders'
import {
  buildOrderCheckoutLineItems,
  getStripeServerClient,
  isStripeCheckoutConfigured,
} from '@/lib/payments/stripe-client'
import { getCustomerSessionContext } from '@/lib/customer/auth'
import { getCustomerEntitlementContext } from '@/lib/customer/entitlements'
import {
  evaluateEnhancedDelivery,
  evaluateMemberProductPrice,
  hasCustomerBenefitEntitlement,
  loadActiveBenefitsConfig,
  recordMemberBenefitUsage,
} from '@/lib/customer/benefits'

export async function POST(req: Request) {
  const db = createSupabaseServiceClient()
  if (!db) {
    return NextResponse.json(
      { ok: false, error: 'Checkout service is awaiting Supabase configuration.' },
      { status: 503 }
    )
  }

  const parsed = checkoutInputSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Invalid checkout payload.', details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const input = parsed.data
  const normalizedEmail = input.customerEmail.trim().toLowerCase()

  // 1. Idempotency check: prevent duplicate order creation on retries
  const { data: existingOrder } = await db
    .from('orders')
    .select(
      'id, order_number, status, payment_status, subtotal_gbp, discount_total_gbp, shipping_total_gbp, vat_total_gbp, total_gbp, reservation_expires_at, stripe_checkout_session_id'
    )
    .eq('idempotency_key', input.idempotencyKey)
    .maybeSingle()

  const stripeEnv = isStripeCheckoutConfigured()

  if (existingOrder) {
    let clientSecret: string | null = null
    if (
      existingOrder.status === 'pending_payment' &&
      existingOrder.stripe_checkout_session_id &&
      stripeEnv.configured
    ) {
      const stripe = getStripeServerClient()
      if (stripe) {
        const existingSession = await stripe.checkout.sessions
          .retrieve(existingOrder.stripe_checkout_session_id)
          .catch(() => null)
        clientSecret = existingSession?.client_secret ?? null
      }
    }
    return NextResponse.json({
      ok: true,
      deduplicated: true,
      order: existingOrder,
      clientSecret,
      stripeConfigured: stripeEnv.configured,
      stripeMode: stripeEnv.mode,
    })
  }

  // 2. Resolve default stock location, shipping rule, and tax classes from DB
  const [locRes, shipRes, taxRes] = await Promise.all([
    db.from('stock_locations').select('id').eq('is_default', true).single(),
    db
      .from('shipping_methods')
      .select('base_rate_gbp, free_threshold_gbp, excluded_shipping_classes')
      .eq('is_default', true)
      .eq('is_active', true)
      .maybeSingle(),
    db.from('tax_classes').select('code, rate').eq('is_active', true),
  ])

  const defaultLoc = locRes.data
  if (!defaultLoc) {
    return NextResponse.json({ ok: false, error: 'No default stock location configured.' }, { status: 500 })
  }

  const shippingRule = shipRes.data
    ? {
        baseRateGbp: Number(shipRes.data.base_rate_gbp),
        freeThresholdGbp:
          shipRes.data.free_threshold_gbp !== null
            ? Number(shipRes.data.free_threshold_gbp)
            : null,
        excludedShippingClasses: shipRes.data.excluded_shipping_classes ?? [],
      }
    : DEFAULT_SHIPPING_RULE

  const taxRateMap = new Map<string, number>(
    (taxRes.data ?? []).map((t: any) => [t.code, Number(t.rate)])
  )

  // 3. Upsert customer record by normalized email (prevents duplicate customers)
  const nameParts = input.customerName.trim().split(/\s+/)
  const { data: customer } = await db
    .from('customers')
    .upsert(
      {
        email: normalizedEmail,
        first_name: nameParts[0] || input.customerName,
        last_name: nameParts.slice(1).join(' ') || null,
        phone: input.customerPhone ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'email' }
    )
    .select('id')
    .single()

  // 4. Load authoritative variants & product tax classes
  const sortedItems = [...input.items].sort((a, b) => a.variantId.localeCompare(b.variantId))
  const variantIds = sortedItems.map((i) => i.variantId)

  const { data: variants, error: varErr } = await db
    .from('product_variants')
    .select(
      `
      id, product_id, sku, title, price_gbp, cost_price_gbp, shipping_class, is_active,
      products ( id, name, status, tax_class, category_id, brand_id )
    `
    )
    .in('id', variantIds)

  if (varErr || !variants || variants.length !== variantIds.length) {
    return NextResponse.json(
      { ok: false, error: 'One or more requested variants could not be found.' },
      { status: 400 }
    )
  }

  // 4b. Resolve authenticated customer session & Peak Club Plus benefits server-side
  const sessionCtx = await getCustomerSessionContext()
  const entitlementCtx =
    sessionCtx.status === 'authenticated' && sessionCtx.customer
      ? await getCustomerEntitlementContext(sessionCtx.customer)
      : null
  const benefitsConfig = await loadActiveBenefitsConfig()
  const hasMemberPricing = hasCustomerBenefitEntitlement(entitlementCtx, 'member_product_pricing')
  const hasEnhancedDelivery = hasCustomerBenefitEntitlement(entitlementCtx, 'enhanced_delivery')

  const variantMap = new Map(variants.map((v: any) => [v.id, v]))
  const calcLines = []
  const snapshotItems = []
  const deliveryLines = []
  let memberPricingSavingsTotal = 0
  const appliedMemberRules: Array<{ ruleId: string; ruleName: string; savingsGbp: number }> = []

  // Pre-check discount code if provided so non-stacking best-offer rule can be evaluated accurately
  let promoEstimateRatio = 0
  if (input.discountCode) {
    const codeUpper = input.discountCode.trim().toUpperCase()
    const { data: preDisc } = await db
      .from('discounts')
      .select('discount_type, value')
      .eq('code', codeUpper)
      .maybeSingle()
    if (preDisc && preDisc.discount_type === 'percentage') {
      promoEstimateRatio = Math.max(0, Number(preDisc.value ?? 0)) / 100
    }
  }

  for (const reqItem of sortedItems) {
    const v: any = variantMap.get(reqItem.variantId)
    if (!v || !v.is_active || v.products?.status !== 'published') {
      return NextResponse.json(
        { ok: false, error: `Variant ${v?.sku ?? reqItem.variantId} is not available for purchase.` },
        { status: 400 }
      )
    }

    const baseUnitPrice = Number(v.price_gbp)
    const taxCode = v.products?.tax_class ?? 'standard_vat_20'
    const taxRate = taxRateMap.get(taxCode) ?? (taxCode === 'standard_vat_20' ? 0.2 : 0)
    const promoPerUnit = promoEstimateRatio > 0 ? roundGbp(baseUnitPrice * promoEstimateRatio) : 0

    const memberEval = evaluateMemberProductPrice(
      {
        productId: v.product_id,
        variantId: v.id,
        categoryId: v.products?.category_id ?? null,
        brandId: v.products?.brand_id ?? null,
        unitPriceGbp: baseUnitPrice,
        costPriceGbp: v.cost_price_gbp !== null ? Number(v.cost_price_gbp) : null,
        taxRatePct: taxRate * 100,
        quantity: reqItem.qty,
        promoDiscountPerUnitGbp: promoPerUnit,
      },
      benefitsConfig.pricingRules,
      hasMemberPricing
    )

    const effectiveUnitPrice = memberEval.eligible ? memberEval.memberUnitPriceGbp : baseUnitPrice
    if (memberEval.eligible && memberEval.appliedRuleId) {
      memberPricingSavingsTotal = roundGbp(memberPricingSavingsTotal + memberEval.totalMemberSavingsGbp)
      appliedMemberRules.push({
        ruleId: memberEval.appliedRuleId,
        ruleName: memberEval.appliedRuleName ?? 'Member Pricing',
        savingsGbp: memberEval.totalMemberSavingsGbp,
      })
    }

    const lineGross = roundGbp(effectiveUnitPrice * reqItem.qty)
    const vatAmount = taxRate > 0 ? roundGbp(lineGross - lineGross / (1 + taxRate)) : 0

    calcLines.push({
      unitPriceGbp: effectiveUnitPrice,
      qty: reqItem.qty,
      taxRate,
      shippingClass: v.shipping_class ?? 'standard',
    })
    deliveryLines.push({
      productId: v.product_id,
      categoryId: v.products?.category_id ?? null,
      shippingClass: v.shipping_class ?? 'standard',
      lineTotalGbp: lineGross,
    })
    snapshotItems.push({
      product_id: v.product_id,
      variant_id: v.id,
      location_id: defaultLoc.id,
      product_name: v.products.name,
      variant_title: v.title,
      sku: v.sku,
      unit_price_gbp: effectiveUnitPrice,
      unit_cost_gbp: v.cost_price_gbp !== null ? Number(v.cost_price_gbp) : null,
      tax_rate: taxRate,
      vat_amount_gbp: vatAmount,
      discount_amount_gbp: memberEval.totalMemberSavingsGbp,
      line_total_gbp: lineGross,
      qty_ordered: reqItem.qty,
    })
  }

  const baseTotals = calculateOrderTotals(calcLines, shippingRule)
  const deliveryEval = evaluateEnhancedDelivery(
    deliveryLines,
    input.shippingAddress?.postcode,
    benefitsConfig.deliveryPolicy,
    hasEnhancedDelivery,
    baseTotals.shippingTotalGbp
  )

  const effectiveShippingGbp = deliveryEval.qualifiesForPlusFree
    ? deliveryEval.shippingFeeGbp
    : baseTotals.shippingTotalGbp

  const totals = {
    ...baseTotals,
    shippingTotalGbp: effectiveShippingGbp,
    totalGbp: roundGbp(baseTotals.subtotalGbp + effectiveShippingGbp),
  }
  const orderNumber = `PB-${Date.now().toString().slice(-6)}`
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString()

  // 5. Create pending_payment order
  const { data: order, error: orderErr } = await db
    .from('orders')
    .insert({
      order_number: orderNumber,
      idempotency_key: input.idempotencyKey,
      customer_id: customer?.id ?? null,
      customer_email: normalizedEmail,
      customer_name: input.customerName,
      customer_phone: input.customerPhone ?? null,
      shipping_address: input.shippingAddress,
      billing_address: input.shippingAddress,
      status: 'pending_payment',
      payment_status: 'unpaid',
      discount_code: input.discountCode ?? null,
      subtotal_gbp: totals.subtotalGbp,
      discount_total_gbp: totals.discountTotalGbp,
      shipping_total_gbp: totals.shippingTotalGbp,
      vat_total_gbp: totals.vatTotalGbp,
      total_gbp: totals.totalGbp,
      reservation_expires_at: expiresAt,
    })
    .select(
      'id, order_number, status, payment_status, subtotal_gbp, discount_total_gbp, shipping_total_gbp, vat_total_gbp, total_gbp, reservation_expires_at'
    )
    .single()

  if (orderErr || !order) {
    return NextResponse.json(
      { ok: false, error: orderErr?.message ?? 'Failed to create order.' },
      { status: 500 }
    )
  }

  // 6. Single-transaction atomic basket reservation via reserve_order_stock()
  const { error: resErr } = await db.rpc('reserve_order_stock', {
    p_order_id: order.id,
    p_lines: snapshotItems.map((si) => ({
      variant_id: si.variant_id,
      location_id: si.location_id,
      qty: si.qty_ordered,
    })),
    p_actor_id: null,
    p_actor_type: 'customer',
  })

  if (resErr) {
    await db
      .from('orders')
      .update({
        status: 'cancelled',
        cancellation_reason: 'insufficient_stock',
        cancelled_at: new Date().toISOString(),
      })
      .eq('id', order.id)

    return NextResponse.json({ ok: false, error: resErr.message }, { status: 409 })
  }

  // 6b. Server-side atomic discount reservation (if discountCode provided)
  if (input.discountCode) {
    const codeUpper = input.discountCode.trim().toUpperCase()
    const { data: discRow } = await db
      .from('discounts')
      .select('id, discount_type, value, min_order_gbp')
      .eq('code', codeUpper)
      .maybeSingle()

    if (!discRow || totals.subtotalGbp < Number(discRow.min_order_gbp ?? 0)) {
      // Roll back inventory reservation if invalid discount code was supplied
      for (const si of snapshotItems) {
        await db.rpc('release_variant_stock', {
          p_variant_id: si.variant_id,
          p_location_id: si.location_id,
          p_qty: si.qty_ordered,
          p_order_id: order.id,
          p_actor_id: null,
          p_actor_type: 'system',
          p_idempotency_key: `disc_rollback:${order.id}:${si.variant_id}`,
        })
      }
      await db
        .from('orders')
        .update({ status: 'cancelled', cancellation_reason: 'invalid_discount', cancelled_at: new Date().toISOString() })
        .eq('id', order.id)

      return NextResponse.json({ ok: false, error: 'Discount code is invalid or minimum spend not met.' }, { status: 400 })
    }

    const discAmount =
      discRow.discount_type === 'percentage'
        ? roundGbp((totals.subtotalGbp * Number(discRow.value)) / 100)
        : discRow.discount_type === 'fixed_gbp'
          ? Math.min(totals.subtotalGbp, Number(discRow.value))
          : 0

    const { error: discErr } = await db.rpc('reserve_discount_atomic', {
      p_discount_id: discRow.id,
      p_order_id: order.id,
      p_customer_email: normalizedEmail,
      p_discount_amount_gbp: discAmount,
    })

    if (discErr) {
      for (const si of snapshotItems) {
        await db.rpc('release_variant_stock', {
          p_variant_id: si.variant_id,
          p_location_id: si.location_id,
          p_qty: si.qty_ordered,
          p_order_id: order.id,
          p_actor_id: null,
          p_actor_type: 'system',
          p_idempotency_key: `disc_rollback:${order.id}:${si.variant_id}`,
        })
      }
      await db
        .from('orders')
        .update({ status: 'cancelled', cancellation_reason: 'discount_limit_reached', cancelled_at: new Date().toISOString() })
        .eq('id', order.id)

      return NextResponse.json({ ok: false, error: discErr.message }, { status: 409 })
    }

    if (discAmount > 0) {
      await db
        .from('orders')
        .update({
          discount_total_gbp: discAmount,
          total_gbp: roundGbp(Math.max(0, totals.totalGbp - discAmount)),
        })
        .eq('id', order.id)
    }
  }

  // 7. Persist immutable order_items snapshots
  await db.from('order_items').insert(
    snapshotItems.map((si) => ({ ...si, order_id: order.id }))
  )

  // 7b. Record Peak Club Plus benefit usages for reporting & audit
  if (entitlementCtx?.customer) {
    if (memberPricingSavingsTotal > 0) {
      await recordMemberBenefitUsage({
        customerId: entitlementCtx.customer.id,
        subscriptionId: entitlementCtx.subscription?.id ?? null,
        orderId: order.id,
        benefitKey: 'member_product_pricing',
        discountGbp: memberPricingSavingsTotal,
        metadata: { rulesApplied: appliedMemberRules },
      })
    }
    if (deliveryEval.deliverySavingsGbp > 0) {
      await recordMemberBenefitUsage({
        customerId: entitlementCtx.customer.id,
        subscriptionId: entitlementCtx.subscription?.id ?? null,
        orderId: order.id,
        benefitKey: 'enhanced_delivery',
        shippingSubsidyGbp: deliveryEval.deliverySavingsGbp,
        metadata: { policyId: deliveryEval.appliedPolicyId, policyName: deliveryEval.appliedPolicyName },
      })
    }
  }

  const { data: finalOrder } = await db
    .from('orders')
    .select(
      'id, order_number, status, payment_status, subtotal_gbp, discount_total_gbp, shipping_total_gbp, vat_total_gbp, total_gbp, reservation_expires_at'
    )
    .eq('id', order.id)
    .single()

  const orderSummary = finalOrder ?? order

  // 8. Create Stripe Embedded Checkout Session (Test or verified Live Mode)
  let clientSecret: string | null = null
  let stripeSessionId: string | null = null
  const stripeConfigured = stripeEnv.configured

  if (stripeConfigured) {
    const stripe = getStripeServerClient()
    if (stripe) {
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://127.0.0.1:3000'
      const lineItems = buildOrderCheckoutLineItems({
        orderNumber: orderSummary.order_number,
        totalGbp: Number(orderSummary.total_gbp),
        subtotalGbp: Number(orderSummary.subtotal_gbp ?? totals.subtotalGbp),
        shippingTotalGbp: Number(orderSummary.shipping_total_gbp ?? totals.shippingTotalGbp),
        discountTotalGbp: Number(orderSummary.discount_total_gbp ?? totals.discountTotalGbp),
        items: snapshotItems,
      })

      const session = await stripe.checkout.sessions.create(
        {
          ui_mode: 'embedded',
          mode: 'payment',
          customer_email: normalizedEmail,
          client_reference_id: orderSummary.id,
          line_items: lineItems,
          return_url: `${siteUrl}/checkout/return?session_id={CHECKOUT_SESSION_ID}`,
          metadata: {
            order_id: orderSummary.id,
            order_number: orderSummary.order_number,
            channel: 'online',
          },
          payment_intent_data: {
            metadata: {
              order_id: orderSummary.id,
              order_number: orderSummary.order_number,
              channel: 'online',
            },
          },
        },
        { idempotencyKey: `pk-checkout-${orderSummary.id}` }
      )

      clientSecret = session.client_secret
      stripeSessionId = session.id

      await db
        .from('orders')
        .update({ stripe_checkout_session_id: session.id })
        .eq('id', orderSummary.id)
    }
  }

  return NextResponse.json(
    {
      ok: true,
      order: orderSummary,
      clientSecret,
      sessionId: stripeSessionId,
      stripeConfigured,
      stripeMode: stripeEnv.mode,
    },
    { status: 201 }
  )
}
