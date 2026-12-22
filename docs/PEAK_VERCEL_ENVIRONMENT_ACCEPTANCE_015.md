# PEAK VERCEL ENVIRONMENT ACCEPTANCE (015)

**Directive:** 015  
**Project:** `peter-currey-s-projects/peak-bikes-rb-ag-v001`  
**Cron Schedule (`vercel.json`):** `0 3 * * *` -> `/api/internal/cron/orchestrator`

---

## 1. `CRON_SECRET` Configuration (`LIVE VERIFIED`)

- Generated a 32-byte cryptographically random secret (`openssl rand -hex 32`) piped directly into `vercel env add CRON_SECRET production --project peak-bikes-rb-ag-v001 --scope peter-currey-s-projects` without printing or logging its value.
- Confirmed via `vercel env ls --project peak-bikes-rb-ag-v001 --scope peter-currey-s-projects`:

| Variable | Environments | Type | Status |
|---|---|---|---|
| `CRON_SECRET` | `Production` | Secret (Hidden) | **Configured** |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `Production` | Config | **Configured** |
| `STRIPE_SECRET_KEY` | `Production` | Secret (Hidden) | **Configured** |
| `STRIPE_WEBHOOK_SECRET` | `Production` | Secret (Hidden) | **Configured** |
| `NEXT_PUBLIC_SUPABASE_URL` | `Preview, Production` | Config | **Configured** |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `Preview, Production` | Config | **Configured** |
| `SUPABASE_SERVICE_ROLE_KEY` | `Production, Preview` | Secret (Hidden) | **Configured** |
| `NEXT_PUBLIC_SITE_URL` | `Preview, Production` | Config | **Configured** |
| `RESEND_API_KEY` | — | — | **Optional / Unset** |

---

## 2. Cron Orchestrator Security & Idempotency (`LOCALLY VERIFIED` / `LIVE VERIFIED`)

- **Fail-Closed Auth:** Inspected `src/app/api/internal/cron/orchestrator/route.ts` — requires exact `Authorization: Bearer <CRON_SECRET>` match or authenticated admin session (`settings:manage`). Live unauthenticated `GET /api/internal/cron/orchestrator` on production returned HTTP `401` (`LIVE VERIFIED`).
- **Retry Idempotency:** `release_expired_order_reservations`, `process_scheduled_cms_publications()`, and `claim_pending_automations` (`SKIP LOCKED`) operate atomically in Postgres so concurrent/retried runs do not duplicate work.
