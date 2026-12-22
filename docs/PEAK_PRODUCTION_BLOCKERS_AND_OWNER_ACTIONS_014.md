# PEAK PRODUCTION BLOCKERS AND OWNER ACTIONS (014)

**Directive:** 014  
**Classification:** Mandatory Pre-Release Checklist

---

## 1. Hard Blockers (Must Resolve Before Production Release)

| # | Blocker | Evidence | Required Owner Action |
|---|---|---|---|
| 1 | **Single Supabase Project (`eppddahwzrfeavsyxobz`)** — no separate staging vs. production DB isolation exists in org `rfycqbmmxqfxmemaqsan` | `LIVE VERIFIED` (`supabase projects list`) | Confirm whether `eppddahwzrfeavsyxobz` is the intended production database (and provision a separate staging project later), OR provision a dedicated production Supabase project now. |
| 2 | **`CRON_SECRET` missing in Vercel Production** | `LIVE VERIFIED` (`vercel env ls --project peak-bikes-rb-ag-v001`) | Add `CRON_SECRET` to Vercel `Production` environment variables before enabling scheduled CMS publication. |
| 3 | **Dirty Git Working Tree (`~40+` uncommitted files)** | `LOCALLY VERIFIED` (`git status --short`) | Review, commit, and push the verified CD009–CD011B-1 changes on `main` (currently at `adf0385c4c19555ac66849f1eab41338d5f04103`). |
| 4 | **Unauthorised Pending Migrations (`0023`, `0024_ai_unified_builder_pitcrew.sql`)** | `LOCALLY VERIFIED` | Move `0023` and `0024_ai_unified_builder_pitcrew.sql` out of `supabase/migrations/` before any CLI migration workflow. |

---

## 2. Non-Blocking Warnings & Operational Hygiene

| # | Item | Evidence | Recommended Action |
|---|---|---|---|
| 5 | **Live Stripe keys in local `.env.local`** (`rk_live_51...`, `pk_live_51...`) | `LOCALLY VERIFIED` | Replace `.env.local` Stripe keys with test-mode keys so `validateStripeEnvironment()` passes locally without `VERCEL_ENV=production`. |
| 6 | **Recent failed Vercel deploy (`gudztvn33`)** | `LIVE VERIFIED` | Inspect `gudztvn33` logs in Vercel Dashboard before triggering production deploy. |
| 7 | **Pre-existing ESLint baseline (42 errors in legacy files)** | `DOCUMENTATION VERIFIED` | Confirm Vercel build does not fail on `eslint .`, or schedule cleanup in a separate directive. |
| 8 | **Live Stripe Webhook & Supabase PITR status** | `NOT VERIFIED` | Confirm live webhook endpoint `/api/webhooks/stripe` and PITR backup status in Dashboards. |
