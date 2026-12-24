import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { verifyAndParseStripeWebhook } from '@/lib/payments/stripe-webhook'
import { emailBooking, emailOrderConfirmed, emailOrderNeedsReview, emailOrderRefunded } from '@/lib/email/events'
import {
  buildWebhookLeasePayload,
  evaluateWebhookReclaim,
} from '@/lib/payments/webhook-lease'

export async function POST(req: Request) {
  // Read the raw, unmodified request body BEFORE any JSON parsing
  // so Stripe HMAC signature verification matches the exact wire payload.
  const rawBody = await req.text()
  const sigHeader = req.headers.get('stripe-signature')

  const verified = verifyAndParseStripeWebhook({
    rawBody,
    signatureHeader: sigHeader,
  })

  if ('error' in verified) {
    // Log security-relevant failure without exposing secrets or raw signatures
    console.warn('[payments/webhook] Rejected webhook', {
      code: verified.code,
      status: verified.status,
      hasSignature: Boolean(sigHeader),
    })
    return NextResponse.json(
      { ok: false, error: verified.error, code: verified.code },
      { status: verified.status }
    )
  }

  const db = createSupabaseServiceClient()
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
  }

  const { provider, providerEventId, orderId, paymentIntentId, eventType, amountGbp } =
    verified.payload

  // 1. Concurrency-safe lease claim on webhook_events (status='received' + leaseExpiresAt)
  const nowMs = Date.now()
  const workerId = crypto.randomUUID()
  const leasePayload = buildWebhookLeasePayload(workerId, nowMs)

  const { error: claimErr } = await db.from('webhook_events').insert({
    provider,
    event_id: providerEventId,
    event_type: verified.rawEventType,
    signature_verified: true,
    status: 'received',
    attempts: 1,
    payload: leasePayload,
  })

  if (claimErr) {
    const { data: existingClaim } = await db
      .from('webhook_events')
      .select('status, attempts, created_at, payload')
      .eq('provider', provider)
      .eq('event_id', providerEventId)
      .maybeSingle()

    if (!existingClaim) {
      return NextResponse.json({ ok: false, error: 'Unable to claim webhook event.' }, { status: 500 })
    }

    const decision = evaluateWebhookReclaim(existingClaim as any, nowMs)
    if (decision.action === 'already_processed') {
      return NextResponse.json({ ok: true, deduplicated: true })
    }
    if (decision.action === 'in_flight') {
      // Another worker holds an active lease; return 409 so Stripe retries if that worker crashes
      return NextResponse.json(
        { ok: false, error: 'Event is currently being processed by another worker.' },
        { status: 409 }
      )
    }

    // Atomic compare-and-swap reclaim on attempts + status
    const { data: reclaimed } = await db
      .from('webhook_events')
      .update({
        status: 'received',
        attempts: decision.nextAttempts,
        last_error: decision.reason === 'expired_lease' ? 'reclaimed_after_expired_lease' : null,
        payload: leasePayload,
      })
      .eq('provider', provider)
      .eq('event_id', providerEventId)
      .eq('status', existingClaim.status)
      .eq('attempts', existingClaim.attempts)
      .select('id')
      .maybeSingle()

    if (!reclaimed) {
      return NextResponse.json(
        { ok: false, error: 'Event reclaimed concurrently by another worker.' },
        { status: 409 }
      )
    }
  }

  try {

  const { data: order } = await db
    .from('orders')
    .select('*, order_items(product_name, variant_title, qty_ordered, line_total_gbp, line_kind)')
    .eq('id', orderId)
    .single()

  if (!order) {
    await db
      .from('webhook_events')
      .update({ status: 'failed', last_error: 'Order not found' })
      .eq('provider', provider)
      .eq('event_id', providerEventId)
    return NextResponse.json({ ok: false, error: 'Order not found.' }, { status: 404 })
  }

  // Verify payment_intent_id association when order already has one recorded
  if (
    order.payment_intent_id &&
    paymentIntentId &&
    order.payment_intent_id !== paymentIntentId
  ) {
    console.warn('[payments/webhook] PaymentIntent mismatch for order', {
      orderId: order.id,
      providerEventId,
    })
    await db
      .from('webhook_events')
      .update({ status: 'failed', last_error: 'PaymentIntent mismatch' })
      .eq('provider', provider)
      .eq('event_id', providerEventId)
    return NextResponse.json(
      { ok: false, error: 'PaymentIntent does not match order.' },
      { status: 400 }
    )
  }

  if (eventType === 'payment_succeeded') {
    if (amountGbp !== undefined && Math.abs(amountGbp - Number(order.total_gbp)) > 0.01) {
      await db
        .from('webhook_events')
        .update({ status: 'failed', last_error: 'Payment amount mismatch' })
        .eq('provider', provider)
        .eq('event_id', providerEventId)
      return NextResponse.json(
        { ok: false, error: 'Payment amount mismatch against order total.' },
        { status: 400 }
      )
    }

    const { data: outcome, error: confirmErr } = await db.rpc('confirm_order_payment', {
      p_order_id: order.id,
      p_provider: provider,
      p_event_id: providerEventId,
      p_payment_intent_id: paymentIntentId ?? null,
      p_amount_gbp: amountGbp ?? null,
    })
    if (confirmErr) throw new Error(confirmErr.message)

    if (order.channel !== 'pos') {
      // Also runs for a repeated event, in case the first attempt stopped before queueing
      if (outcome === 'needs_review' || order.reconciliation_status === 'delayed_payment_after_expiry_needs_review') {
        await emailOrderNeedsReview(db, order)
      } else if (outcome !== 'already_recorded' || order.status === 'confirmed') {
        await emailOrderConfirmed(db, order)
        const { data: booking } = await db.from('service_bookings').select('*').eq('order_id', order.id).in('status', ['confirmed', 'pending_review']).maybeSingle()
        if (booking) await emailBooking(db, booking, booking.status === 'confirmed' ? 'confirmed' : 'received', true)
      }
    }
    if (outcome === 'confirmed' || outcome === 'reconciled' || outcome === 'needs_review') {
      await db.from('admin_notifications').insert({
        title: outcome === 'needs_review'
          ? `Action needed: paid order ${order.order_number} has no stock`
          : `New order: ${order.order_number}`,
        body: `${order.customer_name} — £${Number(order.total_gbp).toFixed(2)}`,
        severity: outcome === 'needs_review' ? 'warning' : 'info',
        action_url: '/admin/orders',
      })
    }

    await db
      .from('webhook_events')
      .update({ status: 'processed', processed_at: new Date().toISOString() })
      .eq('provider', provider)
      .eq('event_id', providerEventId)

    return NextResponse.json({ ok: true, status: outcome })
  }

  if (eventType === 'refund_succeeded') {
    const totalRefunded = amountGbp ?? Number(order.total_gbp)
    const nextPayStatus =
      totalRefunded >= Number(order.total_gbp) - 0.01 ? 'refunded' : 'partially_refunded'

    // Events can arrive out of order: an older partial refund must not undo a full one
    if (order.payment_status !== 'refunded' || nextPayStatus === 'refunded') await db
      .from('orders')
      .update({
        payment_status: nextPayStatus,
        status: nextPayStatus === 'refunded' ? 'refunded' : order.status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id)

    await db
      .from('order_refunds')
      .update({
        status: 'succeeded',
        confirmed_at: new Date().toISOString(),
      })
      .eq('order_id', order.id)
      .eq('status', 'pending_provider')

    if (order.channel !== 'pos') await emailOrderRefunded(db, order, totalRefunded)

    await db
      .from('webhook_events')
      .update({ status: 'processed', processed_at: new Date().toISOString() })
      .eq('provider', provider)
      .eq('event_id', providerEventId)

    return NextResponse.json({ ok: true, status: nextPayStatus })
  }

  if (eventType === 'payment_pending') {
    // A slower payment method is still clearing: keep the stock until Stripe gives a result
    await db
      .from('orders')
      .update({ reservation_expires_at: null, updated_at: new Date().toISOString() })
      .eq('id', order.id)
      .eq('status', 'pending_payment')
    await db
      .from('webhook_events')
      .update({ status: 'processed', processed_at: new Date().toISOString() })
      .eq('provider', provider)
      .eq('event_id', providerEventId)
    return NextResponse.json({ ok: true, status: 'pending_payment' })
  }

  if (eventType === 'dispute_created') {
    await db
      .from('orders')
      .update({
        reconciliation_status: 'disputed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id)

    await db
      .from('webhook_events')
      .update({ status: 'processed', processed_at: new Date().toISOString() })
      .eq('provider', provider)
      .eq('event_id', providerEventId)

    return NextResponse.json({ ok: true, status: 'disputed' })
  }

  // payment_failed or reservation_expired
  if (eventType === 'payment_failed') {
    const { data: recorded } = await db
      .from('order_payments')
      .select('id')
      .eq('provider_event_id', providerEventId)
      .maybeSingle()
    if (!recorded) {
      await db.from('order_payments').insert({
        order_id: order.id,
        provider,
        provider_event_id: providerEventId,
        payment_intent_id: paymentIntentId ?? null,
        amount_gbp: amountGbp ?? 0,
        status: 'failed',
      })
    }
  }

  // Online, a declined card is one attempt: the customer can still pay with another card,
  // so keep the order and its stock until the session expires.
  const canRetry = verified.rawEventType === 'payment_intent.payment_failed' && order.channel !== 'pos'
  if (canRetry) {
    await db
      .from('orders')
      .update({ payment_status: 'failed', updated_at: new Date().toISOString() })
      .eq('id', order.id)
      .eq('status', 'pending_payment')
  } else {
    const { error: cancelErr } = await db.rpc('cancel_unpaid_order', {
      p_order_id: order.id,
      p_reason: eventType,
      p_payment_status: eventType === 'payment_failed' ? 'failed' : 'unpaid',
    })
    if (cancelErr) throw new Error(cancelErr.message)
  }

  await db
    .from('webhook_events')
    .update({ status: 'processed', processed_at: new Date().toISOString() })
    .eq('provider', provider)
    .eq('event_id', providerEventId)

  return NextResponse.json({ ok: true, status: canRetry ? 'pending_payment' : 'cancelled' })
  } catch (err: any) {
    await db
      .from('webhook_events')
      .update({
        status: 'failed',
        last_error: String(err?.message || 'Unhandled webhook processing error').slice(0, 300),
      })
      .eq('provider', provider)
      .eq('event_id', providerEventId)

    return NextResponse.json(
      { ok: false, error: 'Webhook processing failed; safe to retry.' },
      { status: 500 }
    )
  }
}
