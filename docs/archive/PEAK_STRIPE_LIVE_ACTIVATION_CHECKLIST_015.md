# PEAK STRIPE LIVE ACTIVATION CHECKLIST (015)

**Directive:** 015  
**Status:** **LIVE PAYMENTS NOT ACTIVATED** (Awaiting Explicit Project Owner Approval)

---

## 1. Current Stripe Configuration Audit (`LOCALLY VERIFIED` / `LIVE VERIFIED`)

- **Vercel Production (`LIVE VERIFIED`):** `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET` are configured in the `Production` environment scope.
- **Environment Guard (`LOCALLY VERIFIED`):** `validateStripeEnvironment()` in `src/lib/payments/stripe-client.ts` enforces live keys (`sk_live_` / `rk_live_` + `pk_live_`) when `VERCEL_ENV === 'production'` and rejects live keys in non-production.
- **Webhook Security (`LOCALLY VERIFIED` / `LIVE VERIFIED`):**
  - `/api/webhooks/payments` and `/api/webhooks/subscriptions` verify raw-body HMAC signatures via `STRIPE_WEBHOOK_SECRET` (fail-closed; live production `POST /api/webhooks/payments` without signature returned HTTP `401`).
  - `webhook_events` lease table prevents duplicate processing across concurrent workers.
  - `/api/checkout` computes UK 20% VAT, shipping thresholds (`£50`), and Peak Club Plus pricing strictly server-side from Supabase with `idempotency_key` deduplication.

---

## 2. Mandatory Owner Actions Before Activating Real Transactions

1. **Stripe Dashboard Webhook Verification (`NOT VERIFIED`):** Confirm in Stripe Dashboard (Live Mode) that webhook endpoints point to:
   - `https://peak-bikes-rb-ag-v001.vercel.app/api/webhooks/payments` (or custom production domain)
   - `https://peak-bikes-rb-ag-v001.vercel.app/api/webhooks/subscriptions`
   and that their signing secret matches `STRIPE_WEBHOOK_SECRET` in Vercel `Production`.
2. **Stripe `stripe_price_id` Mapping (`NOT VERIFIED`):** Confirm Peak Club Plus / product `stripe_price_id` values in Supabase match Live Mode Stripe Prices.
3. **Controlled End-to-End Payment Verification:** Execute an owner-approved controlled checkout & webhook reconciliation test before announcing commercial launch.
4. **Local `.env.local` Hygiene:** Replace live Stripe keys in local `.env.local` with test-mode keys (`rk_test_` / `pk_test_`) for local development.
