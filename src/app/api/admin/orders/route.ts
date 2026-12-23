import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { fulfilOrderSchema } from '@/lib/admin/orders'
import { cancelOrderItems, fulfilOrderItems, FulfilError } from '@/lib/checkout/fulfil'
import { cancelUnpaidOrder } from '@/lib/checkout/session'
import { getStripeServerClient, isStripeCheckoutConfigured } from '@/lib/payments/stripe-client'
import { recordAuditLog } from '@/lib/admin/audit'
import { emailBooking, emailOrderDispatched, emailOrderReady } from '@/lib/email/events'

export async function GET(req: Request) {
  try {
    const { profile } = await requireAdminSession('orders:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')?.trim()
    const q = searchParams.get('q')?.trim()

    let query = db
      .from('orders')
      .select(
        `
        *,
        order_items (
          id, product_name, variant_title, sku, unit_price_gbp, unit_cost_gbp,
          tax_rate, vat_amount_gbp, line_total_gbp, qty_ordered, qty_fulfilled, qty_returned
        ),
        order_fulfilments ( id, carrier, tracking_number, dispatched_at )
      `
      )
      .order('created_at', { ascending: false })
      .limit(100)

    if (status) query = query.eq('status', status)
    if (q) query = query.or(`order_number.ilike.%${q}%,customer_email.ilike.%${q}%,customer_name.ilike.%${q}%`)

    const { data, error } = await query
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })

    const canReadCost = hasPermission(profile.permissions, 'products:cost_read')
    const orders = (data ?? []).map((o: any) => ({
      ...o,
      order_items: (o.order_items ?? []).map((item: any) => {
        if (canReadCost) return item
        const { unit_cost_gbp: _omitted, ...rest } = item
        return rest
      }),
    }))

    return NextResponse.json({ ok: true, orders })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load orders.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { profile } = await requireAdminSession('orders:fulfil')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const body = await req.json()

    // Take everything, or some items, off an order. Stock, supplier orders and workshop time follow.
    if (body?.action === 'cancel') {
      const orderId = String(body.orderId || '')
      const { data: order } = await db.from('orders').select('*, order_items(id, cancelled_at)').eq('id', orderId).maybeSingle()
      if (!order) return NextResponse.json({ ok: false, error: 'Order not found.' }, { status: 404 })

      let result = { status: 'cancelled', refund_gbp: 0, booking_id: null as string | null, booking_cancelled: false, already_ordered: [] as string[] }
      if (order.status === 'pending_payment') {
        // Close the payment page first, so nobody pays for a cancelled order
        const stripe = isStripeCheckoutConfigured().configured ? getStripeServerClient() : null
        if (stripe && order.stripe_checkout_session_id) {
          const session = await stripe.checkout.sessions.retrieve(order.stripe_checkout_session_id)
          if (session.status === 'complete') return NextResponse.json({ ok: false, error: 'The customer has just paid. Refresh the page.' }, { status: 409 })
          if (session.status === 'open') await stripe.checkout.sessions.expire(session.id)
        }
        if (!(await cancelUnpaidOrder(db, order.id, 'cancelled_by_staff'))) {
          return NextResponse.json({ ok: false, error: 'This order has just changed. Refresh the page.' }, { status: 409 })
        }
      } else {
        const itemIds = Array.isArray(body.itemIds) && body.itemIds.length > 0 ? body.itemIds.map(String) : order.order_items.map((item: any) => item.id)
        result = await cancelOrderItems(db, order.id, itemIds, profile.id)
        if (order.payment_status === 'unpaid') result.refund_gbp = 0
        if (result.booking_cancelled) {
          const { data: booking } = await db.from('service_bookings').select('*').eq('id', result.booking_id).single()
          if (booking) await emailBooking(db, booking, 'cancelled')
        }
      }

      await recordAuditLog({
        actorId: profile.id,
        actorEmail: profile.email,
        action: 'order.cancelled',
        entityType: 'order',
        entityId: order.id,
        afterData: { orderNumber: order.order_number, ...result },
      })
      return NextResponse.json({ ok: true, status: result.status, refundGbp: result.refund_gbp, alreadyOrdered: result.already_ordered, bookingCancelled: result.booking_cancelled })
    }

    if (body?.action === 'ready_to_collect') {
      const { data: ready } = await db
        .from('orders')
        .update({ ready_to_collect_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq('id', String(body.orderId || ''))
        .in('status', ['confirmed', 'partially_fulfilled'])
        .select('*')
        .maybeSingle()
      if (!ready) {
        return NextResponse.json({ ok: false, error: 'Only a confirmed order can be ready to collect.' }, { status: 400 })
      }
      await emailOrderReady(db, ready)
      await recordAuditLog({
        actorId: profile.id,
        actorEmail: profile.email,
        action: 'order.ready_to_collect',
        entityType: 'order',
        entityId: ready.id,
        afterData: { orderNumber: ready.order_number },
      })
      return NextResponse.json({ ok: true, status: ready.status })
    }

    // Partial or full fulfilment
    const parsed = fulfilOrderSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid fulfilment payload.' }, { status: 400 })
    }

    const input = parsed.data
    const { data: order } = await db
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', input.orderId)
      .single()

    if (!order || !['confirmed', 'partially_fulfilled'].includes(order.status)) {
      return NextResponse.json(
        { ok: false, error: 'Order must be confirmed before fulfilment.' },
        { status: 400 }
      )
    }

    const { id: fulfilmentId, status: nextStatus, shipped } = await fulfilOrderItems(db, order, input.items, profile.id, input)

    // A collected order was announced by the ready-to-collect email
    if (order.channel !== 'pos' && order.delivery_method === 'delivery' && !order.ready_to_collect_at) {
      await emailOrderDispatched(db, order, {
        id: fulfilmentId,
        carrier: input.carrier,
        trackingNumber: input.trackingNumber,
        partial: nextStatus !== 'fulfilled',
        lines: shipped,
      })
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'order.fulfilled',
      entityType: 'order',
      entityId: order.id,
      afterData: {
        orderNumber: order.order_number,
        status: nextStatus,
        carrier: input.carrier,
        trackingNumber: input.trackingNumber,
      },
    })

    return NextResponse.json({ ok: true, status: nextStatus })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    if (err instanceof FulfilError) return NextResponse.json({ ok: false, error: err.message }, { status: 409 })
    return NextResponse.json({ ok: false, error: 'Order update failed.' }, { status: 500 })
  }
}
