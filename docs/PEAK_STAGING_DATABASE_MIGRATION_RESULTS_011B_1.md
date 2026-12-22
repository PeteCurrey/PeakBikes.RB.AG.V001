# PEAK STAGING DATABASE MIGRATION RESULTS 011B-1

- **Migration File:** `supabase/migrations/20261221203000_merchandising_studio.sql`
- **Target Project:** `eppddahwzrfeavsyxobz` (`eppddahwzrfeavsyxobz.supabase.co`, `eu-west-1`)
- **Execution Method:** Supabase Dashboard SQL Editor (authorised in CD011B-1B; not CLI-registered in `supabase_migrations.schema_migrations`)
- **Outcome:** **Succeeded** (all objects verified live; `0023` and `0024_ai_unified_builder_pitcrew.sql` remain unapplied as required)

## CLI Migration-History Reconciliation Recommendation (Read-Only)
Because `0020`, `0021`, `0022`, and `20261221203000` were applied via Dashboard SQL Editor and `0001`–`0019` were recorded under UTC timestamps `20261221132127`–`20261221154828`, a future maintenance pass with Docker/`psql` should:
1. Dump `supabase_migrations.schema_migrations` to obtain exact remote `version` + `name` pairs.
2. Only after 1:1 verification, align local filenames or repair ledger entries via `supabase migration repair`.
