# PEAK CD009 — Webhook Security Report
**Endpoints:** `POST /api/webhooks/payments`, `POST /api/webhooks/subscriptions`

## 1. Cryptographic Verification & Idempotency
- Both endpoints read the unmodified raw request body via `await req.text()` and verify `stripe-signature` via `stripe.webhooks.constructEvent(..., toleranceSeconds = 300)`.
- Missing `STRIPE_WEBHOOK_SECRET` fails closed (`500`). Missing, tampered, or expired signatures are rejected (`401`).
- `POST /api/webhooks/payments` checks both `webhook_events` (`status = 'processed'`) and `order_payments.provider_event_id` for idempotent deduplication across payments, async pending states, refunds, and disputes.

## 2. Supported Events & Hardening
- `checkout.session.completed`: Only transitions to `payment_succeeded` when `session.payment_status === 'paid' || session.payment_status === 'no_payment_required'`; unpaid async sessions map to `payment_pending` without confirming the order.
- `checkout.session.async_payment_succeeded` / `payment_intent.succeeded`: Verifies `payment_intent_id` and `amountGbp` against `order.total_gbp`, confirms order, and handles delayed payment after reservation expiry.
- `checkout.session.async_payment_failed` / `payment_intent.payment_failed` / `checkout.session.expired`: Releases reserved stock and discount reservations idempotently.
- `charge.refunded`: Updates `orders.payment_status` (`partially_refunded` / `refunded`) and confirms `order_refunds`.
- `charge.dispute.created`: Flags `orders.reconciliation_status = 'disputed'`.
- Subscription webhooks (`/api/webhooks/subscriptions`): Verify signature via `constructStripeSubscriptionEvent()` and deduplicate via `subscription_events.stripe_event_id` + `webhook_events`.
