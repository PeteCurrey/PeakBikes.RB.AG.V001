# PEAK PRODUCTION DEPLOYMENT PLAN (014)

**Directive:** 014  
**Execution Status:** **PROPOSED ONLY — REQUIRES CREATIVE DIRECTIVE 015 OWNER APPROVAL**

---

## 1. Pre-Release Prerequisites (Owner Actions Required)

1. Confirm Supabase topology: decide whether `eppddahwzrfeavsyxobz` is the live production database or provision a dedicated production Supabase project.
2. Move `202612210023_ai_assistant_governance.sql` and `202612210024_ai_unified_builder_pitcrew.sql` out of `supabase/migrations/` into `supabase/migrations_deferred/`.
3. Commit and push all verified CD009–CD011B-1 changes on `main` (currently uncommitted at `adf0385c4c19555ac66849f1eab41338d5f04103`).
4. Add `CRON_SECRET` (cryptographically random secret) to Vercel `Production` environment variables for `peak-bikes-rb-ag-v001`.
5. Verify Stripe Live Mode webhook endpoint (`/api/webhooks/stripe`) and confirm `.env.local` uses test-mode Stripe keys for local development.
6. Inspect the recent failed Vercel deployment `gudztvn33` to confirm no platform/build issue exists.

---

## 2. Controlled Release Sequence (Upon Approval)

1. **Backup:** Capture Supabase pre-release backup + tag Git commit.
2. **Database (if new production project):** Apply `0001`–`0022` and `20261221203000_merchandising_studio.sql`; verify `row_version`, RLS, storage buckets, and `process_scheduled_cms_publications()`. *(If `eppddahwzrfeavsyxobz` is production, `20261221203000` is already applied; optionally run owner-approved ledger reconciliation).*
3. **Vercel Environment Check:** Confirm all 8 required environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `CRON_SECRET`) are present in `Production`.
4. **Application Deployment:** Deploy the tagged `main` commit to Vercel Production (`peak-bikes-rb-ag-v001`).
5. **Post-Deploy Smoke Verification (Read-Only / Non-Destructive):**
   - Verify `/`, `/bikes`, `/bikes/mountain`, `/bikes/road`, `/bikes/gravel`, `/bikes/electric`, `/bikes/kids`, `/bikes/all`.
   - Verify unauthenticated `/admin/merchandising` redirects to `/admin/login` and `/api/admin/merchandising/pages` returns `401`.
   - Verify `/api/internal/cron/orchestrator` rejects unauthenticated requests (`401`) and accepts valid `CRON_SECRET`.
