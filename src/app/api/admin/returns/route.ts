import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { computePaymentStatusAfterRefund, returnOrderSchema } from '@/lib/admin/orders'
import {
  adminReturnUpdateSchema,
  isValidAdminReturnTransition,
} from '@/lib/customer/services'
import { createCustomerNotification } from '@/lib/customer/notifications'
import { recordAuditLog } from '@/lib/admin/audit'
import {
  getStripeServerClient,
  isStripeCheckoutConfigured,
  toPence,
} from '@/lib/payments/stripe-client'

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

    const orderItems = (order.order_items as any[]) ?? []
    const returning = new Map<string, number>()
    for (const item of input.items) {
      returning.set(item.orderItemId, (returning.get(item.orderItemId) ?? 0) + item.qtyReturned)
    }
    for (const [lineId, qty] of returning) {
      const line = orderItems.find((i) => i.id === lineId)
      if (!line || qty > Number(line.qty_fulfilled) - Number(line.qty_returned)) {
        return NextResponse.json(
          { ok: false, error: 'You can only return items that have been sent and not already returned.' },
          { status: 400 }
        )
      }
    }
    if (input.refundAmountGbp > 0 && toPence(alreadyRefunded + input.refundAmountGbp) > toPence(Number(order.total_gbp))) {
      return NextResponse.json({ ok: false, error: 'That is more than the customer has left to be refunded.' }, { status: 400 })
    }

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

    // Money first: if Stripe refuses, no stock has moved and staff can simply try again
    let providerRefundId: string | null = null
    let refundStatus: 'pending_provider' | 'succeeded' = 'pending_provider'
    let confirmedAt: string | null = null
    const stripe =
      input.refundAmountGbp > 0 && order.payment_intent_id && isStripeCheckoutConfigured().configured
        ? getStripeServerClient()
        : null
    if (stripe) {
      try {
        const stripeRefund = await stripe.refunds.create(
          {
            payment_intent: order.payment_intent_id,
            amount: toPence(input.refundAmountGbp),
            reason: 'requested_by_customer',
            metadata: { order_id: order.id, return_id: ret.id, return_number: returnNumber },
          },
          { idempotencyKey: `pk-refund-${ret.id}` }
        )
        if (stripeRefund.status === 'failed' || stripeRefund.status === 'canceled') {
          await db.from('order_returns').delete().eq('id', ret.id)
          return NextResponse.json({ ok: false, error: 'Stripe could not make this refund. Nothing was changed.' }, { status: 502 })
        }
        providerRefundId = stripeRefund.id
        if (stripeRefund.status === 'succeeded') {
          refundStatus = 'succeeded'
          confirmedAt = new Date().toISOString()
        }
      } catch (err: any) {
        console.error('[returns] Stripe refund failed', { orderId: order.id, type: err?.type })
        // A clear refusal is safe to undo. After a lost connection or a Stripe fault the refund
        // may have gone through, so it stays pending until the webhook or a person confirms it.
        if (err?.type === 'StripeInvalidRequestError' || err?.type === 'StripeCardError') {
          await db.from('order_returns').delete().eq('id', ret.id)
          return NextResponse.json({ ok: false, error: 'Stripe refused this refund. Nothing was changed.' }, { status: 502 })
        }
      }
    }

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
          provider_refund_id: providerRefundId,
          amount_gbp: input.refundAmountGbp,
          reason: input.reason,
          status: refundStatus,
          confirmed_at: confirmedAt,
          initiated_by: profile.id,
        })
        .select('*')
        .single()

      if (refErr) {
        return NextResponse.json({ ok: false, error: refErr.message }, { status: 500 })
      }
      refundRecord = refundRow

      if (refundStatus === 'succeeded') {
        await db
          .from('orders')
          .update({
            payment_status: nextPaymentStatus,
            status: nextPaymentStatus === 'refunded' ? 'refunded' : order.status,
            updated_at: new Date().toISOString(),
          })
          .eq('id', order.id)
      }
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

export async function PATCH(req: Request) {
  try {
    const { profile } = await requireAdminSession('orders:refund')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = adminReturnUpdateSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid return update payload.' }, { status: 400 })
    }

    const { data: existing } = await db
      .from('order_returns')
      .select('id, order_id, customer_id, return_number, status, orders(customer_id)')
      .eq('id', parsed.data.returnId)
      .maybeSingle()

    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Return not found.' }, { status: 404 })
    }

    if (!isValidAdminReturnTransition(existing.status, parsed.data.status)) {
      return NextResponse.json(
        {
          ok: false,
          error: `Invalid status transition from ${existing.status} to ${parsed.data.status}.`,
        },
        { status: 400 }
      )
    }

    const patch: Record<string, unknown> = {
      status: parsed.data.status,
      processed_by: profile.id,
      updated_at: new Date().toISOString(),
    }
    if (parsed.data.returnInstructions !== undefined) patch.return_instructions = parsed.data.returnInstructions
    if (parsed.data.returnCarrier !== undefined) patch.return_carrier = parsed.data.returnCarrier
    if (parsed.data.returnTrackingNumber !== undefined) patch.return_tracking_number = parsed.data.returnTrackingNumber

    const { data: updated, error } = await db
      .from('order_returns')
      .update(patch)
      .eq('id', existing.id)
      .select('*')
      .single()

    if (error || !updated) {
      return NextResponse.json({ ok: false, error: error?.message ?? 'Update failed.' }, { status: 500 })
    }

    await db.from('order_return_events').insert({
      return_id: existing.id,
      status: parsed.data.status,
      note: parsed.data.note || `Status updated to ${parsed.data.status.replace(/_/g, ' ')}`,
      actor_type: 'admin',
      actor_id: profile.id,
    })

    const customerId = existing.customer_id ?? (existing.orders as any)?.customer_id ?? null
    if (customerId) {
      await createCustomerNotification({
        customerId,
        eventType: `return.${parsed.data.status}`,
        title: `Return ${existing.return_number} updated`,
        body: `Your return status is now ${parsed.data.status.replace(/_/g, ' ')}.`,
        actionUrl: `/account/returns/${existing.id}`,
        entityType: 'order_return',
        entityId: existing.id,
      })
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'order_return.status_updated',
      entityType: 'order_return',
      entityId: existing.id,
      beforeData: { status: existing.status },
      afterData: { status: parsed.data.status },
    })

    return NextResponse.json({ ok: true, returnRecord: updated })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to update return.' }, { status: 500 })
  }
}
