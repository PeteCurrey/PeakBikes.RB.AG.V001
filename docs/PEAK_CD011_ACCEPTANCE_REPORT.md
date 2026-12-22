# PEAK CD011 — Acceptance Report
**Directive:** Creative Directive 011 — External Stripe Test-Mode Verification & Commercial Payment Acceptance  
**Staging Supabase Project:** `eppddahwzrfeavsyxobz` (`eu-west-1`)  
**Final Acceptance Decision:** **B. ACCEPTED WITH RESTRICTIONS (External Stripe Test-Mode Verification Blocked)**

## 1. Summary of Findings
- **Fail-Closed Safety Confirmed:** `.env.local` currently contains `STRIPE_SECRET_KEY=rk_live_...` and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...`, and `stripe` CLI is not installed (`stripe not found`). `validateStripeEnvironment()` refuses live keys in non-production environments, `isStripeTestModeConfigured()` and `isStripeBillingConfigured()` return `false`, and zero live transactions were attempted.
- **Staging Database State Confirmed:** `membership_plans` on `eppddahwzrfeavsyxobz` has `peak_club_plus_monthly` (£7.99/mo) and `peak_club_plus_annual` (£79.00/yr), both with `is_public = false`, `is_active = true`, and `stripe_price_id = null`. Paid benefits remain disabled (`false`).
- **Regression Suite:** `npx tsc --noEmit` (`0` errors) and `16/16` Playwright tests passed. Unit tests ran `103/104` passing (`1` pre-existing failure in `permissions.test.ts:56` due to `'MERCHANDISING STUDIO'` in admin nav).

## 2. Exact Owner Actions Required to Unblock Full External Acceptance (Option A)
1. Replace `rk_live_...` / `pk_live_...` in `.env.local` (or staging secrets) with Stripe **test-mode** credentials:
   - `STRIPE_SECRET_KEY=sk_test_...`
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...`
   - `STRIPE_WEBHOOK_SECRET=whsec_...`
2. Optionally install Stripe CLI (`brew install stripe/stripe-cli/stripe`) for local webhook forwarding (`stripe listen`).
3. Create the Peak Club Plus Monthly (£7.99/mo) and Annual (£79.00/yr) recurring GBP prices in Stripe Test Mode and set `membership_plans.stripe_price_id` on staging `eppddahwzrfeavsyxobz` (keeping `is_public = false`).
4. Re-run CD011 Scenarios A–F, monthly/annual test subscriptions, refunds, and webhook delivery checks.
