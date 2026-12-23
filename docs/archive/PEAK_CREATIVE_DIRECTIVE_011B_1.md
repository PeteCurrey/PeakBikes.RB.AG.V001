# PEAK CREATIVE DIRECTIVE 011B-1
## Staging Database Migration & Live RBAC Acceptance

**Status:** **ACCEPTED (Staging `eppddahwzrfeavsyxobz`)**  
**Execution Method:** Supabase Dashboard SQL Editor (`20261221203000_merchandising_studio.sql`, per CD011B-1B authorisation)  
**Production Status:** **Untouched** (zero production migrations, data, or scheduler changes)

---

### 1. Executive Summary
All live staging checks against `eppddahwzrfeavsyxobz.supabase.co` (`eu-west-1`) passed after the project owner executed `supabase/migrations/20261221203000_merchandising_studio.sql` in the staging SQL Editor:
- **Live Schema:** All 4 new tables (`storefront_media_assets`, `storefront_collections`, `storefront_collection_products`, `storefront_merchandising_config`), `cms_pages` (`row_version`, `published_version`, etc.), `cms_page_revisions` (`status`, `change_summary`), 3 permissions (`cms:publish`, `media:manage`, `merchandising:manage`), 11 `role_permissions` mappings, and `process_scheduled_cms_publications()` verified live.
- **Live RBAC & RLS:** Verified with real synthetic Supabase Auth users (`marketing_seo_manager`, `catalogue_manager`, `owner` at `aal1` without MFA, `customer`, and `anon`).
- **Live Optimistic Concurrency:** Verified `row_version` `1 -> 2 -> 409 VERSION_CONFLICT` on stale save `expectedRowVersion=1 -> 201` on fresh save `expectedRowVersion=2 -> row_version=3`.
- **Live Storage Security:** Verified `product-media`, `brand-assets`, `documents`, and `customer-documents` (`400` on private URL).
- **Live Publishing & Scheduler:** Verified draft isolation, publish (`published_version = 1`), revision restore (`Restored from revision #1`), due vs future scheduled publication (`publishedCount: 1`, then idempotent `publishedCount: 0`).
