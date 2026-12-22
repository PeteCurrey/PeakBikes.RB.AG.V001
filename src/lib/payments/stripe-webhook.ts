import Stripe from 'stripe'
import { paymentWebhookSchema, type PaymentWebhookPayload } from '../admin/orders.ts'

export type WebhookVerificationResult =
  | {
      ok: true
      signatureVerified: true
      payload: PaymentWebhookPayload
      rawEventType: string
    }
  | {
      ok: false
      status: 400 | 401 | 500
      error: string
      code:
        | 'webhook_secret_missing'
        | 'missing_signature'
        | 'invalid_signature'
        | 'invalid_payload'
        | 'unsupported_event'
    }

let cachedStripe: Stripe | null = null

function getStripeClient(): Stripe {
  if (!cachedStripe) {
    // Stripe webhook signature verification uses webhookSecret directly;
    // API key is only needed for outbound Stripe API calls.
    const apiKey = process.env.STRIPE_SECRET_KEY?.trim() || 'sk_webhook_verify_only'
    cachedStripe = new Stripe(apiKey)
  }
  return cachedStripe
}

/**
 * Verifies a Stripe webhook request against the unmodified raw request body
 * using `stripe.webhooks.constructEvent()` and maps it to Peak Bikes'
 * internal payment webhook payload.
 *
 * Security guarantees:
 * - Rejects missing `STRIPE_WEBHOOK_SECRET` (fail-closed; never bypasses).
 * - Rejects missing, malformed, tampered, or expired `stripe-signature` headers.
 * - Never logs or exposes `STRIPE_WEBHOOK_SECRET` or `STRIPE_SECRET_KEY`.
 */
