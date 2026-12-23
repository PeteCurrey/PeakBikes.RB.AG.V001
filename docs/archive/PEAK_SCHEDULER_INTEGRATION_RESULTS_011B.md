# PEAK SCHEDULER INTEGRATION RESULTS 011B

## 1. Live Staging Scheduler Probe (`eppddahwzrfeavsyxobz`)
`CRON_SECRET` was generated and stored in `.env.local` (value redacted). Executed live HTTP requests against `npx next start` connected to staging:

| Request | `Authorization` Header | HTTP Status | Response |
| :--- | :--- | :---: | :--- |
| `POST /api/internal/cms/publish-scheduled` | None | `401` | Rejected |
| `POST /api/internal/cms/publish-scheduled` | `Bearer invalid-secret-token` | `401` | Rejected |
| `POST /api/internal/cms/publish-scheduled` | `Bearer <CRON_SECRET>` | `200` | `{ ok: true, publishedCount: 0 }` |

## 2. Production Scheduler Notes
- `vercel.json` defines `"path": "/api/internal/cron/orchestrator", "schedule": "0 3 * * *"` (UTC).
- **Required for Production:** Set `CRON_SECRET` in Vercel Project Environment Variables before enabling automated scheduled publishing. Note that `process_scheduled_cms_publications()` will continue publishing `cms_pages` immediately and will also publish `storefront_collections` once migration `0024` is applied.
