# PEAK MIGRATION 0024 CONFLICT ANALYSIS 011B-1A

## 1. Side-by-Side Comparison
| Attribute | `202612210024_ai_unified_builder_pitcrew.sql` | `202612210024_merchandising_studio.sql` |
| :--- | :--- | :--- |
| **Applied Remotely?** | No (`ai_bike_builds` missing) | No (`storefront_collections` missing) |
| **Objects Created/Altered** | `ai_bike_builds`, `ai_compatibility_rules`, `ai_compatibility_events` + RLS | `cms_pages` (+8 cols), `cms_page_revisions` (+2 cols), `storefront_media_assets`, `storefront_collections`, `storefront_collection_products`, `storefront_merchandising_config`, `storage.objects` policies, `process_scheduled_cms_publications()`, `permissions` + `role_permissions` |
| **Referenced by Other Migrations?** | No | No |
| **Shared Table/Policy Overlap?** | None (zero overlapping tables, columns, functions, or policies) | None |
| **Prerequisites** | `0001` (`admin_has_permission`), `auth.users` | `0001`, `0003` (`products`), `0008` (`cms_pages`, `cms_page_revisions`), `0010` (`process_scheduled_cms_publications`) |

## 2. Codebase References to `202612210024_merchandising_studio.sql`
- `src/components/admin/merchandising/MerchandisingStudioClient.tsx:440` (UI notice string)
- `src/lib/admin/__tests__/merchandising-011.test.ts:98` (unit test reading the SQL file path)
- Documentation files (`PEAK_*_011*.md`)

Both files can be separated cleanly by assigning a unique UTC or sequential version (e.g. `20261221203000_merchandising_studio.sql` or `202612210025_merchandising_studio.sql`) and updating the two code references above.

## 3. SQL Safety Verification of `merchandising_studio.sql`
- **Prerequisite Objects Present on `eppddahwzrfeavsyxobz`:** `admin_users`, `roles`, `permissions`, `role_permissions`, `admin_has_permission()`, `products`, `cms_pages`, `cms_page_revisions`, `process_scheduled_cms_publications()` all exist on staging.
- **Data Preservation:** All `ALTER TABLE` statements use `ADD COLUMN IF NOT EXISTS` with safe defaults (`row_version int not null default 1`, `published_version int not null default 0`). Existing `cms_pages` rows are untouched.
- **Policy Safety:** Uses `drop policy if exists ...; create policy ...;` only on newly created tables and `brand-assets`/`product-media` `storage.objects` policies; does not alter `customer-documents` or existing `cms_pages` policies.
- **Function & Grants:** `process_scheduled_cms_publications()` is `SECURITY DEFINER`, `set search_path = public`, with `REVOKE ALL` from `public, anon, authenticated` and `GRANT EXECUTE` to `service_role`.
