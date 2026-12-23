# PEAK DIRECTIVE 020B-R4 — POSTGRESQL 17 VALIDATION REPORT

**Project:** Peak Bikes  
**Migration:** [`supabase/migrations/202612220020b_media_merchandising_relationships.sql`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/supabase/migrations/202612220020b_media_merchandising_relationships.sql)  
**Production Status:** **NOT APPLIED** (Executed strictly against isolated PostgreSQL 17.12)

---

## 1. Isolated PostgreSQL 17 Environment

- **`SELECT version()`:**  
  `PostgreSQL 17.12 on aarch64-apple-darwin24.6.0, compiled by Apple clang version 17.0.0 (clang-1700.0.13.5), 64-bit`
- **Target Production Version Match:** Production `eppddahwzrfeavsyxobz` reports `17.12.0.010` (exact major + minor match: **PostgreSQL 17.12**).
- **Extensions & Roles Reproduced:** `pgcrypto`, `anon`, `authenticated`, `service_role` (`BYPASSRLS`), `auth.uid()`, `admin_has_permission(text)` (revoked from `public, anon`), and prerequisite tables (`brands`, `categories`, `products`, `product_media`, `collections`, `collection_products`, `admin_users`, `cms_pages`, `navigation_menus`, `storefront_media_assets`, `storefront_collections`, `storefront_collection_products`).
- **Migration SHA-256:** `d1156c4581e865e9611c981de4d5a9260faf348396c603a25e14812582d2ca71`

---

## 2. Execution & Idempotency Results

- **Execution 1:** `ok: true` — 0 errors.
- **Execution 2 (Idempotency):** `ok: true` — 0 errors.
- **Post-Execution-2 Counts:**
  - `alkota` in `public.brands`: `1`
  - `home` & `bikes` in `public.cms_pages`: `2`
  - `navigation_menus`: `2`
  - `storefront_collection_products` indexes: `4`
  - `cms_page_media` RLS policies: `3`