export function verifyAndParseStripeWebhook(params: {
  rawBody: string
  signatureHeader: string | null
  webhookSecret?: string
  toleranceSeconds?: number
}): WebhookVerificationResult {
  const secret = (params.webhookSecret ?? process.env.STRIPE_WEBHOOK_SECRET)?.trim()
  if (!secret) {
    return {
      ok: false,
      status: 500,
      error: 'Stripe webhook verification is not configured.',
      code: 'webhook_secret_missing',
    }
  }

  const sig = params.signatureHeader?.trim()
  if (!sig) {
    return {
      ok: false,
      status: 401,
      error: 'Missing stripe-signature header.',
      code: 'missing_signature',
    }
  }

  let event: Stripe.Event
  try {
    const stripe = getStripeClient()
    event = stripe.webhooks.constructEvent(
      params.rawBody,
      sig,
      secret,
      params.toleranceSeconds ?? 300
    )
  } catch {
    return {
      ok: false,
      status: 401,
      error: 'Invalid or expired Stripe webhook signature.',
      code: 'invalid_signature',
    }
  }

  // 1. Standard Stripe Event Objects (payment_intent.* / checkout.session.*)
  if (
    event.type === 'payment_intent.succeeded' ||
    event.type === 'payment_intent.payment_failed' ||
    event.type === 'payment_intent.canceled'
  ) {
    const pi = event.data.object as Stripe.PaymentIntent
    const orderId = pi.metadata?.order_id || pi.metadata?.orderId
    const amountPence =
      event.type === 'payment_intent.succeeded'
        ? (pi.amount_received ?? pi.amount)
        : pi.amount

    const mapped = paymentWebhookSchema.safeParse({
      provider: 'stripe',
      providerEventId: event.id,
      orderId,
      paymentIntentId: pi.id,
      eventType:
        event.type === 'payment_intent.succeeded' ? 'payment_succeeded' : 'payment_failed',
      amountGbp: typeof amountPence === 'number' ? Math.round(amountPence) / 100 : undefined,
    })

    if (!mapped.success) {
      return {
        ok: false,
        status: 400,
        error: 'Stripe PaymentIntent event missing valid order_id metadata.',
        code: 'invalid_payload',
      }
    }

    return {
      ok: true,
      signatureVerified: true,
      payload: mapped.data,
      rawEventType: event.type,
    }
  }

  if (
    event.type === 'checkout.session.completed' ||
    event.type === 'checkout.session.async_payment_succeeded' ||
    event.type === 'checkout.session.async_payment_failed' ||
    event.type === 'checkout.session.expired'
  ) {
    const session = event.data.object as Stripe.Checkout.Session
    const orderId = session.metadata?.order_id || session.metadata?.orderId || session.client_reference_id
    const paymentIntentId =
      typeof session.payment_intent === 'string'
        ? session.payment_intent
        : session.payment_intent?.id

    const mappedEventType =
      event.type === 'checkout.session.async_payment_succeeded'
        ? 'payment_succeeded'
        : event.type === 'checkout.session.completed'
          ? session.payment_status === 'paid' || session.payment_status === 'no_payment_required'
            ? 'payment_succeeded'
            : 'payment_pending'
          : event.type === 'checkout.session.async_payment_failed'
            ? 'payment_failed'
            : 'reservation_expired'

    const mapped = paymentWebhookSchema.safeParse({
      provider: 'stripe',
      providerEventId: event.id,
      orderId,
      paymentIntentId,
      eventType: mappedEventType,
      amountGbp:
        typeof session.amount_total === 'number'
          ? Math.round(session.amount_total) / 100
          : undefined,
    })

    if (!mapped.success) {
      return {
        ok: false,
        status: 400,
        error: 'Stripe Checkout Session event missing valid order_id metadata.',
        code: 'invalid_payload',
      }
    }

    return {
      ok: true,
      signatureVerified: true,
      payload: mapped.data,
      rawEventType: event.type,
    }
  }

  if (event.type === 'charge.refunded') {
    const charge = event.data.object as Stripe.Charge
    const paymentIntentId =
      typeof charge.payment_intent === 'string'
        ? charge.payment_intent
        : charge.payment_intent?.id
    const orderId = charge.metadata?.order_id || charge.metadata?.orderId

    const mapped = paymentWebhookSchema.safeParse({
      provider: 'stripe',
      providerEventId: event.id,
      orderId,
      paymentIntentId,
      eventType: 'refund_succeeded',
      amountGbp:
        typeof charge.amount_refunded === 'number'
          ? Math.round(charge.amount_refunded) / 100
          : undefined,
    })

    if (mapped.success) {
      return {
        ok: true,
        signatureVerified: true,
        payload: mapped.data,
        rawEventType: event.type,
      }
    }
  }

  if (event.type === 'charge.dispute.created') {
    const dispute = event.data.object as Stripe.Dispute
    const paymentIntentId =
      typeof dispute.payment_intent === 'string'
        ? dispute.payment_intent
        : dispute.payment_intent?.id
    const orderId = dispute.metadata?.order_id || dispute.metadata?.orderId

    const mapped = paymentWebhookSchema.safeParse({
      provider: 'stripe',
      providerEventId: event.id,
      orderId,
      paymentIntentId,
      eventType: 'dispute_created',
      amountGbp:
        typeof dispute.amount === 'number'
          ? Math.round(dispute.amount) / 100
          : undefined,
    })

    if (mapped.success) {
      return {
        ok: true,
        signatureVerified: true,
        payload: mapped.data,
        rawEventType: event.type,
      }
    }
  }

  // 2. Signed Peak Bikes internal/structured event format (if wrapped in Stripe-signed JSON)
  const direct = paymentWebhookSchema.safeParse(event.data?.object)
  if (direct.success) {
    return {
      ok: true,
      signatureVerified: true,
      payload: {
        ...direct.data,
        providerEventId: event.id || direct.data.providerEventId,
      },
      rawEventType: event.type,
    }
  }

  return {
    ok: false,
    status: 400,
    error: `Unsupported Stripe event type: ${event.type}`,
    code: 'unsupported_event',
  }
}
