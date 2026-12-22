# PEAK CREATIVE DIRECTIVE 011B
## Peak Bikes — Staging Environment Provisioning & Live Integration Verification

**Status:** Partially Executed / Blocked on Staging DDL Credentials  
**Staging Project Verified:** `eppddahwzrfeavsyxobz` (`eppddahwzrfeavsyxobz.supabase.co`, `eu-west-1`)

---

### 1. Summary

1. **Environment Audit & Isolation Confirmed:** `.env.local` targets the dedicated staging Supabase project `eppddahwzrfeavsyxobz` (confirmed via `docs/PEAK_CD008A_STAGING_DEPLOYMENT_REPORT.md`), separate from production.
2. **`CRON_SECRET` Provisioned:** Generated a 32-byte cryptographically random `CRON_SECRET` in `.env.local` (never printed or committed).
3. **Live Staging Storage & Scheduler Verified:**
   - Verified `product-media`, `brand-assets`, `documents`, and `customer-documents` buckets on `eppddahwzrfeavsyxobz`.
   - Confirmed `anon` upload to `brand-assets` is blocked (`new row violates row-level security policy`), `service_role` upload + public `200` read succeed, `anon` delete is a no-op (`0`), and `anon` read on `cms_pages` returns `0` rows.
   - Confirmed `/api/internal/cms/publish-scheduled` rejects missing/invalid `CRON_SECRET` with HTTP `401` and succeeds (`200`, `publishedCount: 0`) with the configured `CRON_SECRET`.
4. **Blocker Documented:** Migration `202612210024_merchandising_studio.sql` could **not** be applied to `eppddahwzrfeavsyxobz` because `supabase` CLI is authenticated to an unrelated organization (`TravioGPS` / `afkhzfbylorlmmbbrmnt`) and neither the staging Postgres password nor a Management API token for `eppddahwzrfeavsyxobz` is present locally. Live DDL-dependent checks are therefore explicitly marked **Blocked** until the project owner applies `0024` on staging.
