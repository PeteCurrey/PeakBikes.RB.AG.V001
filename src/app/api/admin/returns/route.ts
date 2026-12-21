import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { computePaymentStatusAfterRefund, returnOrderSchema } from '@/lib/admin/orders'
import { recordAuditLog } from '@/lib/admin/audit'

export async function GET() {
  try {
    await requireAdminSession('orders:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const { data, error } = await db
      .from('order_returns')
      .select(
        `
        *,
        orders ( order_number, customer_email, total_gbp ),
        order_return_items ( id, qty_returned, disposition, order_items ( sku, product_name ) )
      `
      )
      .order('created_at', { ascending: false })
      .limit(100)

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true, returns: data ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load returns.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('orders:refund')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = returnOrderSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid return payload.' }, { status: 400 })
    }

    const input = parsed.data
    const { data: order } = await db
      .from('orders')
      .select('*, order_items(*), order_returns(refund_amount_gbp)')
      .eq('id', input.orderId)
      .single()

    if (!order) return NextResponse.json({ ok: false, error: 'Order not found.' }, { status: 404 })

    const alreadyRefunded = ((order.order_returns as any[]) ?? []).reduce(
      (sum, r) => sum + Number(r.refund_amount_gbp ?? 0),
      0
    )

    const { nextPaymentStatus } = computePaymentStatusAfterRefund({
      orderTotalGbp: Number(order.total_gbp),
      alreadyRefundedGbp: alreadyRefunded,
      newRefundGbp: input.refundAmountGbp,
    })

    const returnNumber = `RET-${Date.now().toString().slice(-6)}`
    const { data: ret, error: retErr } = await db
      .from('order_returns')
      .insert({
        order_id: order.id,
        return_number: returnNumber,
        status: input.refundAmountGbp > 0 ? 'refunded' : 'received',
        reason: input.reason,
        refund_amount_gbp: input.refundAmountGbp,
        processed_by: profile.id,
      })
      .select('*')
      .single()

    if (retErr || !ret) {
      return NextResponse.json({ ok: false, error: retErr?.message ?? 'Return failed.' }, { status: 500 })
    }

    const orderItems = (order.order_items as any[]) ?? []
    for (const item of input.items) {
      const line = orderItems.find((i) => i.id === item.orderItemId)
      if (!line) continue

      await db.from('order_return_items').insert({
        return_id: ret.id,
        order_item_id: line.id,
        qty_returned: item.qtyReturned,
        disposition: item.disposition,
      })

      await db
        .from('order_items')
        .update({ qty_returned: line.qty_returned + item.qtyReturned })
        .eq('id', line.id)

      if (line.variant_id && line.location_id) {
        const movementType =
          item.disposition === 'restock'
            ? 'customer_return'
            : item.disposition === 'damaged'
              ? 'damaged'
              : 'quarantined'

        if (item.disposition !== 'restock') {
          // Physical unit returned to on_hand AND flagged in damaged/quarantined bucket
          await db.rpc('adjust_inventory_stock', {
            p_variant_id: line.variant_id,
            p_location_id: line.location_id,
            p_movement_type: 'customer_return',
            p_qty_delta: item.qtyReturned,
            p_reason: `Return ${returnNumber} received`,
            p_actor_id: profile.id,
            p_reference_type: 'return',
            p_reference_id: ret.id,
          })
        }

        await db.rpc('adjust_inventory_stock', {
          p_variant_id: line.variant_id,
          p_location_id: line.location_id,
          p_movement_type: movementType,
          p_qty_delta: item.qtyReturned,
          p_reason: `Return ${returnNumber} disposition: ${item.disposition}`,
          p_actor_id: profile.id,
          p_reference_type: 'return',
          p_reference_id: ret.id,
        })
      }
    }

    let refundRecord: any = null
    if (input.refundAmountGbp > 0) {
      const { data: refundRow, error: refErr } = await db
        .from('order_refunds')
        .insert({
          order_id: order.id,
          return_id: ret.id,
          provider: order.payment_provider ?? 'stripe',
          amount_gbp: input.refundAmountGbp,
          reason: input.reason,
          status: 'pending_provider',
          initiated_by: profile.id,
        })
        .select('*')
        .single()

      if (refErr) {
        return NextResponse.json({ ok: false, error: refErr.message }, { status: 500 })
      }
      refundRecord = refundRow
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'order.return_refund_initiated',
      entityType: 'order_return',
      entityId: ret.id,
      afterData: {
        orderId: order.id,
        returnNumber,
        refundId: refundRecord?.id ?? null,
        refundAmountGbp: input.refundAmountGbp,
        refundStatus: refundRecord?.status ?? 'none',
      },
    })

    return NextResponse.json({ ok: true, returnRecord: ret, refundRecord }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to process return.' }, { status: 500 })
  }
}
