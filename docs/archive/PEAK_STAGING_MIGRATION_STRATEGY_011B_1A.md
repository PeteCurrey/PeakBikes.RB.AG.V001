# PEAK STAGING MIGRATION STRATEGY 011B-1A

## 1. Evaluation of Reconciliation Options

- **Option A (Restore missing historical files from Git):** Not viable — the 20 remote UTC timestamps (`20261221132127`–`20261221154828`) were generated at remote SQL/MCP execution time and never existed as files in Git.
- **Option B (Reconcile via `supabase migration repair` + rename `0001`–`0022`):** Risky without Docker/`psql` to dump exact `schema_migrations.name` values first, and would mark `0020`–`0022` without matching timestamps while `0023`/`0024_ai` are still unapplied.
- **Option C (Create a uniquely versioned Merchandising Studio migration after baseline):** Cleanest for the `0024` collision, but `supabase db push` still blocks on `DbPushMissingLocalError` unless the remote ledger mismatch is also handled.
- **Option D (Recommended — Approved Baseline + Uniquely Versioned Migration):**
  1. Keep `0001`–`0022` untouched as verified staging baseline (all 22 schemas confirmed present on `eppddahwzrfeavsyxobz`).
  2. Rename `202612210024_merchandising_studio.sql` → **`20261221203000_merchandising_studio.sql`** (a unique real UTC timestamp after `20261221154828`, avoiding collision with `202612210024_ai_unified_builder_pitcrew.sql`) and update the 2 references in `MerchandisingStudioClient.tsx` and `merchandising-011.test.ts`.
  3. Apply **only** `20261221203000_merchandising_studio.sql` to `eppddahwzrfeavsyxobz` via Supabase Dashboard SQL Editor (matching the exact workflow used for `0020`–`0022` in CD008/CD008A), **or** if using CLI `supabase db push`, first dump `schema_migrations` (`psql` / Docker) and run `supabase migration repair --status reverted` only after 1:1 timestamp verification.

## 2. Expected Dry-Run Output
- Because `supabase db push --dry-run --linked` checks `schema_migrations` for `20261221132127`–`20261221154828`, running `supabase db push` without ledger reconciliation will continue to return `DbPushMissingLocalError`.
- Applying `20261221203000_merchandising_studio.sql` directly via the authorised staging SQL Editor (or after CLI ledger reconciliation) executes **1 single migration** with zero impact on `0001`–`0022` and zero dependency on `0023` or `0024_ai`.

## 3. Outstanding Risks
1. **CLI vs SQL Editor Drift:** Applying via SQL Editor keeps `schema_migrations` out of sync with `supabase/migrations/` until `schema_migrations` is dumped and reconciled in a future maintenance window with Docker/`psql`.
2. **`0023` / `0024_ai` Backlog:** `ai_chat_sessions` and `ai_bike_builds` remain unapplied on staging; they must not be bundled into the Merchandising Studio migration.
