# PEAK STAGING DATABASE MIGRATION 011B

## 1. Pre-Migration Inspection on `eppddahwzrfeavsyxobz`
Live queries via `@supabase/supabase-js` confirmed:
- `cms_pages`: present (`0` rows).
- `storefront_media_assets`: **not present** (`Could not find the table 'public.storefront_media_assets' in the schema cache`).
- `storefront_collections`: **not present** (`Could not find the table 'public.storefront_collections' in the schema cache`).
- `permissions` (`cms:publish`, `media:manage`, `merchandising:manage`): **not yet seeded** (`[]`).

## 2. Migration Execution Status: **BLOCKED (Missing Staging DDL Credentials)**
- `supabase migration list` / `supabase db push` cannot target `eppddahwzrfeavsyxobz` because the local Supabase CLI session is authenticated to `afkhzfbylorlmmbbrmnt` (`TravioGPS`) and no staging Postgres connection string or Management PAT is available.
- **Required Owner Action:** Authenticate Supabase CLI to the Peak Bikes staging organization (`supabase login` + `supabase link --project-ref eppddahwzrfeavsyxobz` + `supabase db push`) or execute `supabase/migrations/202612210024_merchandising_studio.sql` in the `eppddahwzrfeavsyxobz` SQL Editor.
