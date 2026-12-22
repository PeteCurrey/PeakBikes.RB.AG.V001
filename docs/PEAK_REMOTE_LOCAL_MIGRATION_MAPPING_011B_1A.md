# PEAK REMOTE-TO-LOCAL MIGRATION MAPPING 011B-1A

## 1. Remote Ledger vs Local Migration Mapping

> **Note:** `supabase db dump --linked --schema supabase_migrations` failed (`DockerRunError: docker: command not found`), so exact `name` strings inside `supabase_migrations.schema_migrations` could not be dumped. Mapping confidence is therefore based on timestamp correlation against `git log` commit times (`967a392` at `13:52:58 UTC`, `b03d4af` at `15:23:15 UTC`), file creation timestamps, and read-only table/column probes on `eppddahwzrfeavsyxobz`.

| Remote version | Local migration candidate | Match confidence | Evidence |
| :--- | :--- | :---: | :--- |
| `20261221132127` – `20261221132827` (17 entries) | `supabase/schema.sql` + `202612210001` through `202612210016` (17 SQL files) | **High (Batch)** | All 17 files committed in `967a392` (`13:52:58 UTC`); all probed tables (`admin_users` through `customer_addresses`) exist on `eppddahwzrfeavsyxobz`. Exact 1:1 per-timestamp mapping requires `schema_migrations.name` dump via Docker/psql. |
| `20261221141319` | `202612210017_customer_services_expansion.sql` | **High** | File mtime `14:04 UTC`; `support_ticket_messages` exists on staging. |
| `20261221143923` | `202612210018_bike_ownership_lifecycle.sql` | **High** | File mtime `15:05 UTC`, committed in `b03d4af` (`15:23 UTC`); `customer_bikes` exists on staging. |
| `20261221154828` | `202612210019_peak_club_plus_subscriptions.sql` | **High** | File mtime `15:39 UTC`; `membership_plans` exists on staging. |
| *(No ledger entry — SQL Editor)* | `202612210020_stripe_checkout_terminal_pos.sql` | **Verified Present** | `stripe_terminal_readers` exists on staging; documented in `PEAK_STRIPE_FINAL_ACCEPTANCE_008.md`. |
| *(No ledger entry — SQL Editor)* | `202612210021_peak_club_plus_benefits.sql` | **Verified Present** | `member_pricing_rules` exists on staging; documented in `PEAK_CD008A_STAGING_DEPLOYMENT_REPORT.md`. |
| *(No ledger entry — SQL Editor)* | `202612210022_store_settings_chatbot.sql` | **Verified Present** | `store_settings` exists on staging. |
| *(Not applied)* | `202612210023_ai_assistant_governance.sql` | **Confirmed Absent** | `ai_chat_sessions` missing from staging schema cache. |
| *(Not applied)* | `202612210024_ai_unified_builder_pitcrew.sql` | **Confirmed Absent** | `ai_bike_builds` missing from staging schema cache. |
| *(Not applied)* | `202612210024_merchandising_studio.sql` | **Confirmed Absent** | `storefront_collections`, `storefront_media_assets`, and `cms_pages.row_version` missing from staging. |
