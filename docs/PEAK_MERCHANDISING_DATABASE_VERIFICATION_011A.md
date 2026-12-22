# PEAK MERCHANDISING DATABASE VERIFICATION 011A

## 1. Migration Reviewed
File: [supabase/migrations/202612210024_merchandising_studio.sql](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/supabase/migrations/202612210024_merchandising_studio.sql)

## 2. Audit Findings & Hardening Applied
1. **`public.permissions` Schema Compatibility:** Initial draft omitted the `NOT NULL` `module` column and `role_permissions` grants. Fixed to insert `(key, module, description)` and seed `role_permissions` for `owner`, `store_manager`, `marketing_seo_manager`, and `catalogue_manager`.
2. **Optimistic Concurrency (`row_version`):** Added `row_version int not null default 1` to `public.cms_pages`, incremented atomically on admin saves and `process_scheduled_cms_publications()`.
3. **Storage RLS:** Added explicit `storage.objects` policies for `brand-assets` and `product-media` gating `INSERT`/`UPDATE`/`DELETE` on `public.admin_has_permission('media:manage')`.
4. **SECURITY DEFINER Hardening:** `process_scheduled_cms_publications()` specifies `security definer`, `set search_path = public`, and `revoke all ... from public, anon, authenticated; grant execute ... to service_role;`.
5. **Idempotency:** Added `drop policy if exists`, `if not exists`, and `on conflict do nothing/update` guards.

## 3. Staging Environment Availability
- **Status:** No dedicated staging Supabase project credentials exist in `.env.local` or `.env.example`.
- **Action Taken:** Preserved production safety (zero production DDL/DML executed); verified migration SQL structure, constraints, and policies via automated unit test `CD011A` in `src/lib/admin/__tests__/merchandising-011.test.ts`.
