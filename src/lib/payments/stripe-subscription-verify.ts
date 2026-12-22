import Stripe from 'stripe'

export function constructStripeSubscriptionEvent(params: {
  rawBody: string
  signatureHeader: string | null
  webhookSecret?: string
}):
  | { ok: true; event: Stripe.Event }
  | { ok: false; status: 400 | 401 | 500; error: string; code: string } {
  const secret = (params.webhookSecret ?? process.env.STRIPE_WEBHOOK_SECRET)?.trim()
  if (!secret) {
    return {
      ok: false,
      status: 500,
      error: 'Stripe webhook secret is not configured.',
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

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY?.trim() || 'sk_test_verify_only')
    const event = stripe.webhooks.constructEvent(params.rawBody, sig, secret, 300)
    return { ok: true, event }
  } catch {
    return {
      ok: false,
      status: 401,
      error: 'Invalid or expired Stripe webhook signature.',
      code: 'invalid_signature',
    }
  }
}
