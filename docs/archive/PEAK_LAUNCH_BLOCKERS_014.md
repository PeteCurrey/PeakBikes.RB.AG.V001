# PEAK LAUNCH BLOCKERS (014)

**Directive:** 014 — Single-Project Launch & Full Website Productionisation  
**Sole Supabase Project:** `eppddahwzrfeavsyxobz`  
**Vercel Project:** `peter-currey-s-projects/peak-bikes-rb-ag-v001`

---

## 1. Owner Configuration Items Required Before Commercial Go-Live

| # | Item | Impact | Required Owner Action | Evidence |
|---|---|---|---|---|
| 1 | **`CRON_SECRET` missing in Vercel Production** | Scheduled CMS publication (`/api/internal/cron/orchestrator` at `0 3 * * *`) fails closed without `CRON_SECRET`. | Add a cryptographically secure `CRON_SECRET` to Vercel `Production` environment variables for `peak-bikes-rb-ag-v001`. | `LIVE VERIFIED` (`vercel env ls`) |
| 2 | **Uncommitted Git Working Tree on `main`** | Vercel Production deploys from committed Git state; local fixes (removing `static_fallback`, fixing `PGRST201`, removing fake reviews/starter cart) are uncommitted atop `adf0385c4c19555ac66849f1eab41338d5f04103`. | Review, commit, and push all verified changes on `main` before deploying to Vercel Production. | `LOCALLY VERIFIED` |
| 3 | **Stripe Live Mode Webhook & End-to-End Payment Verification** | Live payment processing must not be activated until webhook delivery and `stripe_price_id` mapping are verified end-to-end. Also replace live keys in local `.env.local` with test-mode keys for local dev. | Verify `/api/webhooks/payments` and `/api/webhooks/subscriptions` in Stripe Dashboard (Live Mode) and complete owner-approved end-to-end payment verification. | `LOCALLY VERIFIED` / `NOT VERIFIED` |

---

## 2. Optional / Deferred Non-Blocking Dependencies

- **`RESEND_API_KEY` (Unset):** Transactional email and automation email dispatch fail closed cleanly until `RESEND_API_KEY` is configured.
- **`OPENAI_API_KEY` / `TAVILY_API_KEY` / `SERPER_API_KEY` (Unset):** Chatbot operates cleanly as a first-party deterministic catalogue assistant; external research stays disabled pending DPO/DPA approval.
- **Migration Ledger Reconciliation (`supabase_migrations.schema_migrations`):** All required tables (including `0023` and `0024`) are verified live on `eppddahwzrfeavsyxobz`; ledger alignment for SQL Editor-applied migrations is optional CLI hygiene.
- **Recent Failed Vercel Deploy (`gudztvn33`):** Inspect build logs in Vercel Dashboard before redeploying.
