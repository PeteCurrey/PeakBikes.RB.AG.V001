# PEAK CD010 — Deployment & Environment Audit
**Files Audited:** `vercel.json`, `.env.local` (keys redacted), `src/lib/payments/stripe-client.ts`, `src/lib/payments/stripe-billing.ts`

## 1. Environment Separation (`validateStripeEnvironment()`)
- **Production (`VERCEL_ENV === 'production'`):** Rejects `sk_test_` and `pk_test_`; requires matching live keys.
- **Staging / Preview / Local (`VERCEL_ENV !== 'production'`):** Rejects `sk_live_`, `rk_live_`, and `pk_live_`; requires `sk_test_` and `pk_test_`.
- Both `getStripeServerClient()` and `getStripeBillingClient()` throw if `validateStripeEnvironment().valid` is `false`.

## 2. Current `.env.local` Finding
- `NEXT_PUBLIC_SUPABASE_URL`: Points to staging (`eppddahwzrfeavsyxobz.supabase.co`).
- `STRIPE_SECRET_KEY`: Currently `rk_live_...` (blocked by `validateStripeEnvironment()`).
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: Currently `pk_live_...` (blocked by `validateStripeEnvironment()`).
- `STRIPE_WEBHOOK_SECRET`: Present (`whsec_...`).

## 3. Vercel Configuration (`vercel.json`)
- Framework: `nextjs`.
- Scheduled cron: `/api/internal/cron/orchestrator` (`0 3 * * *`).
- Secrets are server-side only (no `NEXT_PUBLIC_` secret keys).
