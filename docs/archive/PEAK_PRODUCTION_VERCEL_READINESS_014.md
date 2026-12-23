# PEAK PRODUCTION VERCEL READINESS (014)

**Directive:** 014  
**Target Project:** `peter-currey-s-projects/peak-bikes-rb-ag-v001`  
**Classification:** Read-Only Vercel Assessment

---

## 1. Vercel Project & Deployment State (`LIVE VERIFIED`)

Inspected via `vercel project ls`, `vercel inspect`, and `vercel env ls --project peak-bikes-rb-ag-v001`:

- **Project:** `peak-bikes-rb-ag-v001`
- **Node.js Runtime:** `24.x`
- **Region:** `iad1`
- **Latest Ready Production Deployment:** `dpl_3vKt7c5EZuqkdmtxvpxbsiPqcRSC` (`https://peak-bikes-rb-ag-v001-peter-currey-s-projects.vercel.app`)
- **Latest Deployment Attempt:** `gudztvn33` (`Error`, 1h prior to audit) — cause not inspected under read-only scope, but requires attention before redeploying.
- **Cron Configuration (`vercel.json`):** `/api/internal/cron/orchestrator` scheduled at `0 3 * * *` (`LOCALLY VERIFIED`).

---

## 2. Vercel Environment Variable Audit (`LIVE VERIFIED`)

| Variable | Configured Environments | Required Action |
|---|---|---|
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `Production` | Confirm live-mode (`pk_live_...`) |
| `STRIPE_SECRET_KEY` | `Production` | Confirm live-mode (`sk_live_...` / `rk_live_...`) |
| `STRIPE_WEBHOOK_SECRET` | `Production` | Confirm live webhook signing secret (`whsec_...`) |
| `NEXT_PUBLIC_SUPABASE_URL` | `Preview, Production` | Confirm target Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `Preview, Production` | Confirm target Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | `Production, Preview` | Confirm target Supabase service-role key |
| `NEXT_PUBLIC_SITE_URL` | `Preview, Production` | Confirm canonical production URL |
| `CRON_SECRET` | **MISSING** | **MUST ADD** to `Production` before deployment |

---

## 3. Release Readiness Gaps on Vercel

1. **Missing `CRON_SECRET`:** Scheduled CMS publication cron will fail closed without `CRON_SECRET` in Vercel `Production`.
2. **Uncommitted Local Code:** All CD009–CD011B-1 changes are currently uncommitted in the local working tree (`main` at `adf0385c4c19555ac66849f1eab41338d5f04103`). Vercel deploys from Git or CLI push; code must be cleanly committed first.
3. **Recent Failed Deployment (`gudztvn33`):** Inspect build logs of `gudztvn33` in Vercel Dashboard before triggering a new production deployment.
