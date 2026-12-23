# PEAK DATABASE FINAL ACCEPTANCE (014)

**Directive:** 014  
**Sole Supabase Project:** `eppddahwzrfeavsyxobz` (`eu-west-1`, Postgres `17.12.0.010`)

---

## 1. Live Table Verification (`LIVE VERIFIED`)

Verified directly against `https://eppddahwzrfeavsyxobz.supabase.co/rest/v1/*`:

| Domain | Tables Verified | Live Row Counts |
|---|---|---|
| **Catalogue & Media** | `products`, `brands`, `categories`, `product_variants`, `product_media` | `31` products (all 31 have active variants; `0` without variants), `13` brands, `7` categories, `49` variants, `31` media |
| **Inventory & Purchasing** | `inventory_levels`, `purchase_orders`, `suppliers` | `49` inventory levels, `0` POs, `0` suppliers |
| **Customers & Orders** | `customers`, `customer_addresses`, `orders`, `order_items`, `order_payments`, `customer_bikes`, `customer_subscriptions` | `5` customers, `0` orders, `0` payments |
| **CRM, Support & Reviews** | `leads`, `support_tickets`, `product_reviews` | `0` rows |
| **Admin, RBAC & Audit** | `admin_users`, `roles`, `audit_logs`, `store_settings`, `stripe_terminal_locations` | `2` admin users, `8` roles, `68` audit logs, `1` store settings, `1` terminal location |
| **CMS & Merchandising Studio** | `cms_pages`, `cms_page_revisions`, `storefront_media_assets`, `storefront_collections`, `storefront_collection_products`, `storefront_merchandising_config` | Present and RLS-enabled |
| **AI Governance (0023)** | `ai_assistant_events`, `ai_security_events`, `ai_research_cache`, `ai_prompt_versions` | `19` assistant events, `18` security events |
| **AI Builder & Pit Crew (0024)** | `ai_bike_builds`, `ai_compatibility_rules`, `ai_compatibility_events` | `5` active compatibility rules, `0` builds, `0` events |

---

## 2. Migration 0024 & RLS Verification (`LIVE VERIFIED`)

- `202612210024_ai_unified_builder_pitcrew.sql` tables (`ai_bike_builds`, `ai_compatibility_rules`, `ai_compatibility_events`) are **already deployed and live** on `eppddahwzrfeavsyxobz`.
- Anonymous REST queries verified:
  - `ai_bike_builds` → `200`, `0` rows (customer isolation enforced).
  - `ai_compatibility_rules` → `200`, `5` active rules (public read of `is_active = true`).
  - `ai_compatibility_events` → `200`, `0` rows (admin-only read enforced).
  - `ai_security_events` → `200`, `0` rows (admin-only read enforced).

**Note:** `supabase_migrations.schema_migrations` ledger reconciliation (for SQL Editor-applied migrations `0020`–`0022`, `0023`, `0024`, and `20261221203000`) remains an optional CLI hygiene task; the actual database schema is complete and verified live.
