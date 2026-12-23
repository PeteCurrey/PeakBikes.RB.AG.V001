# PEAK DIRECTIVE 020B-R4 — PRODUCT RENAME EXECUTION-ROLE & TRIGGER PERMISSIONS

**Project:** Peak Bikes  
**Application Route:** [`src/app/api/admin/products/[id]/route.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/app/api/admin/products/%5Bid%5D/route.ts)  

---

## 1. Application Execution Path

- **API Route:** `PATCH /api/admin/products/[id]`
- **Auth Guard:** `requireAdminSession('products:write')` (verifies admin user + `aal2` MFA where required)
- **Supabase Client:** `createSupabaseServiceClient()` (`SUPABASE_SERVICE_ROLE_KEY`)
- **Effective Database Role:** `service_role` (`BYPASSRLS`)
- **Trigger Function:** `public.sync_collection_slug_on_product_rename()` (`AFTER UPDATE OF slug ON public.products`, `SECURITY INVOKER`, `SET search_path = ''`)
- **Target Table RLS:** `public.storefront_collection_products` has RLS enabled with `"Admin manage storefront_collection_products"` (`public.admin_has_permission('merchandising:manage')`).

---

## 2. PostgreSQL 17.12 Permission & Transaction Tests

| Test Case | Role | Observed PostgreSQL 17.12 Result |
| :--- | :--- | :--- |
| Rename `products.slug` to `summit-drive-e-mtb-v2` | `service_role` | **PASS** — `storefront_collection_products.product_slug` updated to `summit-drive-e-mtb-v2`; 1 row, 0 duplicates (`propagated: true`, `noDuplicates: true`). |
| Rename `products.slug` to existing slug (`enduro-carbon-pro-29`) | `service_role` | **PASS** — Unique constraint error rolled back entire transaction; `products.slug` remained `summit-drive-e-mtb-v2`. |
| Attempt direct mutation on `storefront_collection_products` with `products:write` only (no `merchandising:manage`) | `authenticated` | **PASS** — Blocked by RLS (`collectionMutationBlocked: true`). Because the trigger is `SECURITY INVOKER`, unauthorised callers cannot escalate privileges through it. |
