# Peak Bikes — Stripe Checkout Acceptance 001

**Document ID:** `PEAK_STRIPE_CHECKOUT_ACCEPTANCE_001`

- **Unauthenticated Checkout Rejection:** **PASS — externally verified** (`POST /api/account/peak-club/checkout` returns `401`).
- **Fail-Closed Without Test Keys:** **PASS — externally verified** (`POST /api/account/peak-club/checkout` returns `503` when `STRIPE_SECRET_KEY` / `stripe_price_id` are absent).
- **Live Stripe-Hosted Monthly (£7.99) & Annual (£79.00) Test Checkout:** **BLOCKED** — requires `STRIPE_SECRET_KEY` (`sk_test_...`) and test `stripe_price_id` values in staging.
