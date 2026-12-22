# PEAK SCHEDULED PUBLICATION ACCEPTANCE 011B-1

**Verification Method:** Live due vs future `scheduled` pages on `eppddahwzrfeavsyxobz` invoked via `POST /api/internal/cms/publish-scheduled` with `CRON_SECRET`.

1. **Due Page (`scheduled_publish_at = now - 60s`) & Future Page (`now + 24h`):** Both saved as `status: 'scheduled'`.
2. **Scheduler Run 1 (`Bearer CRON_SECRET`):** Returned `200` `{ ok: true, publishedCount: 1 }`.
   - Due page transitioned to `{ status: 'published', published_version: 1, row_version: 2 }`.
   - Future page remained `{ status: 'scheduled', published_version: 0 }`.
3. **Scheduler Run 2 (Idempotency):** Returned `200` `{ ok: true, publishedCount: 0 }`.
4. **Limitation Noted:** In local testing, the endpoint was invoked manually via HTTP; in production, Vercel Cron (`vercel.json`: `0 3 * * *` → `/api/internal/cron/orchestrator`) executes this automatically once `CRON_SECRET` is set in Vercel.
