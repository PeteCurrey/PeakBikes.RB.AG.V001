# PEAK PRODUCTION MIGRATION RUNBOOK 011B

## 1. Prerequisites
- Confirm staging (`eppddahwzrfeavsyxobz`) has run `202612210024_merchandising_studio.sql` and passed live smoke tests.
- Take a full Supabase PITR / `pg_dump` backup of production before applying DDL.
- Configure `CRON_SECRET` in Vercel Production Environment Variables.
- Verify `brand-assets` and `product-media` Storage buckets exist in production Supabase.

## 2. Deployment Ordering (Zero-Downtime)
1. **Step 1 (Database):** Apply `supabase/migrations/202612210024_merchandising_studio.sql` to production. All additions are additive (`ADD COLUMN IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION`); existing `cms_pages` rows default to `published_version = 0, row_version = 1`.
2. **Step 2 (Application):** Deploy the Next.js build containing Merchandising Studio routes and `row_version` optimistic concurrency.
3. **Step 3 (Post-Migration Verification):**
   - Confirm `storefront_media_assets`, `storefront_collections`, `storefront_collection_products`, `storefront_merchandising_config`, and `cms_pages.row_version` exist.
   - Verify `permissions` includes `cms:publish`, `media:manage`, `merchandising:manage`.
   - Test `POST /api/internal/cms/publish-scheduled` with `CRON_SECRET` (`200 OK`) and without (`401`).
   - Smoke-test `/bikes` and `/admin/merchandising` with an MFA-enrolled `owner` account.

## 3. Rollback & Recovery Limitations
- Do **not** blindly `DROP TABLE` if admins have already created `storefront_collections` or uploaded `storefront_media_assets`, as that would destroy post-migration data.
- To roll back application behaviour without data loss: revert the Vercel deployment while keeping `0024` tables intact, or restore `cms_pages` content via `cms_page_revisions`.
