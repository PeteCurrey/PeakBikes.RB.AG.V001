# PEAK DIRECTIVE 020B-R3 — RLS & MEDIA RELATIONSHIP TEST RESULTS

**Project:** Peak Bikes  
**Table Tested:** `public.cms_page_media`  

---

## 1. Role-Based Access Control Tests (Executed via `SET LOCAL ROLE`)

| Database Role | Query / Action | Expected Behaviour | Actual PostgreSQL Result |
| :--- | :--- | :--- | :--- |
| `anon` | `SELECT id FROM public.cms_page_media` | Returns only rows for `cms_pages.status = 'published'` (1 row); never invokes `admin_has_permission()` | **PASS** (`canReadPublishedOnly: true`, `1` row returned) |
| `anon` | `INSERT INTO public.cms_page_media ...` | Denied by RLS / grants | **PASS** (`insertBlocked: true`) |
| `authenticated` (no CMS perm) | `SELECT id FROM public.cms_page_media` | Returns only published page media (1 row) | **PASS** (`readsPublishedOnly: true`) |
| `authenticated` (no CMS perm) | `INSERT INTO public.cms_page_media ...` | Denied by RLS | **PASS** (`insertBlocked: true`) |
| `authenticated` (`cms:read`) | `SELECT id FROM public.cms_page_media` | Returns all rows including draft pages (2 rows) | **PASS** (`readsAllIncludingDraft: true`) |
| `authenticated` (`cms:read`) | `INSERT INTO public.cms_page_media ...` | Denied by `cms:write` policy | **PASS** (`insertBlocked: true`) |
| `authenticated` (`cms:write`) | `INSERT INTO public.cms_page_media ...` | Succeeds (3 rows visible) | **PASS** (`insertSucceeded: true`) |
| `service_role` / table owner | `DELETE FROM storefront_media_assets` & `DELETE FROM cms_pages` | Media delete sets `media_asset_id = NULL`; page delete cascades to `cms_page_media` | **PASS** (`mediaDeleteNulledAssetId: true`, `pageDeleteCascaded: true`) |
