import { NextResponse } from 'next/server'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import {
  calculateOrderTotals,
  checkoutInputSchema,
  DEFAULT_SHIPPING_RULE,
  roundGbp,
} from '@/lib/admin/orders'
import { getStripeServerClient, isStripeCheckoutConfigured } from '@/lib/payments/stripe-client'
import { computeOrderVat } from '@/lib/checkout/vat'
import {
  cancelUnpaidOrder,
  checkoutFingerprint,
  holdExpiry,
  openCheckoutSession,
  ORDER_COLUMNS,
  publicOrder,
} from '@/lib/checkout/session'
import { getClientIp, isRateLimited } from '@/lib/rate-limit'
import { getCustomerSessionContext } from '@/lib/customer/auth'
import { getCustomerEntitlementContext } from '@/lib/customer/entitlements'
import {
  evaluateEnhancedDelivery,
  evaluateMemberProductPrice,
  hasCustomerBenefitEntitlement,
  loadActiveBenefitsConfig,
  recordMemberBenefitUsage,
} from '@/lib/customer/benefits'

/** Stripe will not take a card payment below this. */
const MINIMUM_CHARGE_GBP = 0.3

function fail(status: number, code: string, error: string) {
  return NextResponse.json({ ok: false, code, error }, { status })
}

/** Handles a repeated request: carries on with an open session, or says why it cannot. */
async function resumeOrder(db: any, stripe: any, stripeMode: string, order: any, fingerprint: string) {
  if (order.checkout_fingerprint !== fingerprint) {
    return fail(409, 'checkout_changed', 'Your basket or details changed. Please try again.')
  }
  if (order.payment_status === 'paid' || ['confirmed', 'fulfilled', 'partially_fulfilled'].includes(order.status)) {
    return fail(409, 'already_paid', `Order ${order.order_number} has already been paid.`)
  }
  if (order.status !== 'pending_payment') {
    return fail(409, 'checkout_expired', 'That checkout has expired. Please try again.')
  }

  try {
    let clientSecret: string | null = null
    if (order.stripe_checkout_session_id) {
      const session = await stripe.checkout.sessions.retrieve(order.stripe_checkout_session_id)
      if (session.status === 'complete') {
        return fail(409, 'already_paid', `Payment for order ${order.order_number} is being processed.`)
      }
      if (session.status !== 'open') {
        await cancelUnpaidOrder(db, order.id, 'reservation_expired')
        return fail(409, 'checkout_expired', 'That checkout has expired. Please try again.')
      }
      clientSecret = session.client_secret
    } else {
      clientSecret = (await openCheckoutSession(db, stripe, order)).clientSecret
    }
    return NextResponse.json({ ok: true, resumed: true, order: publicOrder(order), clientSecret, stripeMode })
  } catch (err: any) {
    console.error('[checkout] resume failed', { orderId: order.id, message: err?.message })
    if (!order.stripe_checkout_session_id) {
      await cancelUnpaidOrder(db, order.id, 'checkout_session_failed').catch(() => null)
    }
    return fail(502, 'payment_unavailable', 'We could not reach our payment provider. You have not been charged. Please try again.')
  }
}

/**
 * Drops the customer's earlier unpaid checkout when they change their basket, so their own
 * hold does not block them. The key is a random value only their browser knows.
 */
