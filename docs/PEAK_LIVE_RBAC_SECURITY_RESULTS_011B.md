# PEAK LIVE RBAC & SECURITY RESULTS 011B

## 1. Live Staging Checks Executed (`eppddahwzrfeavsyxobz`)
- **Unauthenticated API Gate:** Verified via Playwright (`merchandising-studio-011.spec.ts`) against production-mode `next start` connected to staging:
  - All 13 Merchandising Studio & internal cron endpoints returned HTTP `401`.
  - All 10 `/admin/merchandising/*` routes redirected to `/admin/login`.
- **Direct Supabase Anon RLS Check:** `anon.from('cms_pages').select('id, status')` returned `0` rows.
- **Direct Supabase Anon Storage Check:** `anon.storage.from('brand-assets').upload(...)` failed with `new row violates row-level security policy`; `anon.storage.from('brand-assets').remove(...)` returned `0` deleted objects.

## 2. Blocked Live Multi-Role RBAC Scenarios
- Testing live authenticated `owner`, `store_manager`, `marketing_seo_manager`, `catalogue_manager`, and `customer` sessions against `0024` permissions (`cms:publish`, `media:manage`, `merchandising:manage`) is **Blocked** until migration `202612210024_merchandising_studio.sql` is applied to `eppddahwzrfeavsyxobz`.
- Unit-level RBAC enforcement across all 8 roles (`src/lib/admin/__tests__/merchandising-011.test.ts` and `permissions.test.ts`) passes `100%`.
