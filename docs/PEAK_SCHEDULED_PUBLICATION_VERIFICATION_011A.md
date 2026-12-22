# PEAK SCHEDULED PUBLICATION VERIFICATION 011A

## 1. Server-Side Scheduler Architecture
- **Database Function:** `public.process_scheduled_cms_publications()` transitions all `cms_pages` and `storefront_collections` where `status = 'scheduled'` and `scheduled_publish_at <= now()` (UTC `timestamptz`) to `published`, incrementing `published_version` and `row_version`.
- **Execution Endpoints:**
  - `POST /api/internal/cms/publish-scheduled` (authenticated via `Bearer ${CRON_SECRET}` or admin `cms:write`).
  - `GET/POST /api/internal/cron/orchestrator` (authenticated via `Bearer ${CRON_SECRET}` or admin `settings:manage`), scheduled in `vercel.json` (`0 3 * * *`).
- **Idempotency & Retries:** Running the SQL function multiple times is safely idempotent because rows transition from `scheduled` to `published` once; executions are logged to `cms_scheduled_jobs` with `retried_from_id` support.
- **Missing Production Infrastructure Note:** `CRON_SECRET` is listed in `.env.example` but not yet set in `.env.local`; must be configured in Vercel Project Environment Variables before relying on automated cron execution.
