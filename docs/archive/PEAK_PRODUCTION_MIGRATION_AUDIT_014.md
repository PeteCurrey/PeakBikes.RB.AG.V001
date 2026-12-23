# PEAK PRODUCTION MIGRATION AUDIT (014)

**Directive:** 014  
**Target Migration:** `supabase/migrations/20261221203000_merchandising_studio.sql`  
**Status:** Read-Only Assessment (No SQL Executed)

---

## 1. Migration Scope (`LOCALLY VERIFIED` / `DOCUMENTATION VERIFIED`)

### Approved for Production Release (Subject to Owner Approval)
- `supabase/migrations/20261221203000_merchandising_studio.sql`

### Explicitly Excluded from Production Release
- `supabase/migrations/202612210023_ai_assistant_governance.sql` — unrelated AI Assistant governance schema; not tested or authorised under CD011B-1 or CD014.
- `supabase/migrations/202612210024_ai_unified_builder_pitcrew.sql` — unrelated AI Unified Builder / Pitcrew schema; not tested or authorised under CD011B-1 or CD014.

---

## 2. Structural & Safety Assessment of `20261221203000_merchandising_studio.sql`

Based on inspection of `20261221203000_merchandising_studio.sql` and `PEAK_STAGING_DATABASE_MIGRATION_RESULTS_011B_1.md`:

| Category | Objects / Changes | Safety Assessment | Evidence |
|---|---|---|---|
| New Tables | `storefront_media_assets`, `storefront_collections`, `storefront_collection_products`, `storefront_merchandising_config` | `CREATE TABLE IF NOT EXISTS` — non-destructive to existing tables. | `DOCUMENTATION VERIFIED` |
| Table Alterations | `cms_pages` (`row_version INTEGER NOT NULL DEFAULT 1`, status/scheduling columns), `cms_page_revisions` | Additive `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`; existing rows receive safe defaults. | `DOCUMENTATION VERIFIED` |
| Foreign Keys & Indexes | FK links between collections, products, media, and CMS revisions; lookup indexes | Preserves referential integrity; no table rewrites or destructive drops. | `DOCUMENTATION VERIFIED` |
| Functions & Triggers | `process_scheduled_cms_publications()` (`SECURITY DEFINER`, explicit `search_path`), `row_version` increment trigger | Atomic version increment and scheduled publication; hardened `search_path`. | `DOCUMENTATION VERIFIED` |
| RLS & Grants | RLS enabled on all 4 new tables; role permissions (`cms:publish`, `media:manage`, `merchandising:manage`) seeded idempotently | Fail-closed; no broad `anon` or `authenticated` write access. | `DOCUMENTATION VERIFIED` |
| Destructive Statements | None (`DROP TABLE`, `TRUNCATE`, `DELETE` on customer/order/product data absent) | Safe for databases with existing customer, product, and order records. | `DOCUMENTATION VERIFIED` |

---

## 3. Environment-Specific Execution Finding (`LIVE VERIFIED`)

Because `eppddahwzrfeavsyxobz` is currently the **only** Supabase project in the Peak Bikes organisation (`LIVE VERIFIED`), `20261221203000_merchandising_studio.sql` was **already executed** on `eppddahwzrfeavsyxobz` via the Dashboard SQL Editor during CD011B-1B.

- **If `eppddahwzrfeavsyxobz` IS the production database:** The Merchandising Studio schema is already live there; do **not** blindly re-run `supabase db push` without first reconciling the migration ledger.
- **If a separate production Supabase project is provisioned:** `20261221203000_merchandising_studio.sql` must be applied to that new project after verifying its baseline matches migrations `0001`–`0022`.
