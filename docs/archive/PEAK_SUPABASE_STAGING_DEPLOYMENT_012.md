# PEAK SUPABASE STAGING DEPLOYMENT — CD-012

## 1. Migration `202612210024_ai_unified_builder_pitcrew.sql`
- **Status:** **PENDING MANUAL SQL EDITOR EXECUTION** (local shell lacks `SUPABASE_DB_URL` / `psql` and Supabase CLI auth for `eppddahwzrfeavsyxobz`).
- **Required Tables:** `ai_bike_builds`, `ai_compatibility_rules`, `ai_compatibility_events`.

## 2. Exact Staging Deployment Procedure
1. Open Supabase Dashboard → Project `eppddahwzrfeavsyxobz` → **SQL Editor**.
2. Paste the full contents of `supabase/migrations/202612210024_ai_unified_builder_pitcrew.sql` and click **Run**.
3. **Post-Deployment Verification SQL:**
   ```sql
   select tablename, rowsecurity from pg_tables
   where schemaname = 'public'
     and tablename in ('ai_bike_builds', 'ai_compatibility_rules', 'ai_compatibility_events');
   select count(*) from public.ai_compatibility_rules;
   ```
4. **Rollback:** `drop table if exists public.ai_compatibility_events, public.ai_compatibility_rules, public.ai_bike_builds cascade;`
