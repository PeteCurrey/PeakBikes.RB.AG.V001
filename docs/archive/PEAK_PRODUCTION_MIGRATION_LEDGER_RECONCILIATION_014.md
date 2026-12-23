# PEAK PRODUCTION MIGRATION LEDGER RECONCILIATION (014)

**Directive:** 014  
**Classification:** Read-Only Reconciliation Proposal (NO COMMANDS EXECUTED)

---

## 1. Current Ledger Discrepancy (`DOCUMENTATION VERIFIED`)

- `eppddahwzrfeavsyxobz` contains 20 remote migration rows (`20261221132127`–`20261221154828`) in `supabase_migrations.schema_migrations`.
- Migrations `0020`, `0021`, `0022`, and `20261221203000_merchandising_studio.sql` were applied via the Supabase Dashboard SQL Editor and **do not have rows** in `supabase_migrations.schema_migrations`.
- Local files `202612210023_ai_assistant_governance.sql` and `202612210024_ai_unified_builder_pitcrew.sql` are **not applied** and **not authorised**.

---

## 2. Recommended Reconciliation Strategy

### Step A — Archive / Move Unauthorised Migrations Out of `supabase/migrations/`
Before any future CLI migration workflow, move `202612210023_ai_assistant_governance.sql` and `202612210024_ai_unified_builder_pitcrew.sql` to a non-executed archive folder (e.g. `supabase/migrations_deferred/`), so `supabase db push` can never accidentally apply them.

### Step B — Ledger Repair (Requires Separate Owner Approval)
Only after confirming `0020`, `0021`, `0022`, and `20261221203000` effects exist on the target database, the owner may authorise registering them in `schema_migrations`:

```bash
# PROPOSED ONLY — DO NOT EXECUTE WITHOUT OWNER APPROVAL
supabase migration repair --status applied 20261221203000 --linked
```
*(Alongside the verified version timestamps for `0020`, `0021`, `0022`, and reconciling the 20 legacy UTC timestamps if full CLI parity is desired.)*

### Step C — Alternative If Separate Production Project Is Provisioned
If the owner provisions a **new** dedicated production Supabase project:
1. Apply the verified baseline (`0001`–`0022`) + `20261221203000_merchandising_studio.sql` cleanly via `supabase db push` (after moving `0023` and `0024` out of `supabase/migrations/`).
2. This avoids any ledger mismatch on the new production project.

---

## 3. Prohibited Actions
- Do **not** run `supabase db reset`.
- Do **not** run `supabase migration repair` without explicit owner approval and target project verification.
- Do **not** manually `INSERT` into `supabase_migrations.schema_migrations` without verifying exact schema parity.
