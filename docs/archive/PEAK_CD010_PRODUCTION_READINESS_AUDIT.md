# PEAK CD010 — Production Readiness Audit
**Directive:** Creative Directive 010 — Production Readiness, Payment Security & Controlled Release Preparation  
**Repository:** `PeteCurrey/PeakBikes.RB.AG.V001`  
**Staging Project:** `eppddahwzrfeavsyxobz` (`eu-west-1`)  
**Production:** Read-only audit; untouched

## 1. Initial Findings Register & Remediations
| Severity | Finding | Status | Remediation |
|---|---|---|---|
| **High** | `POST /api/webhooks/payments` inserted `webhook_events` as `'received'` rather than claiming `'processing'` atomically, and had no `try/catch` to mark `'failed'` on unhandled errors for safe retry. | **Resolved** | Implemented concurrency-safe `'processing'` claim in `src/app/api/webhooks/payments/route.ts`, reclaim of `'failed'` rows, and `try/catch` failure marking (`500` retryable). |
| **High** | `processStripeSubscriptionEvent` (`checkout.session.completed`) in `src/lib/payments/stripe-billing.ts` unconditionally set `status: 'active'` even if `session.payment_status` was not `'paid'` / `'no_payment_required'`, and did not mark `webhook_events` as `'processed'`. | **Resolved** | Gated `status: 'active'` on `session.payment_status === 'paid' || 'no_payment_required'` (otherwise `'incomplete'`), gated activation notification on `sessionPaid`, and marked `webhook_events` `'processed'`. |
| **High** | `validateStripeEnvironment()` did not enforce bidirectional production vs staging/dev key separation (`VERCEL_ENV === 'production'` rejecting `sk_test_`/`pk_test_`, non-production rejecting `sk_live_`/`rk_live_`/`pk_live_`). | **Resolved** | Added fail-closed `validateStripeEnvironment()` in `src/lib/payments/stripe-client.ts` and unit tests in `production-readiness-010.test.ts`. |
| **High (External Blocker)** | `.env.local` holds `rk_live_` / `pk_live_` keys and staging `membership_plans.stripe_price_id` is `null`, preventing live Stripe test-mode transactions against `api.stripe.com`. | **Blocked (Owner Action)** | Must supply `sk_test_`, `pk_test_`, `whsec_` and test-mode `stripe_price_id` values on staging. |
| **Medium** | Repo-wide `npm run lint` has 66 pre-existing issues (44 errors, 22 warnings) in unrelated legacy files. | **Recorded** | Baseline unchanged; all CD008/CD009/CD010 files pass targeted `eslint` with 0 errors. |
| **Low** | Next.js 16 emits React 18 deprecation warning during `next build --webpack`. | **Informational** | Upgrade to React 19 planned as a separate dependency directive. |
