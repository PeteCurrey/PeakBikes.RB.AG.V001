# PEAK CD008 — Release Acceptance
**Directive:** Creative Directive 008 — Peak Club Plus Member Benefits  
**Overall Release Status:** **Implemented & Locally Tested — Staging Migration `0021` & CD007A Stripe Test Mode Blocked**

## 1. Acceptance Matrix
| Area | Status | Notes |
|---|---|---|
| Benefits Rules Engine & Margin Guardrails | **Implemented & Locally Tested** | 8/8 unit tests passing; 93/93 suite passing |
| Server-Side Checkout & Support Integration | **Implemented & Locally Tested** | Verified via `tsc`, `eslint`, and `next build` |
| Customer Peak Club & Support UI | **Implemented & Locally Tested** | Shows live per-benefit status; no live Plus checkout exposed |
| Admin Benefits Configuration & Audit API/UI | **Implemented & Locally Tested** | Gated by `customers:read` / `settings:manage` + `audit_logs` |
| Migration `0021` (`202612210021_peak_club_plus_benefits.sql`) | **Staged Locally — Not Deployed to Staging** | Needs owner SQL Editor execution on `eppddahwzrfeavsyxobz` |
| CD007A Stripe Test-Mode Gate | **Blocked** | `.env.local` has live keys (`rk_live_` / `pk_live_`); `membership_plans.stripe_price_id` is `null` |
| Commercial Launch / Paid Activation | **Awaiting Commercial Approval & CD007A** | All benefit flags and rules default to `false` / inactive |
| Production Deployment | **Not Deployed** | Production untouched |

## 2. Owner Actions Required Before Staging Activation
1. Apply `supabase/migrations/202612210021_peak_club_plus_benefits.sql` to staging project `eppddahwzrfeavsyxobz` via Supabase Dashboard SQL Editor.
2. Replace live-mode Stripe keys in `.env.local` with Stripe **test-mode** keys (`sk_test_...`, `pk_test_...`, `whsec_...`) and complete CD007A webhook & subscription lifecycle verification.
3. Once CD007A passes and commercial terms are approved, enable desired entitlements/rules in `/admin/peak-club`.
