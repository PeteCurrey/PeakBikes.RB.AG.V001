# PEAK DIRECTIVE 020B-R2 — MIGRATION REVIEW & APPROVAL ASSESSMENT

**Project:** Peak Bikes  
**Directive:** 020B-R2  
**Migration:** [`supabase/migrations/202612220020b_media_merchandising_relationships.sql`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/supabase/migrations/202612220020b_media_merchandising_relationships.sql)  
**Status:** Review Complete — **NOT APPLIED TO PRODUCTION**

---

## 1. Issues Identified in 020B-R1 & Resolutions

| # | 020B-R1 Issue | Resolution in 020B-R2 |
| :---: | :--- | :--- |
| 1 | `sync_storefront_collection_product_ref()` did not use `OLD` vs `NEW` on `UPDATE`, risking false conflicts when updating `product_id` or `product_slug` alone; also lacked `SET search_path = ''`. | Rewrote `public.sync_storefront_collection_product_ref()` with explicit `TG_OP`, `OLD`/`NEW` change detection, `SET search_path = ''`, schema-qualified `public.products`, and explicit exceptions for missing/conflicting/empty identifiers. Added `trg_sync_collection_slug_on_product_rename` on `public.products` to propagate slug renames. |
| 2 | `cms_page_media` public policy called `public.admin_has_permission('cms:read')` inside a policy accessible to `anon`, even though `202612210014` revoked `EXECUTE` on `admin_has_permission` from `anon`. | Split into separate policies: `"Public read published cms_page_media"` (`to anon, authenticated`, checks `p.status = 'published'` only) and `"Admin read all cms_page_media"` (`to authenticated`, calls `admin_has_permission('cms:read')`). |
| 3 | Duplicate `(collection_id, product_id)` check was missing before `CREATE UNIQUE INDEX`, and `ON CONFLICT` targets were assumed rather than verified. | Added Section 0 precondition checks verifying unique indexes on `navigation_menus(location)` and `storefront_collection_products(collection_id, product_slug)`, plus a pre-index duplicate guard that raises an exception (never silently deletes) and diagnostic SQL in `PEAK_DIRECTIVE_020B_R2_SCHEMA_VALIDATION.sql`. |
| 4 | Rollback plan in 020B-R1 included `DELETE` statements for seeded rows and did not separate pre-adoption vs post-adoption rollback. | Rewrote `PEAK_DIRECTIVE_020B_R2_ROLLBACK_PLAN.md` into Stage A (before deployment), Stage B (after deployment, pre-adoption with zero-row pre-checks and no record deletions), and Stage C (post-adoption forward-fix only). |

---

## 2. RLS & Media Integrity Verification

- `cms_page_media` has `ENABLE ROW LEVEL SECURITY`.
- `anon` can only `SELECT` rows linked to `cms_pages.status = 'published'` and never invokes `admin_has_permission()`.
- `authenticated` admins require `cms:read` to view unpublished `cms_page_media` and `cms:write` to mutate.
- Deleting a `cms_pages` row cascades (`ON DELETE CASCADE`) to `cms_page_media`; deleting a `storefront_media_assets` row sets `media_asset_id = NULL` (`ON DELETE SET NULL`) across `product_media`, `brands`, `categories`, `cms_pages`, and `cms_page_media`.

---

## 3. Remaining Limitations & Pre-Deployment Checks

1. **No Local Postgres Engine:** Local `psql`/`docker` was unavailable on this workstation; SQL syntax and trigger logic were verified via deterministic state-machine & SQL-structure regression tests (`directive-020b-r2.test.ts`), not executed against a live Postgres binary.
2. **Pre-Deployment Requirement:** Run Section A of [`PEAK_DIRECTIVE_020B_R2_SCHEMA_VALIDATION.sql`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/docs/PEAK_DIRECTIVE_020B_R2_SCHEMA_VALIDATION.sql) against a staging/branch database (or read-only on target) before applying, and run Section B after applying.
3. **Phase 3 API Work Pending:** Upload/delete API fixes in `/api/admin/media/upload` and `/api/admin/merchandising/media` remain scheduled for Phase 3.

**Safety Assessment:** Safe to apply once owner approves and staging/pre-check validation passes.
