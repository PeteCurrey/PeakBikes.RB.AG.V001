# PEAK AI STAGING DEPLOYMENT — CD-011

## 1. Staging Environment Inspection
- **Target Project Ref:** `eppddahwzrfeavsyxobz` (`https://eppddahwzrfeavsyxobz.supabase.co`)
- **Environment:** Confirmed **STAGING** (production untouched).
- **Previously Applied (Verified Live):** `store_settings`, `ai_assistant_events`, `ai_security_events`, `ai_research_cache`, `ai_prompt_versions`, `products` (exists, `count = 0` — storefront currently falls back to `src/data/products.js` via `StorefrontCatalogueContext`).
- **Pending Migration (`202612210024_ai_unified_builder_pitcrew.sql`):**
  - `ai_bike_builds`, `ai_compatibility_rules`, `ai_compatibility_events` returned `Could not find the table ... in the schema cache`.
  - **Blocker:** As documented in `PEAK_STAGING_DEPLOYMENT_001B.md`, local environment lacks `SUPABASE_DB_URL` / `psql` and Supabase CLI auth for `eppddahwzrfeavsyxobz` to execute DDL.
  - **Required Staging Action:** Run `supabase/migrations/202612210024_ai_unified_builder_pitcrew.sql` in the Supabase Dashboard SQL Editor for `eppddahwzrfeavsyxobz` and run `npm run seed:supabase` to populate staging `products`.
