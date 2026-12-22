# PEAK PRODUCTION STRIPE READINESS (014)

**Directive:** 014  
**Classification:** Read-Only Stripe Assessment (No Live Mode Modifications)

---

## 1. Environment Guardrail Audit (`LOCALLY VERIFIED`)

Inspected `src/lib/payments/stripe-client.ts` (`validateStripeEnvironment()`):
- **Production (`VERCEL_ENV === 'production'`):** Requires live keys (`sk_live_` / `rk_live_` and `pk_live_`). Test keys (`sk_test_`, `rk_test_`, `pk_test_`) throw an explicit error and are strictly prohibited.
- **Non-Production (`VERCEL_ENV !== 'production'`):** Requires test keys. Live keys (`sk_live_`, `rk_live_`, `pk_live_`) throw: `"Live Stripe keys are strictly prohibited in sandbox/staging mode."`

---

## 2. Current Key Configuration (`LOCALLY VERIFIED` / `LIVE VERIFIED`)

- **Vercel `Production` (`LIVE VERIFIED` via `vercel env ls`):** `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET` are configured exclusively in the `Production` scope.
- **Local `.env.local` (`LOCALLY VERIFIED`):** Currently contains `rk_live_51...`, `pk_live_51...`, and `whsec_kYz5...`.
  - **Risk:** Because `.env.local` has live-mode prefixes while `VERCEL_ENV` is unset locally, any local or non-production Stripe client initialisation invoking `validateStripeEnvironment()` will fail closed.
  - **Required Remediation:** Replace `.env.local` Stripe keys with Stripe **test-mode** keys (`rk_test_` / `sk_test_`, `pk_test_`, and test `whsec_`) while keeping live-mode keys strictly in Vercel `Production`.

---

## 3. Live Stripe Account & Webhook Verification (`NOT VERIFIED`)

- **Historical Account ID (`DOCUMENTATION VERIFIED`):** `acct_1Up6yV1LheID9Zy7` (`PEAK_STRIPE_FINAL_ACCEPTANCE_008.md`).
- **Live Webhook Endpoint & Product/Price Sync:** `NOT VERIFIED` under read-only constraints. Owner must confirm in Stripe Dashboard (Live Mode) that the production webhook points to the production domain `/api/webhooks/stripe` and matches `STRIPE_WEBHOOK_SECRET` in Vercel `Production`.
