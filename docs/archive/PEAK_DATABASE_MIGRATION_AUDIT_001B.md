# Peak Bikes — Database Migration Audit 001B

**Document ID:** `PEAK_DATABASE_MIGRATION_AUDIT_001B`  
**Programme:** Peak Bikes Customer Experience Platform — Creative Directive 001B  
**Audit Scope:** `supabase/schema.sql`, `supabase/migrations/0001`–`0015`, `supabase/apply_all.sql`, `supabase/migrations/README.md`

---

## 1. Reconciliation Findings & Resolution

During Directive 001A, `0013` appeared to exist only in `supabase/apply_all.sql`. A full reconciliation of `supabase/migrations/` revealed:
1. `202612210013_complete_search_path_hardening.sql` and `202612210014_final_security_qa_cleanup.sql` **both already exist** as standalone files in `supabase/migrations/` and are present in `supabase/apply_all.sql` (lines 2772 and 2819).
2. The 001A remediation migration was therefore renumbered to **`202612210015_security_remediation_001a.sql`**, appended to `supabase/apply_all.sql` (line 2842), and documented in `supabase/migrations/README.md`.
3. **Result:** All 15 numbered migrations (`0001`–`0015`) now have a 1:1 standalone file in `supabase/migrations/` and an exact sequential equivalent in `supabase/apply_all.sql` with zero duplicate or conflicting SQL.

---

## 2. Complete Migration Sequence & Dependency Register

| # | File | Purpose | Dependencies |
| :--- | :--- | :--- | :--- |
| Base | `supabase/schema.sql` | `pgcrypto`, `brands`, `categories`, `products`, `inquiries` + base RLS | None |
| `0001` | `202612210001_admin_rbac_mfa_audit.sql` | `roles`, `permissions`, `role_permissions`, `admin_users`, `admin_user_roles`, `admin_mfa_recovery_events`, immutable `audit_logs`, `admin_notifications`, `auth_aal()`, `admin_requires_mfa()`, `is_verified_admin()`, `admin_has_permission()` | `schema.sql` |
| `0002` | `202612210002_seed_roles_permissions.sql` | Seeds 8 system roles, MFA policy, and 31 `resource:action` permissions | `0001` |
| `0003` | `202612210003_catalogue_merchandising.sql` | Extends `brands`/`categories`/`products`; adds `product_categories`, `collections`, `collection_products`, `product_variants`, `product_media`, `product_documents`, `product_relations` | `schema.sql`, `0001` |
| `0004` | `202612210004_inventory_suppliers_po.sql` | `stock_locations`, `inventory_levels`, immutable `inventory_movements`, `stocktakes`, `suppliers`, `purchase_orders`, stock RPCs | `0001`, `0003` |
| `0005` | `202612210005_orders_payments_fulfilment_returns.sql` | Stock bucket `CHECK`, idempotent stock RPCs, `orders`, `order_items`, `order_payments`, `order_fulfilments`, `order_fulfilment_items`, `order_returns`, `order_return_items` | `0004` |
| `0006` | `202612210006_atomic_orders_shipping_crm.sql` | `reserve_order_stock()`, `release_expired_order_reservations()`, `tax_classes`, `shipping_zones`, `shipping_methods`, `order_refunds`, `customers`, `customer_quotes`, `support_tickets`, `product_reviews` | `0005` |
| `0007` | `202612210007_crm_leads_consent_privacy.sql` | `leads`, `lead_tasks`, `lead_communications`, `customer_consents`, `customer_privacy_requests`, `upsert_customer_safe()` | `0006` |
| `0008` | `202612210008_cms_seo_redirects.sql` | `cms_pages`, `cms_page_revisions`, `navigation_menus`, `seo_metadata`, `url_redirects` | `0001`, `0003`, `0007` |
| `0009` | `202612210009_crm_protection_cms_seo_marketing.sql` | Hardens `upsert_customer_safe()`, CMS blocks/scheduling, `seo_audit_history`, `discounts`, `campaigns` | `0007`, `0008` |
| `0010` | `202612210010_marketing_engine_cms_seo_bi.sql` | Splits `link_unverified_enquiry_customer()` vs `upsert_verified_customer()`, `discount_redemptions`, `marketing_automations`, `back_in_stock_subscriptions` | `0009` |
| `0011` | `202612210011_discount_lifecycle_automations_reports.sql` | `reserve_discount_atomic()`, `confirm_discount_redemption()`, `release_discount_reservation()`, `automation_queue`, `cms_scheduled_jobs`, `saved_reports` | `0010` |
| `0012` | `202612210012_security_definer_hardening_integrations.sql` | `SET search_path = ''` on 9 functions, `claim_pending_automations()`, `integrations`, `webhook_events` | `0001`–`0011` |
| `0013` | `202612210013_complete_search_path_hardening.sql` | `SET search_path = ''` + `service_role` `EXECUTE` on inventory, order & discount RPCs | `0012` |
| `0014` | `202612210014_final_security_qa_cleanup.sql` | Drops `redeem_discount_atomic()`, hardens `auth_aal` & triggers, verifies `authenticated` RLS helper grants | `0013` |
| `0015` | `202612210015_security_remediation_001a.sql` | Column-level `SELECT` isolation on `product_variants.cost_price_gbp` and `order_items.unit_cost_gbp`, `customer-documents` private bucket, `order_documents` table & RLS | `0001`–`0014` |
