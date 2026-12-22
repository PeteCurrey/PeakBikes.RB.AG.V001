# PEAK CD010A — External Stripe Test Preparation
**Staging Supabase Project:** `eppddahwzrfeavsyxobz` (`eu-west-1`)

## 1. Required `.env.local` / Staging Secrets (Never Commit)
1. `STRIPE_SECRET_KEY=sk_test_...` (replace current `rk_live_...`)
2. `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...` (replace current `pk_live_...`)
3. `STRIPE_WEBHOOK_SECRET=whsec_...` (Stripe Test Dashboard webhook signing secret or `stripe listen --forward-to`)

## 2. Safe Test-Mode Product & Price Association Procedure
1. In **Stripe Dashboard (Test Mode)**, create product `Peak Club Plus` with two recurring GBP prices:
   - Monthly: `£7.99 / month` (`price_...`)
   - Annual: `£79.00 / year` (`price_...`)
2. On staging Supabase `eppddahwzrfeavsyxobz` ONLY, update `public.membership_plans` (`is_public` remains `false`):
   - `peak_club_plus_monthly`: set `stripe_price_id` to the monthly test `price_...`
   - `peak_club_plus_annual`: set `stripe_price_id` to the annual test `price_...`
3. Configure Stripe Test Mode webhook endpoints for `/api/webhooks/payments` and `/api/webhooks/subscriptions`, then run end-to-end test-card checkout, refund, and subscription lifecycle verification.
