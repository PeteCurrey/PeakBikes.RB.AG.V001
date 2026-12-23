# PEAK CD011 — Monthly Subscription Verification
**Plan:** `peak_club_plus_monthly` (£7.99/mo, GBP, `is_public = false`, `stripe_price_id = null`)  
**Status:** **Blocked on External Stripe Test-Mode Credentials & Test Price ID**

- Genuine Stripe test-mode monthly subscription checkout, webhook activation, customer dashboard display, and cancellation could **not** be executed because `.env.local` lacks `sk_test_...` and `membership_plans.stripe_price_id` is `null`.
- Unauthenticated `POST /api/account/peak-club/checkout` rejection (`401`) and subscription lifecycle unit tests remain verified.
