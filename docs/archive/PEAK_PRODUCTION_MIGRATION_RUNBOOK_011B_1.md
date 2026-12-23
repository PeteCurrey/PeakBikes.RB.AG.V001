# PEAK PRODUCTION MIGRATION RUNBOOK 011B-1

## 1. Prerequisites & Owner Approval Checkpoints
- **Checkpoint 1:** Staging (`eppddahwzrfeavsyxobz`) acceptance complete (CD011B-1 **ACCEPTED**).
- **Checkpoint 2:** Take full Supabase PITR / `pg_dump` backup of Production before DDL.
- **Checkpoint 3:** Configure `CRON_SECRET` in Vercel Production Environment Variables.
- **Checkpoint 4:** Confirm `brand-assets` and `product-media` Storage buckets exist in Production.

## 2. Exact Migration & Deployment Order
1. **Database:** Apply **only** `supabase/migrations/20261221203000_merchandising_studio.sql` to Production (via approved Dashboard SQL Editor or reconciled CLI).
2. **Application:** Deploy Next.js production build to Vercel.
3. **Post-Deployment Smoke Tests:**
   - Verify `storefront_media_assets`, `storefront_collections`, `cms_pages.row_version`, and `permissions` (`cms:publish`, `media:manage`, `merchandising:manage`).
   - Verify `POST /api/internal/cms/publish-scheduled` (`401` without secret, `200` with `CRON_SECRET`).
   - Verify `/bikes`, `/bikes/mountain`–`/bikes/kids`, and `/admin/merchandising` with an MFA-enrolled `owner` session.

## 3. Rollback Limitations
- Do **not** `DROP TABLE` if post-migration collections or media assets have been created; revert the Vercel deployment or restore `cms_pages` from `cms_page_revisions` instead.
