# PEAK CD011A — Environment Separation Report
**Staging Supabase Project:** `eppddahwzrfeavsyxobz` (`eppddahwzrfeavsyxobz.supabase.co`)  
**Production:** Read-only; untouched

## 1. Credential Ownership & Separation
| Environment | Stripe Secret Key | Stripe Publishable Key | Webhook Secret | Enforcement |
|---|---|---|---|---|
| **Local Dev** (`.env.local`) | Must be `sk_test_...` | Must be `pk_test_...` | `whsec_...` (CLI or local test) | `validateStripeEnvironment()` rejects `sk_live_` / `rk_live_` / `pk_live_` |
| **Staging / Preview** (`VERCEL_ENV=preview`) | Must be `sk_test_...` | Must be `pk_test_...` | `whsec_...` (Staging Test Dashboard) | `validateStripeEnvironment()` rejects `sk_live_` / `rk_live_` / `pk_live_` |
| **Production** (`VERCEL_ENV=production`) | Production Secret Manager (`sk_live_...`) | Production Env (`pk_live_...`) | Production Webhook Secret | `validateStripeEnvironment()` rejects `sk_test_` / `pk_test_` and mixed keys |

## 2. Current `.env.local` State (Redacted)
- `STRIPE_SECRET_KEY=rk_live_...`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...`
- `STRIPE_WEBHOOK_SECRET=whsec_kY...`
- **Result:** Safely blocked in local/staging by `validateStripeEnvironment()` (`isStripeTestModeConfigured() === false`, `isStripeBillingConfigured() === false`). Live credentials were **not** overwritten.

## 3. Secure Procedure for Supplying Test Credentials
1. Copy your Stripe **Test Mode** secret key (`sk_test_...`), publishable key (`pk_test_...`), and webhook signing secret (`whsec_...`) from the Stripe Test Dashboard (never commit to Git or paste in chat).
2. Update `.env.local` for local testing and Vercel Preview/Staging environment variables for staging.
3. Verify `isStripeTestModeConfigured()` returns `true` before running CD011 external test transactions.
