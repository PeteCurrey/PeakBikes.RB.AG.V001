import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { computeOrderStatusAfterFulfilment, fulfilOrderSchema } from '@/lib/admin/orders'
import { recordAuditLog } from '@/lib/admin/audit'
import { emailOrderDispatched, emailOrderReady } from '@/lib/email/events'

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

    // Cancel order & release reserved stock
    if (body?.action === 'cancel') {
      const orderId = String(body.orderId || '')
      const { data: order } = await db
        .from('orders')
        .select('*, order_items(*)')
        .eq('id', orderId)
        .single()

      if (!order || order.status === 'fulfilled' || order.status === 'cancelled') {
        return NextResponse.json({ ok: false, error: 'Order cannot be cancelled.' }, { status: 400 })
      }

      for (const item of (order.order_items as any[]) ?? []) {
        const unfulfilled = Math.max(0, item.qty_ordered - item.qty_fulfilled)
        if (unfulfilled > 0 && item.variant_id && item.location_id) {
          await db.rpc('release_variant_stock', {
            p_variant_id: item.variant_id,
            p_location_id: item.location_id,
            p_qty: unfulfilled,
            p_order_id: order.id,
            p_actor_id: profile.id,
            p_actor_type: 'admin',
            p_idempotency_key: `release:${order.id}:${item.variant_id}`,
          })
        }
      }

      await db.rpc('release_discount_reservation', { p_order_id: order.id })
      await db
        .from('orders')
        .update({
          status: 'cancelled',
          cancelled_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', order.id)

      await recordAuditLog({
        actorId: profile.id,
        actorEmail: profile.email,
        action: 'order.cancelled',
        entityType: 'order',
        entityId: order.id,
        afterData: { orderNumber: order.order_number, status: 'cancelled' },
      })

      return NextResponse.json({ ok: true, status: 'cancelled' })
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

    const { data: fulfilment, error: fulErr } = await db
      .from('order_fulfilments')
      .insert({
        order_id: order.id,
        carrier: input.carrier ?? null,
        tracking_number: input.trackingNumber ?? null,
        notes: input.notes ?? null,
        fulfilled_by: profile.id,
      })
      .select('id')
      .single()

    if (fulErr || !fulfilment) {
      return NextResponse.json({ ok: false, error: fulErr?.message ?? 'Fulfilment failed.' }, { status: 500 })
    }

    const orderItems = (order.order_items as any[]) ?? []
    const shipped: Array<[string, string]> = []
    for (const reqLine of input.items) {
      const line = orderItems.find((i) => i.id === reqLine.orderItemId)
      if (!line) continue
      const remaining = Math.max(0, line.qty_ordered - line.qty_fulfilled)
      const qtyToShip = Math.min(remaining, reqLine.qtyToFulfil)
      if (qtyToShip <= 0) continue

      await db
        .from('order_fulfilments')
        .select('id')
        .eq('id', fulfilment.id)
        .single()

      await db.from('order_fulfilment_items').insert({
        fulfilment_id: fulfilment.id,
        order_item_id: line.id,
        qty_fulfilled: qtyToShip,
      })

      await db
        .from('order_items')
        .update({ qty_fulfilled: line.qty_fulfilled + qtyToShip })
        .eq('id', line.id)

      // Release reservation and deduct physical on_hand on dispatch
      if (line.variant_id && line.location_id) {
        await db.rpc('release_variant_stock', {
          p_variant_id: line.variant_id,
          p_location_id: line.location_id,
          p_qty: qtyToShip,
          p_order_id: order.id,
          p_actor_id: profile.id,
          p_actor_type: 'admin',
          p_idempotency_key: `fulfil_release:${fulfilment.id}:${line.variant_id}`,
        })

        await db.rpc('adjust_inventory_stock', {
          p_variant_id: line.variant_id,
          p_location_id: line.location_id,
          p_movement_type: 'stock_correction',
          p_qty_delta: -qtyToShip,
          p_reason: `Dispatched for order ${order.order_number}`,
          p_actor_id: profile.id,
          p_reference_type: 'order',
          p_reference_id: order.id,
        })
      }

      line.qty_fulfilled += qtyToShip
      shipped.push([`${line.product_name} (${line.variant_title})`, `× ${qtyToShip}`])
    }

    const nextStatus = computeOrderStatusAfterFulfilment(
      orderItems.map((i) => ({ qtyOrdered: i.qty_ordered, qtyFulfilled: i.qty_fulfilled }))
    )

    await db
      .from('orders')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', order.id)

    // A collected order was announced by the ready-to-collect email
    if (order.channel !== 'pos' && !order.ready_to_collect_at && shipped.length > 0) {
      await emailOrderDispatched(db, order, {
        id: fulfilment.id,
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
    return NextResponse.json({ ok: false, error: 'Order update failed.' }, { status: 500 })
  }
}
