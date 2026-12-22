# PEAK STAGING ENVIRONMENT AUDIT 011B

## 1. Connected Environment Inspection
- **`.env.local` Target:** `NEXT_PUBLIC_SUPABASE_URL` targets `eppddahwzrfeavsyxobz.supabase.co` (`eu-west-1`), which `docs/PEAK_CD008A_STAGING_DEPLOYMENT_REPORT.md` confirms is the dedicated **Peak Bikes Staging** Supabase project.
- **Keys Present in `.env.local` (values redacted):**
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `NEXT_PUBLIC_SITE_URL`
  - `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`
  - `CRON_SECRET` (generated during CD011B)
- **Supabase CLI Status:** Installed (`v3.6.0`), authenticated to unrelated org `TravioGPS` (`afkhzfbylorlmmbbrmnt`). No `DATABASE_URL` or Management API PAT for `eppddahwzrfeavsyxobz` is stored locally.
- **Scheduled Infrastructure:** `vercel.json` configures daily cron at `0 3 * * *` targeting `/api/internal/cron/orchestrator`.