async function replaceOrder(db: any, stripe: any, key: string): Promise<boolean> {
  const { data: old } = await db.from('orders').select(ORDER_COLUMNS).eq('idempotency_key', key).maybeSingle()
  if (!old) return true
  if (old.status !== 'pending_payment') return old.payment_status !== 'paid'
  if (old.stripe_checkout_session_id) {
    const session = await stripe.checkout.sessions.retrieve(old.stripe_checkout_session_id)
    if (session.status === 'complete') return false
    if (session.status === 'open') await stripe.checkout.sessions.expire(session.id)
  }
  await cancelUnpaidOrder(db, old.id, 'checkout_replaced')
  return true
}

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

  // 1. Refuse before touching orders or stock if payment cannot be taken
  const stripeEnv = isStripeCheckoutConfigured()
  const stripe = stripeEnv.configured ? getStripeServerClient() : null
  if (!stripe) {
    return fail(503, 'payment_unavailable', 'Online payment is not available at the moment.')
  }

  if (await isRateLimited(db, 'checkout', getClientIp(req), 15, 600)) {
    return fail(429, 'rate_limited', 'Too many attempts. Please wait a few minutes and try again.')
  }

  const discountCode = input.discountCode?.trim().toUpperCase() || null
  const quantities = new Map<string, number>()
  for (const item of input.items) {
    quantities.set(item.variantId, (quantities.get(item.variantId) ?? 0) + item.qty)
  }
  const sortedItems = [...quantities]
    .map(([variantId, qty]) => ({ variantId, qty }))
    .sort((x, y) => x.variantId.localeCompare(y.variantId))
  const fingerprint = checkoutFingerprint([
    sortedItems, normalizedEmail, input.customerName, input.customerPhone ?? null, input.shippingAddress, discountCode,
  ])

  const findExisting = () =>
    db.from('orders').select(ORDER_COLUMNS).eq('idempotency_key', input.idempotencyKey).maybeSingle()

  const { data: existingOrder } = await findExisting()
  if (existingOrder) return resumeOrder(db, stripe, stripeEnv.mode, existingOrder, fingerprint)

  if (input.replacesKey && input.replacesKey !== input.idempotencyKey) {
    try {
      if (!(await replaceOrder(db, stripe, input.replacesKey))) {
        return fail(409, 'already_paid', 'Your previous checkout has already been paid.')
      }
    } catch (err: any) {
      console.error('[checkout] replace failed', { message: err?.message })
      return fail(502, 'payment_unavailable', 'We could not reach our payment provider. You have not been charged. Please try again.')
    }
  }

  // Free any stock whose hold has run out before checking availability
  await db.rpc('release_expired_order_reservations', { p_limit: 50 })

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

  // 4. Load authoritative variants & product tax classes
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

  // 4b. Resolve the signed-in customer and any Peak Club Plus benefits
  const sessionCtx = await getCustomerSessionContext()
  let customerId: string | null = sessionCtx.customer?.id ?? null
  if (!customerId) {
    // A guest may create a customer record, never edit one. Their details stay on the order.
    const nameParts = input.customerName.trim().split(/\s+/)
    const { data: linkedId } = await db.rpc('link_unverified_enquiry_customer', {
      p_email: normalizedEmail,
      p_first_name: nameParts[0] || input.customerName,
      p_last_name: nameParts.slice(1).join(' ') || null,
    })
    customerId = linkedId ? String(linkedId) : null
  }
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

  // Look the code up once. Member pricing needs it to apply the better offer, not both.
  let discount: { id: string; type: string; value: number; minOrder: number } | null = null
  if (discountCode) {
    const { data: row } = await db
      .from('discounts')
      .select('id, discount_type, value, min_order_gbp, is_active')
      .eq('code', discountCode)
      .maybeSingle()
    if (!row?.is_active || !['percentage', 'fixed_gbp', 'free_shipping'].includes(row.discount_type)) {
      return fail(400, 'invalid_discount', 'That discount code is not valid.')
    }
    discount = {
      id: row.id,
      type: row.discount_type,
      value: Number(row.value ?? 0),
      minOrder: Number(row.min_order_gbp ?? 0),
    }
  }
  const promoEstimateRatio = discount?.type === 'percentage' ? discount.value / 100 : 0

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
      vat_amount_gbp: 0,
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

  let shippingGbp = deliveryEval.qualifiesForPlusFree
    ? deliveryEval.shippingFeeGbp
    : baseTotals.shippingTotalGbp
  const subtotalGbp = baseTotals.subtotalGbp
  let discountGbp = 0

  if (discount) {
    if (subtotalGbp < discount.minOrder) {
      return fail(400, 'invalid_discount', `That code needs a minimum spend of £${discount.minOrder.toFixed(2)}.`)
    }
    if (discount.type === 'free_shipping') shippingGbp = 0
    else if (discount.type === 'percentage') discountGbp = roundGbp((subtotalGbp * discount.value) / 100)
    else discountGbp = discount.value
    discountGbp = Math.min(subtotalGbp, discountGbp)
  }

  const vat = computeOrderVat(
    snapshotItems.map((i) => ({ grossGbp: i.line_total_gbp, taxRate: i.tax_rate })),
    discountGbp,
    shippingGbp
  )
  snapshotItems.forEach((item, i) => {
    item.vat_amount_gbp = vat.lineVatGbp[i]
  })
  const totalGbp = roundGbp(subtotalGbp - discountGbp + shippingGbp)
  if (totalGbp < MINIMUM_CHARGE_GBP) {
    return fail(400, 'below_minimum', 'This order is too small to pay for online.')
  }

  // 5. Order, lines, stock hold and discount hold succeed or fail together
  const { data: created, error: orderErr } = await db.rpc('create_checkout_order', {
    p_order: {
      idempotency_key: input.idempotencyKey,
      checkout_fingerprint: fingerprint,
      customer_id: customerId,
      customer_email: normalizedEmail,
      customer_name: input.customerName,
      customer_phone: input.customerPhone || null,
      shipping_address: input.shippingAddress,
      discount_code: discountCode,
      subtotal_gbp: subtotalGbp,
      discount_total_gbp: discountGbp,
      shipping_total_gbp: shippingGbp,
      vat_total_gbp: vat.totalVatGbp,
      total_gbp: totalGbp,
      reservation_expires_at: holdExpiry(),
    },
    p_lines: snapshotItems,
    p_discount_id: discount?.id ?? null,
  })

  if (orderErr) {
    // The same request arrived twice at once: carry on with the order the other one made
    if (orderErr.code === '23505') {
      const { data: twin } = await findExisting()
      if (twin) return resumeOrder(db, stripe, stripeEnv.mode, twin, fingerprint)
    }
    const message = orderErr.message ?? ''
    if (/Insufficient available stock|No inventory record/.test(message)) {
      const item = snapshotItems.find((i) => message.includes(i.variant_id))
      return fail(409, 'out_of_stock', `Sorry, we no longer have enough stock of ${item ? `${item.product_name} (${item.variant_title})` : 'an item in your basket'}.`)
    }
    if (/discount/i.test(message)) return fail(409, 'invalid_discount', message)
    console.error('[checkout] order failed', { code: orderErr.code, message })
    return fail(500, 'order_failed', 'We could not create your order. You have not been charged. Please try again.')
  }
  const order: any = Array.isArray(created) ? created[0] : created

  // 6. Open the Stripe session. On failure release everything.
  let session: { id: string; clientSecret: string }
  try {
    session = await openCheckoutSession(db, stripe, order)
  } catch (err: any) {
    console.error('[checkout] session failed', { orderId: order.id, message: err?.message })
    await cancelUnpaidOrder(db, order.id, 'checkout_session_failed').catch((e) =>
      console.error('[checkout] release failed; the hold will expire', { orderId: order.id, message: e?.message })
    )
    return fail(502, 'payment_unavailable', 'We could not reach our payment provider. You have not been charged. Please try again.')
  }

  // 7. Record Peak Club Plus benefit use for reporting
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

  return NextResponse.json(
    { ok: true, order: publicOrder(order), clientSecret: session.clientSecret, stripeMode: stripeEnv.mode },
    { status: 201 }
  )
}
