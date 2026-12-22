import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { verifyAndParseStripeWebhook } from '@/lib/payments/stripe-webhook'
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
    .select('*, order_items(id, variant_id, location_id, qty_ordered)')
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

    const { data: existingPay } = await db
      .from('order_payments')
      .select('id')
      .eq('provider_event_id', providerEventId)
      .maybeSingle()

    if (!existingPay) {
      await db.from('order_payments').insert({
        order_id: order.id,
        provider,
        provider_event_id: providerEventId,
        payment_intent_id: paymentIntentId ?? null,
        amount_gbp: amountGbp ?? order.total_gbp,
        status: 'succeeded',
      })
    }

    // Delayed payment reconciliation: payment succeeded after reservation expired
    if (order.status === 'cancelled' && order.cancellation_reason === 'reservation_expired') {
      const lines = ((order.order_items as any[]) ?? [])
        .filter((i) => i.variant_id && i.location_id)
        .map((i) => ({ variant_id: i.variant_id, location_id: i.location_id, qty: i.qty_ordered }))

      const { error: reReserveErr } = await db.rpc('reserve_order_stock', {
        p_order_id: order.id,
        p_lines: lines,
        p_actor_id: null,
        p_actor_type: 'webhook',
      })

      if (!reReserveErr) {
        await db
          .from('orders')
          .update({
            status: 'confirmed',
            payment_status: 'paid',
            payment_intent_id: paymentIntentId ?? order.payment_intent_id,
            reconciliation_status: 'reconciled',
            confirmed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', order.id)

        await db
          .from('webhook_events')
          .update({ status: 'processed', processed_at: new Date().toISOString() })
          .eq('provider', provider)
          .eq('event_id', providerEventId)

        return NextResponse.json({ ok: true, status: 'confirmed', reconciled: true })
      }

      // Stock was sold to someone else after expiry -> flag for manual refund/review
      await db
        .from('orders')
        .update({
          payment_status: 'paid',
          payment_intent_id: paymentIntentId ?? order.payment_intent_id,
          reconciliation_status: 'delayed_payment_after_expiry_needs_review',
          updated_at: new Date().toISOString(),
        })
        .eq('id', order.id)

      await db
        .from('webhook_events')
        .update({ status: 'processed', processed_at: new Date().toISOString() })
        .eq('provider', provider)
        .eq('event_id', providerEventId)

      return NextResponse.json({
        ok: true,
        status: 'cancelled',
        reconciliationStatus: 'delayed_payment_after_expiry_needs_review',
      })
    }

    if (order.status === 'pending_payment') {
      await db.rpc('confirm_discount_redemption', { p_order_id: order.id })
      await db
        .from('orders')
        .update({
          status: 'confirmed',
          payment_status: 'paid',
          payment_intent_id: paymentIntentId ?? order.payment_intent_id,
          confirmed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', order.id)
    }

    await db
      .from('webhook_events')
      .update({ status: 'processed', processed_at: new Date().toISOString() })
      .eq('provider', provider)
      .eq('event_id', providerEventId)

    return NextResponse.json({ ok: true, status: 'confirmed' })
  }

  if (eventType === 'refund_succeeded') {
    const totalRefunded = amountGbp ?? Number(order.total_gbp)
    const nextPayStatus =
      totalRefunded >= Number(order.total_gbp) - 0.01 ? 'refunded' : 'partially_refunded'

    await db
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

    await db
      .from('webhook_events')
      .update({ status: 'processed', processed_at: new Date().toISOString() })
      .eq('provider', provider)
      .eq('event_id', providerEventId)

    return NextResponse.json({ ok: true, status: nextPayStatus })
  }

  if (eventType === 'payment_pending') {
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

  // payment_failed or reservation_expired -> release reserved stock idempotently
  const { data: existingFailedPay } = await db
    .from('order_payments')
    .select('id')
    .eq('provider_event_id', providerEventId)
    .maybeSingle()

  if (!existingFailedPay) {
    await db.from('order_payments').insert({
      order_id: order.id,
      provider,
      provider_event_id: providerEventId,
      payment_intent_id: paymentIntentId ?? null,
      amount_gbp: amountGbp ?? 0,
      status: 'failed',
    })
  }

  if (order.status === 'pending_payment') {
    await db.rpc('release_discount_reservation', { p_order_id: order.id })
    for (const item of (order.order_items as any[]) ?? []) {
      if (item.variant_id && item.location_id) {
        await db.rpc('release_variant_stock', {
          p_variant_id: item.variant_id,
          p_location_id: item.location_id,
          p_qty: item.qty_ordered,
          p_order_id: order.id,
          p_actor_id: null,
          p_actor_type: 'webhook',
          p_idempotency_key: `release:${order.id}:${item.variant_id}`,
        })
      }
    }

    await db
      .from('orders')
      .update({
        status: 'cancelled',
        payment_status: 'failed',
        cancellation_reason: eventType,
        cancelled_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id)
  }

  await db
    .from('webhook_events')
    .update({ status: 'processed', processed_at: new Date().toISOString() })
    .eq('provider', provider)
    .eq('event_id', providerEventId)

  return NextResponse.json({ ok: true, status: 'cancelled' })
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
