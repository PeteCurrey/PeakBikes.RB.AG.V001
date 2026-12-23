# Peak Bikes — Stripe Billing Implementation 001

**Document ID:** `PEAK_STRIPE_BILLING_IMPLEMENTATION_001`

- **Plans:** `peak_club_plus_monthly` (£7.99/month) and `peak_club_plus_annual` (£79.00/year), GBP, configurable in `membership_plans` with no hardcoded live price IDs.
- **Checkout (`POST /api/account/peak-club/checkout`):** Authenticated customer only, idempotency key, duplicate-subscription guard (`409`), pre-contract terms acceptance required, fails closed (`503`) if Stripe test-mode `sk_test_*` / `stripe_price_id` is absent.
- **Webhooks (`POST /api/webhooks/subscriptions`):** Raw-body `stripe.webhooks.constructEvent()`, `subscription_events.stripe_event_id` idempotency, out-of-order `last_stripe_event_created_at` guard, handling `checkout.session.completed`, `customer.subscription.*`, `invoice.paid`, and `invoice.payment_failed`.
