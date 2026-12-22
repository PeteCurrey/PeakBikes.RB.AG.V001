# PEAK CD010 — Webhook Reliability Report
**Endpoints:** `POST /api/webhooks/payments`, `POST /api/webhooks/subscriptions`

## 1. Reliability & Concurrency Hardening
- **Raw Body Verification:** Both routes read `await req.text()` prior to parsing and verify `stripe-signature` via `stripe.webhooks.constructEvent(..., 300)` (failing closed on missing secret or invalid/expired signature).
- **Concurrency-Safe Event Claiming (`/api/webhooks/payments`):**
  - Inserts into `webhook_events` with `status: 'processing'` before running order/stock/discount mutations.
  - Concurrent duplicate deliveries hit the unique `(provider, event_id)` constraint and return `{ ok: true, deduplicated: true }` without double-processing.
  - Unhandled exceptions in the `try` block mark `webhook_events.status = 'failed'` with `last_error` and return HTTP `500` so Stripe retries safely; subsequent retries reclaim `'failed'` rows atomically.
- **Payment Status Gating:** `checkout.session.completed` only triggers `payment_succeeded` when `session.payment_status` is `'paid'` or `'no_payment_required'`; unpaid async sessions record `payment_pending` without confirming the order.
- **Delayed Payment Reconciliation:** If payment succeeds after a 15-minute reservation expired, `reserve_order_stock()` attempts re-reservation; if stock was sold, the order is flagged `delayed_payment_after_expiry_needs_review` for refund/review.
