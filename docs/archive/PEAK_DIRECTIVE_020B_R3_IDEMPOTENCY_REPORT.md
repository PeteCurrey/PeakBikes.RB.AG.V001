# PEAK DIRECTIVE 020B-R3 — MIGRATION IDEMPOTENCY REPORT

**Project:** Peak Bikes  
**Migration:** [`supabase/migrations/202612220020b_media_merchandising_relationships.sql`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/supabase/migrations/202612220020b_media_merchandising_relationships.sql)  

---

## Twice-Execution Verification

Executed `202612220020b_media_merchandising_relationships.sql` **twice** consecutively in the same disposable PostgreSQL database:

- **Execution 1:** Succeeded (`ok: true`).
- **Execution 2:** Succeeded (`ok: true`, zero errors).
- **Post-Execution-2 Object & Row Counts:**
  - `alkota` rows in `public.brands`: **1** (no duplicate)
  - `home` & `bikes` rows in `public.cms_pages`: **2** (no duplicate)
  - `header` & `footer` rows in `public.navigation_menus`: **2** (no duplicate)
  - Indexes on `public.storefront_collection_products`: **4** (no duplicate indexes)
  - RLS policies on `public.cms_page_media`: **3** (`Public read published cms_page_media`, `Admin read all cms_page_media`, `Admin manage cms_page_media`)
