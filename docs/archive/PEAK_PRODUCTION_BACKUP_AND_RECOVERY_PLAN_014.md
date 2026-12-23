# PEAK PRODUCTION BACKUP AND RECOVERY PLAN (014)

**Directive:** 014  
**Target Supabase Project:** `eppddahwzrfeavsyxobz` (`eu-west-1`) or newly provisioned production project

---

## 1. Pre-Deployment Backup Requirements

Before executing any production database change or Vercel production release:
1. **Supabase Snapshot / Logical Dump:** Take a manual Supabase backup (or `pg_dump --schema=public --schema=storage` if on a non-PITR tier) immediately prior to any migration or ledger repair.
2. **Verify Point-in-Time Recovery (PITR):** Confirm Supabase billing/plan status and PITR availability in the Supabase Dashboard (`NOT VERIFIED` via CLI).
3. **Git Release Tag:** Create an immutable Git tag (e.g. `pre-cd014-release` and `cd014-release`) after committing the verified working tree so the exact application commit can be redeployed or reverted instantaneously.

---

## 2. Recovery Scenarios

| Scenario | Recovery Action |
|---|---|
| Application regression after Vercel deploy | Instant rollback in Vercel Dashboard to previous `Ready` deployment (`dpl_3vKt7c5EZuqkdmtxvpxbsiPqcRSC`). |
| Accidental CMS page publish | Use Merchandising Studio **Revision History** to restore the prior published revision (creates a new forward revision; preserves audit trail). |
| Partial or failed migration (if deploying to a new Supabase project) | Transaction rolls back automatically; inspect `schema_migrations` and restore from pre-migration backup before retrying. |
| Accidental `schema_migrations` ledger mismatch | Restore `supabase_migrations.schema_migrations` from pre-reconciliation backup. |
