# PEAK STAGING MIGRATION PRE-FLIGHT 011B-1

**Pre-Flight Outcome:** **STOPPED — MIGRATION HISTORY INCONSISTENT & DUPLICATE LOCAL TIMESTAMP DETECTED**  
*(Per Directive 011B-1 Phase Two: no migrations were applied.)*

---

## 1. Findings from `supabase migration list --linked` & `supabase db push --dry-run --linked`

1. **Remote vs Local Migration History Mismatch (`DbPushMissingLocalError`):**
   - Remote `eppddahwzrfeavsyxobz` `supabase_migrations.schema_migrations` contains **20** real-timestamp versions (`20261221132127` through `20261221154828`) from earlier deployments.
   - Local `supabase/migrations/` contains **25** sequential-timestamp files (`202612210001` through `202612210024`), none of which match the 20 remote timestamps.
   - Consequently, `supabase db push --dry-run --linked` aborted with `DbPushMissingLocalError: Remote migration versions not found in local migrations directory`. Blindly running `supabase db push` is unsafe.

2. **Duplicate Local `202612210024` Timestamp Collision:**
   - `202612210024_ai_unified_builder_pitcrew.sql`
   - `202612210024_merchandising_studio.sql`
   - Both share the `202612210024` version key.

3. **Live Schema State on `eppddahwzrfeavsyxobz`:**
   - `cms_pages` (`blocks_json`, `scheduled_publish_at` from `0008`/`0009`): **EXISTS**
   - `store_settings` (`0022`): **EXISTS**
   - `cms_pages.row_version`, `storefront_media_assets`, `storefront_collections`, and `cms:publish`/`media:manage`/`merchandising:manage` permissions (`0024_merch`): **MISSING** (not yet applied)

4. **Prerequisites for `202612210024_merchandising_studio.sql`:**
   - Depends on `0001` (`admin_users`, `roles`, `permissions`, `admin_has_permission`), `0003` (`products`), `0008` (`cms_pages`, `cms_page_revisions`), and `0010` (`process_scheduled_cms_publications`). All of these prerequisites are already present on `eppddahwzrfeavsyxobz`.
   - `202612210024_ai_unified_builder_pitcrew.sql` is **not** a prerequisite for Merchandising Studio.

## 2. Proposed Deployment Plan (Awaiting Owner Approval)
1. Rename `supabase/migrations/202612210024_merchandising_studio.sql` → `supabase/migrations/202612210025_merchandising_studio.sql` to eliminate the duplicate `202612210024` timestamp.
2. Apply **only** `202612210025_merchandising_studio.sql` to `eppddahwzrfeavsyxobz` (and record it in `supabase_migrations.schema_migrations` / reconcile migration history if using `supabase db push`, without re-running `0001`–`0022`).
   - Expected changes: `cms_pages` (+8 columns including `row_version`), `cms_page_revisions` (+2 columns), 4 new tables (`storefront_media_assets`, `storefront_collections`, `storefront_collection_products`, `storefront_merchandising_config`), 8 table RLS policies, 4 `storage.objects` policies, updated `process_scheduled_cms_publications()`, and 3 permission seeds + `role_permissions` grants.
