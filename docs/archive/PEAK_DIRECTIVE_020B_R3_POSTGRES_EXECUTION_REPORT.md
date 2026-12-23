# PEAK DIRECTIVE 020B-R3 — POSTGRESQL EXECUTION REPORT

**Project:** Peak Bikes  
**Migration:** [`supabase/migrations/202612220020b_media_merchandising_relationships.sql`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/supabase/migrations/202612220020b_media_merchandising_relationships.sql)  
**Production Status:** **NOT APPLIED** (Executed strictly against disposable isolated PostgreSQL)

---

## 1. Isolated PostgreSQL Environment

- **Engine:** `PostgreSQL 19.0 (PGlite 0.6.4) on wasm32-unknown-emscripten`
- **Production Target Reference (Untouched):** `eppddahwzrfeavsyxobz` (`PostgreSQL 17.12.0.010`, no database branches enabled)
- **Prerequisite Schema Reproduced:** `brands`, `categories`, `products`, `product_media`, `collections`, `collection_products`, `admin_users`, `admin_has_permission(text)` (revoked from `public, anon`), `cms_pages`, `navigation_menus`, `storefront_media_assets`, `storefront_collections`, `storefront_collection_products`, plus `anon`, `authenticated`, `service_role` roles.
- **Migration SHA-256:** `ed01946917269a563455cac89374c49fa1d2d015014386b501731cd5568b3f75`

---

## 2. Migration Execution & Failure Dataset Results

| Scenario | Result | Observed PostgreSQL Outcome |
| :--- | :---: | :--- |
| **Clean Pre-Migration Execution** | **PASS** | Executed with 0 errors and 0 warnings; created `cms_page_media`, media FKs, indexes, `sync_storefront_collection_product_ref()`, `sync_collection_slug_on_product_rename()`, and draft seeds (`alkota`, `home`, `bikes`, `header`, `footer`). |
| **Duplicate `(collection_id, product_id)` Dataset** | **PASS** | Migration aborted with `Duplicate (collection_id, product_id) memberships detected (1 group(s)). Run diagnostic query in PEAK_DIRECTIVE_020B_R2_SCHEMA_VALIDATION.sql to resolve manually before creating unique index.` Both existing rows preserved (`rowsPreserved: true`). |
| **Unmatched `product_slug` Dataset** | **PASS** | Migration succeeded; `non-existent-slug` retained `product_id = NULL` without fabricating mappings. |
| **Pre-Existing Custom Nav / ALKOTA / CMS** | **PASS** | `ON CONFLICT DO NOTHING` preserved custom `header` menu, `ALKOTA Custom` brand, and `Custom Home` CMS page untouched. |
| **Stage B Rollback (Pre-Adoption)** | **PASS** | Dropped new columns/tables/triggers cleanly; existing `navigation_menus` (2 rows) and pre-existing tables remained intact. |
| **Stage C Rollback (Post-Adoption)** | **DOCUMENTED** | Once application writes populate `cms_page_media` or `*_asset_id` FKs, forward-fix migrations (`CREATE OR REPLACE FUNCTION`, `CREATE POLICY`) are required to avoid data loss. |
