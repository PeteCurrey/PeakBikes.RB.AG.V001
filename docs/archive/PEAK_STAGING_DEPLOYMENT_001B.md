# Peak Bikes — Staging Deployment Report 001B

**Document ID:** `PEAK_STAGING_DEPLOYMENT_001B`  
**Designated Staging Project Ref:** `eppddahwzrfeavsyxobz` (confirmed by user in `.env.local`)

---

## 1. Pre-Deployment Inspection

| Check | Result |
| :--- | :--- |
| **Target Identity** | `eppddahwzrfeavsyxobz` (`.env.local` `NEXT_PUBLIC_SUPABASE_URL`), confirmed **STAGING** (not production). |
| **Database State** | **Genuinely empty `public` schema:** 0 of 15 core tables exist (`Could not find the table 'public.<table>' in the schema cache`). |
| **Storage State** | 3 public buckets exist: `product-media (public=true)`, `documents (public=true)`, `brand-assets (public=true)`. `customer-documents (public=false)` does not exist yet. |
| **CLI / Direct SQL Access** | `psql` is not installed locally; `SUPABASE_DB_URL` is not set in `.env.local`; `supabase link --project-ref eppddahwzrfeavsyxobz` failed because the local Supabase CLI session is authenticated to a different Supabase organisation (`TravioGPS` / `afkhzfbylorlmmbbrmnt`) and lacks privileges on `eppddahwzrfeavsyxobz`. |

---

## 2. Deployment Blocker & Exact Execution Procedure

Because the local environment only holds `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` (PostgREST cannot execute arbitrary DDL without an existing Postgres `exec_sql` RPC), **the staging database could not be bootstrapped autonomously from this shell**.

### Approved Staging Bootstrap Procedure (Execute Once)
1. **Option A — Supabase Dashboard SQL Editor (Fastest):**
   - Open Supabase Dashboard for project `eppddahwzrfeavsyxobz` → **SQL Editor**.
   - Paste the complete contents of `supabase/apply_all.sql` (2,921 lines, covering `schema.sql` + `0001`–`0015`) and click **Run**.
2. **Option B — Supabase CLI (`supabase db push`):**
   - Sign in with the Supabase account that owns `eppddahwzrfeavsyxobz` (`supabase login`), then run:
     - `supabase link --project-ref eppddahwzrfeavsyxobz`
     - Apply `supabase/schema.sql` first, then `supabase db push`.
   - *(Note: Do not mix `apply_all.sql` and `supabase db push` without recording migration timestamps in `supabase_migrations.schema_migrations`.)*
3. **Bootstrap Initial Admin Owner:**
   - Follow `supabase/migrations/README.md` to create the initial `Owner` user in Auth → Users, insert into `public.admin_users` + `public.admin_user_roles`, and enrol TOTP MFA at `/admin/mfa/enroll`.
