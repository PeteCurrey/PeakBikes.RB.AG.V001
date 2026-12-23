# PEAK PRODUCTION SCHEMA COMPARISON (014)

**Directive:** 014  
**Target Project:** `eppddahwzrfeavsyxobz` (`eu-west-1`)

---

## 1. Migration & Schema Alignment Matrix

| Layer | State | Evidence |
|---|---|---|
| Local Migration Files | `0001`–`0022`, `202612210023`, `202612210024_ai_unified_builder_pitcrew.sql`, `20261221203000_merchandising_studio.sql` | `LOCALLY VERIFIED` |
| Remote `schema_migrations` Ledger (`eppddahwzrfeavsyxobz`) | 20 UTC timestamp entries (`20261221132127` through `20261221154828`) corresponding to `0001`–`0019` | `DOCUMENTATION VERIFIED` (`PEAK_REMOTE_LOCAL_MIGRATION_MAPPING_011B_1A.md`) |
| Dashboard SQL Editor Applied (Unregistered in Ledger) | `0020`, `0021`, `0022`, and `20261221203000_merchandising_studio.sql` | `DOCUMENTATION VERIFIED` (`PEAK_STAGING_DATABASE_MIGRATION_RESULTS_011B_1.md`) |
| Unapplied Local Migrations | `202612210023_ai_assistant_governance.sql`, `202612210024_ai_unified_builder_pitcrew.sql` | `DOCUMENTATION VERIFIED` |
| Separate Production Supabase Schema | **Does not exist** — `eppddahwzrfeavsyxobz` is the sole Supabase project in org `rfycqbmmxqfxmemaqsan` | `LIVE VERIFIED` (`supabase projects list`) |

---

## 2. Verified Merchandising Studio Objects on `eppddahwzrfeavsyxobz` (`DOCUMENTATION VERIFIED`)

From `PEAK_LIVE_SCHEMA_VERIFICATION_011B_1.md`:
- `storefront_media_assets` (RLS enabled)
- `storefront_collections` (RLS enabled)
- `storefront_collection_products` (RLS enabled)
- `storefront_merchandising_config` (RLS enabled)
- `cms_pages.row_version` (NOT NULL, default `1`, atomic increment verified)
- `cms_page_revisions` (foreign keys and indexes verified)
- `process_scheduled_cms_publications()` (`SECURITY DEFINER`, explicit `search_path`, restricted execute grants)
- Permission seeds: `cms:publish`, `media:manage`, `merchandising:manage`

---

## 3. Divergence Risk Summary

1. **CLI vs. Actual Schema Drift:** `supabase migration list --linked` will continue to show `0020`–`0022` and `20261221203000` as pending/unregistered until the `schema_migrations` ledger is formally reconciled.
2. **Unauthorised Pending Files:** Running `supabase db push` with `0023` and `0024_ai_unified_builder_pitcrew.sql` still inside `supabase/migrations/` would push unverified AI Builder tables.
