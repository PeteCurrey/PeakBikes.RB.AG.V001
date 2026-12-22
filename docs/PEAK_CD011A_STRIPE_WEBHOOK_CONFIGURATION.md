# PEAK CD011A — Stripe Webhook Configuration
**Supported Approaches:** Both Stripe CLI local forwarding **and** Stripe Test Dashboard HTTPS endpoints are supported without requiring Stripe CLI in staging.

## 1. Endpoints
- **Ecommerce Payments:** `POST /api/webhooks/payments`
- **Peak Club Plus Subscriptions:** `POST /api/webhooks/subscriptions`

## 2. Required Test-Mode Event Subscriptions
### `/api/webhooks/payments`
- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `checkout.session.expired`
- `payment_intent.succeeded`
- `payment_intent.payment_failed`
- `payment_intent.canceled`
- `charge.refunded`
- `charge.dispute.created`

### `/api/webhooks/subscriptions`
- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.paid`
- `invoice.payment_failed`

## 3. Concurrency & Verification Controls
- Both endpoints verify `stripe-signature` against the unmodified raw body (`await req.text()`).
- `/api/webhooks/payments` enforces a 60-second `webhook_events` lease (`status = 'received'`) with atomic compare-and-swap reclaim.
- **Safety:** Do not create live-mode webhook endpoints against staging URLs.
