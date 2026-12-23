# PEAK MIGRATION HISTORY RECONCILIATION 011B-1A

**Target Staging Project:** `eppddahwzrfeavsyxobz` (`eppddahwzrfeavsyxobz.supabase.co`, `eu-west-1`)  
**Repository:** `PeteCurrey/PeakBikes.RB.AG.V001`  
**Execution Status:** **Read-Only Audit Complete — Zero Database or File Modifications Performed**

---

## 1. Cause of the Migration History Mismatch

1. **Sequential Local Filenames vs Real UTC Execution Timestamps:**
   - Local `supabase/migrations/` files were authored using synthetic sequential prefixes (`202612210001` through `202612210024`).
   - Earlier staging deployments to `eppddahwzrfeavsyxobz` (via Supabase MCP / SQL execution on `2026-12-21` between `13:21:27` and `15:48:28` UTC) recorded **real UTC execution timestamps** (`20261221132127` through `20261221154828`) into `supabase_migrations.schema_migrations`.
   - As a result, none of the 20 remote ledger timestamps match any of the 25 local filenames, causing `supabase db push --dry-run --linked` to fail with `DbPushMissingLocalError`.
2. **Manual SQL Editor Executions (`0020`–`0022`):**
   - Subsequent migrations `202612210020`, `202612210021`, and `202612210022` were applied via the Supabase Dashboard SQL Editor (documented in `PEAK_CD008A_STAGING_DEPLOYMENT_REPORT.md` and `PEAK_STRIPE_FINAL_ACCEPTANCE_008.md`), which updates the live schema without inserting rows into `supabase_migrations.schema_migrations`.
3. **Git History Inspection:**
   - `git log --oneline -- supabase/migrations/` shows two commits (`967a392` at `13:52:58 UTC` adding `0001`–`0016`, and `b03d4af` at `15:23:15 UTC` adding `0017`–`0018`) on branch `main` with no tags or alternate branches containing the `20261221132127`–`20261221154828` filenames.
   - `supabase db dump --linked --schema supabase_migrations` could not run locally because Docker/Podman is not installed on this host.

## 2. Live Read-Only Schema State on `eppddahwzrfeavsyxobz`

Read-only `@supabase/supabase-js` probes confirmed:
- **Present on staging (`0001`–`0022`):** `admin_users`, `roles`, `product_variants`, `inventory_levels`, `orders`, `tax_classes`, `leads`, `cms_pages` (`blocks_json`, `scheduled_publish_at`), `campaigns`, `discount_redemptions`, `cms_scheduled_jobs`, `webhook_events`, `order_documents`, `customer_addresses`, `support_ticket_messages`, `customer_bikes`, `membership_plans`, `stripe_terminal_readers`, `member_pricing_rules`, `store_settings`.
- **Not yet applied on staging:** `ai_chat_sessions` (`0023`), `ai_bike_builds` (`0024_ai`), and `storefront_collections` / `storefront_media_assets` / `cms_pages.row_version` (`0024_merch`).
