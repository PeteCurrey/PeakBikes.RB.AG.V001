# Peak Bikes — Supplementary Creative Directive 007A: Stripe Test Mode Verification

**Document ID:** `PEAK_CREATIVE_DIRECTIVE_007A`  
**Staging Project:** `eppddahwzrfeavsyxobz` (`Peak Bikes`, `eu-west-1`)  
**Status:** **BLOCKED ON EXTERNAL CREDENTIALS** — Stripe test-mode credentials are not configured in `.env.local` or `membership_plans`

---

## 1. Environment & Dependency Audit
- `.env.local` contains only `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_SITE_URL`.
- **Missing Stripe Test-Mode Values:**
  1. `STRIPE_SECRET_KEY` (`sk_test_...`)
  2. `STRIPE_WEBHOOK_SECRET` (`whsec_...`)
  3. `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (`pk_test_...`) — optional for Stripe-hosted Checkout, required if embedded Elements are later used.
  4. `membership_plans.stripe_product_id` and `membership_plans.stripe_price_id` (`price_...`) for `peak_club_plus_monthly` (£7.99/month GBP) and `peak_club_plus_annual` (£79.00/year GBP), currently `null` in staging `eppddahwzrfeavsyxobz`.
- `stripe` CLI is not installed locally (`stripe not found`).
- Per Directive 007A Section 3 & 14: **stop at missing credentials; do not invent credentials or treat mocked/503 responses as live Stripe verification.**
