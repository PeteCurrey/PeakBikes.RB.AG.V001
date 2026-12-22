# Peak Bikes — Stripe Webhook Verification 008

**Document ID:** `PEAK_STRIPE_WEBHOOK_VERIFICATION_008`

- Endpoint: `POST /api/webhooks/payments` (`src/lib/payments/stripe-webhook.ts`).
- Verifies raw-body HMAC signatures via `stripe.webhooks.constructEvent()`, fails closed (`500` if secret missing, `401` if signature missing/invalid/expired).
- Supported events: `payment_intent.succeeded`, `payment_intent.payment_failed`, `payment_intent.canceled`, `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, and `charge.refunded`.
- Enforces `order_payments.provider_event_id` deduplication, `webhook_events` audit tracking, `payment_intent_id` matching, and `amountGbp` verification against `order.total_gbp`.
