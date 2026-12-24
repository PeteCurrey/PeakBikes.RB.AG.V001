import { NextResponse } from 'next/server'
import { z } from 'zod'
import type Stripe from 'stripe'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { roundGbp } from '@/lib/admin/orders'
import { cancelUnpaidOrder, holdExpiry } from '@/lib/checkout/session'
import { computeOrderVat } from '@/lib/checkout/vat'
import {
  getStripeServerClient,
  isStripeTestModeConfigured,
  toPence,
} from '@/lib/payments/stripe-client'
import { recordAuditLog } from '@/lib/admin/audit'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const posCheckoutSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(120),
  readerId: z.string().trim().min(4).max(120),
  customerName: z.string().trim().min(1).max(120).default('Walk-In Customer'),
  customerEmail: z.string().trim().email().default('walk-in@till.invalid'),
  items: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        qty: z.coerce.number().int().positive().max(50),
      })
    )
    .min(1),
})

export async function GET(req: Request) {
  try {
    await requireAdminSession('orders:read')
    const { searchParams } = new URL(req.url)
    const orderId = searchParams.get('orderId')?.trim()
    if (!orderId) {
      return NextResponse.json({ ok: false, error: 'Missing orderId.' }, { status: 400 })
    }

    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data: order } = await db
      .from('orders')
      .select('id, order_number, status, payment_status, payment_intent_id, total_gbp, vat_total_gbp, terminal_reader_id')
      .eq('id', orderId)
      .maybeSingle()

    if (!order) {
      return NextResponse.json({ ok: false, error: 'Order not found.' }, { status: 404 })
    }

    let stripeStatus: string | null = null
    if (order.payment_intent_id && isStripeTestModeConfigured()) {
      const stripe = getStripeServerClient()
      if (stripe) {
        const pi = await stripe.paymentIntents.retrieve(order.payment_intent_id).catch(() => null)
        stripeStatus = pi?.status ?? null
      }
    }

    return NextResponse.json({ ok: true, order, stripePaymentIntentStatus: stripeStatus })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to check POS order status.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('orders:fulfil')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    if (!isStripeTestModeConfigured()) {
      return NextResponse.json(
        { ok: false, error: 'Stripe test-mode credentials are not configured.' },
        { status: 503 }
      )
    }

    const stripe = getStripeServerClient()
    if (!stripe) {
      return NextResponse.json({ ok: false, error: 'Stripe client unavailable.' }, { status: 503 })
    }

    const parsed = posCheckoutSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid POS checkout payload.' },
        { status: 400 }
      )
    }

    const input = parsed.data

    // Idempotency guard against duplicate POS charges
    const { data: existingOrder } = await db
      .from('orders')
      .select('id, order_number, status, payment_status, payment_intent_id, total_gbp, vat_total_gbp')
      .eq('idempotency_key', input.idempotencyKey)
      .maybeSingle()

    if (existingOrder) {
      return NextResponse.json({ ok: true, deduplicated: true, order: existingOrder })
    }

    const [locRes, taxRes, varRes] = await Promise.all([
      db.from('stock_locations').select('id').eq('is_default', true).single(),
      db.from('tax_classes').select('code, rate').eq('is_active', true),
      db
        .from('product_variants')
        .select('id, product_id, sku, title, price_gbp, cost_price_gbp, is_active, products(id, name, status, tax_class)')
        .in('id', input.items.map((i) => i.variantId)),
    ])

    const defaultLoc = locRes.data
    if (!defaultLoc) {
      return NextResponse.json({ ok: false, error: 'No default stock location.' }, { status: 500 })
    }

    const taxRateMap = new Map<string, number>(
      (taxRes.data ?? []).map((t: any) => [t.code, Number(t.rate)])
    )

    const variants = varRes.data ?? []
    if (variants.length !== input.items.length) {
      return NextResponse.json({ ok: false, error: 'One or more variants not found.' }, { status: 400 })
    }

    const variantMap = new Map(variants.map((v: any) => [v.id, v]))
    const snapshotItems: any[] = []

    for (const reqItem of input.items) {
      const v: any = variantMap.get(reqItem.variantId)
      if (!v || !v.is_active || v.products?.status !== 'published') {
        return NextResponse.json({ ok: false, error: `${v?.products?.name ?? 'That item'} is not on sale.` }, { status: 400 })
      }
      const unitPrice = Number(v.price_gbp)
      const taxCode = v.products?.tax_class ?? 'standard_vat_20'
      const taxRate = taxRateMap.get(taxCode)
      if (taxRate === undefined) {
        return NextResponse.json({ ok: false, error: `${v.products.name} has no valid VAT rate. Set its tax class first.` }, { status: 422 })
      }
      const lineGross = roundGbp(unitPrice * reqItem.qty)
      snapshotItems.push({
        product_id: v.product_id,
        variant_id: v.id,
        location_id: defaultLoc.id,
        product_name: v.products?.name ?? v.title,
        variant_title: v.title,
        sku: v.sku,
        unit_price_gbp: unitPrice,
        unit_cost_gbp: v.cost_price_gbp !== null ? Number(v.cost_price_gbp) : null,
        tax_rate: taxRate,
        vat_amount_gbp: 0,
        discount_amount_gbp: 0,
        line_total_gbp: lineGross,
        qty_ordered: reqItem.qty,
      })
    }

    // The same VAT sums as the online checkout. Nothing is delivered or discounted at the till.
    const vat = computeOrderVat(snapshotItems.map((i) => ({ grossGbp: i.line_total_gbp, taxRate: i.tax_rate })), 0, 0)
    snapshotItems.forEach((item, i) => { item.vat_amount_gbp = vat.lineVatGbp[i] })
    const totalGbp = roundGbp(snapshotItems.reduce((sum, i) => sum + i.line_total_gbp, 0))

    const { data: orderNumber, error: numberErr } = await db.rpc('next_order_number', { p_prefix: 'POS' })
    if (numberErr || !orderNumber) {
      return NextResponse.json({ ok: false, error: 'Could not create an order number.' }, { status: 500 })
    }
    const { data: order, error: ordErr } = await db
      .from('orders')
      .insert({
        order_number: orderNumber,
        idempotency_key: input.idempotencyKey,
        customer_email: input.customerEmail.toLowerCase(),
        customer_name: input.customerName,
        status: 'pending_payment',
        payment_status: 'unpaid',
        payment_provider: 'stripe_terminal',
        channel: 'pos',
        terminal_reader_id: input.readerId,
        subtotal_gbp: totalGbp,
        discount_total_gbp: 0,
        shipping_total_gbp: 0,
        vat_total_gbp: vat.totalVatGbp,
        total_gbp: totalGbp,
        // A sale nobody finishes gives its stock back
        reservation_expires_at: holdExpiry(),
      })
      .select('*')
      .single()

    if (ordErr || !order) {
      return NextResponse.json({ ok: false, error: ordErr?.message ?? 'POS order failed.' }, { status: 500 })
    }

    const { error: resErr } = await db.rpc('reserve_order_stock', {
      p_order_id: order.id,
      p_lines: snapshotItems.map((si) => ({
        variant_id: si.variant_id,
        location_id: si.location_id,
        qty: si.qty_ordered,
      })),
      p_actor_id: profile.id,
      p_actor_type: 'admin',
    })

    if (resErr) {
      await db.from('orders').update({ status: 'cancelled', cancellation_reason: 'insufficient_stock' }).eq('id', order.id)
      return NextResponse.json({ ok: false, error: resErr.message }, { status: 409 })
    }

    const { error: itemsErr } = await db
      .from('order_items')
      .insert(snapshotItems.map((si) => ({ ...si, order_id: order.id })))
    if (itemsErr) {
      // cancel_unpaid_order reads the lines, which were not saved, so release the hold directly
      for (const si of snapshotItems) {
        await db.rpc('release_variant_stock', {
          p_variant_id: si.variant_id, p_location_id: si.location_id, p_qty: si.qty_ordered, p_order_id: order.id,
        })
      }
      await db.rpc('cancel_unpaid_order', { p_order_id: order.id, p_reason: 'order_lines_failed' })
      return NextResponse.json({ ok: false, error: 'Could not save the order lines.' }, { status: 500 })
    }

    // Create card_present PaymentIntent and hand off to S710 via Server-Driven Integration
    let pi: Stripe.PaymentIntent | null = null
    let readerStatus: string
    try {
      pi = await stripe.paymentIntents.create(
        {
          amount: toPence(totalGbp),
          currency: 'gbp',
          // Terminal SDI requires card_present PaymentMethod type
          payment_method_types: ['card_present'],
          capture_method: 'automatic',
          metadata: {
            order_id: order.id,
            order_number: order.order_number,
            channel: 'pos',
            terminal_reader_id: input.readerId,
          },
        } as any,
        { idempotencyKey: `pk-pos-pi-${order.id}` }
      )

      const { error: linkErr } = await db.from('orders').update({ payment_intent_id: pi.id }).eq('id', order.id)
      if (linkErr) throw new Error(linkErr.message)

      const readerAction = await stripe.terminal.readers.processPaymentIntent(
        input.readerId,
        { payment_intent: pi.id },
        { idempotencyKey: `pk-pos-reader-${order.id}` }
      )
      readerStatus = 'action' in readerAction ? (readerAction.action?.status ?? 'in_progress') : 'in_progress'
    } catch (error) {
      console.error('[till] payment did not start', { orderId: order.id, error: error instanceof Error ? error.message : error })
      // Stop the payment first. If Stripe will not cancel it, a card may still be charged, so keep the stock until the hold runs out.
      const stopped = !pi || (await stripe.paymentIntents.cancel(pi.id).then(() => true, () => false))
      if (stopped) await cancelUnpaidOrder(db, order.id, 'reader_failed')
      return NextResponse.json(
        {
          ok: false,
          error: stopped
            ? 'The card reader did not start, so nothing was charged. Check the reader and try again.'
            : `The card reader did not respond. Check order ${order.order_number} in Stripe before you try again.`,
        },
        { status: 502 }
      )
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'admin.pos.payment_initiated',
      entityType: 'order',
      entityId: order.id,
      afterData: {
        orderNumber: order.order_number,
        paymentIntentId: pi.id,
        readerId: input.readerId,
        totalGbp,
      },
    })

    return NextResponse.json(
      {
        ok: true,
        order,
        paymentIntentId: pi.id,
        readerActionStatus: readerStatus,
      },
      { status: 201 }
    )
  } catch (err: any) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: err?.message ?? 'POS payment failed.' }, { status: 500 })
  }
}
