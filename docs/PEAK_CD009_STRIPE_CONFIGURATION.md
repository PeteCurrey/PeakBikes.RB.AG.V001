# PEAK CD009 — Stripe Configuration
**Environment:** Staging / Development (`.env.local`)

## 1. Environment Inspection (Secrets Redacted)
- `STRIPE_SECRET_KEY`: Currently prefixed `rk_live_...` (**LIVE / RESTRICTED KEY DETECTED — BLOCKED BY SAFETY GUARD**)
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: Currently prefixed `pk_live_...` (**LIVE KEY DETECTED**)
- `STRIPE_WEBHOOK_SECRET`: Present (`whsec_...`)

## 2. Environment Isolation & Guardrails
- `isStripeTestModeConfigured()` in `src/lib/payments/stripe-client.ts` returns `false` unless `STRIPE_SECRET_KEY` starts with `sk_test_`.
- `isStripeBillingConfigured()` in `src/lib/payments/stripe-billing.ts` returns `false` unless `STRIPE_SECRET_KEY` starts with `sk_test_`.
- Both `getStripeServerClient()` and `getStripeBillingClient()` throw an explicit error if `sk_live_` or `rk_live_` is detected, preventing accidental live-mode Stripe API calls in staging/development.

## 3. Required Owner Action for External Stripe Test Verification
Supply valid **Stripe Test Mode** credentials in `.env.local`:
- `STRIPE_SECRET_KEY=sk_test_...`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...`
- `STRIPE_WEBHOOK_SECRET=whsec_...` (from Stripe Test Dashboard webhook or `stripe listen`)
- Populate `membership_plans.stripe_price_id` on staging (`eppddahwzrfeavsyxobz`) with the test-mode recurring GBP price IDs for `peak_club_plus_monthly` (£7.99/mo) and `peak_club_plus_annual` (£79.00/yr).
