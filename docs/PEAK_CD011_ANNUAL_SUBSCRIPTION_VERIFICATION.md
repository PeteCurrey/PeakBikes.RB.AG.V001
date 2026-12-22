# PEAK CD011 — Annual Subscription Verification
**Plan:** `peak_club_plus_annual` (£79.00/yr, GBP, `is_public = false`, `stripe_price_id = null`)  
**Status:** **Blocked on External Stripe Test-Mode Credentials & Test Price ID**

- Genuine Stripe test-mode annual subscription checkout, webhook activation, and billing period verification could **not** be executed because `.env.local` lacks `sk_test_...` and `membership_plans.stripe_price_id` is `null`.
