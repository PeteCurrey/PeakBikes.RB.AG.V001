# Peak Bikes — Supabase Migration Guide

> **IMPORTANT:** Do not apply migrations to a live Supabase project without explicit review and approval.

## Migration Sequence & Dependencies

1. **`202612210000_base_schema.sql`** *(Base tables)*
   - Creates `pgcrypto`, `brands`, `categories`, `products`, `inquiries`, and public RLS policies.
2. **`202612210001_admin_rbac_mfa_audit.sql`** *(Depends on `202612210000`)*
   - Creates `roles`, `permissions`, `role_permissions`, `admin_users`, `admin_user_roles`, `admin_mfa_recovery_events`, `audit_logs` (with append-only trigger), and `admin_notifications`.
   - Adds security helper functions: `auth_aal()`, `admin_requires_mfa(uuid)`, `is_verified_admin()`, and `admin_has_permission(text)`.
   - Enables RLS on all admin tables so `anon` has zero access and privileged roles require `aal2` at the database layer.
3. **`202612210002_seed_roles_permissions.sql`** *(Depends on `202612210001`)*
   - Seeds the 8 system roles (`owner`, `store_manager`, `catalogue_manager`, `inventory_manager`, `fulfilment_staff`, `marketing_seo_manager`, `customer_service_manager`, `read_only`).
   - Marks `owner`, `store_manager`, `inventory_manager`, and `fulfilment_staff` with `mfa_required = true`.
   - Seeds granular `resource:action` permissions and maps them to each role.
4. **`202612210003_catalogue_merchandising.sql`** *(Depends on `202612210000` & `202612210001`)*
   - Extends `brands`, `categories`, and `products` with cycling types/subtypes, publication lifecycle (`draft`, `published`, `scheduled`, `archived`), tax class, geometry, compatibility, tags, and merchandising flags.
   - Creates `product_categories`, `collections`, `collection_products`, `product_variants` (SKU/barcode/price/cost/stock), `product_media`, `product_documents`, and `product_relations` with RLS.
5. **`202612210004_inventory_suppliers_po.sql`** *(Depends on `202612210001` & `202612210003`)*
   - Creates `stock_locations` (seeded with `main-warehouse`), `inventory_levels` (on_hand, reserved, incoming, damaged, quarantined, generated `available_to_sell`), and immutable `inventory_movements` ledger.
   - Creates `stocktakes`, `stocktake_items`, `suppliers`, `supplier_products`, `supplier_cost_history`, `purchase_orders`, and `purchase_order_items` (with generated `qty_backordered`).
   - Adds concurrency-safe Postgres RPCs (`adjust_inventory_stock`, `reserve_variant_stock`, `release_variant_stock`) using `SELECT ... FOR UPDATE` and RLS policies.
6. **`202612210005_orders_payments_fulfilment_returns.sql`** *(Depends on `202612210004`)*
   - Hardens `inventory_levels` with `CHECK (reserved + damaged + quarantined <= on_hand)`, adds `actor_type` + `idempotency_key` on `inventory_movements`, makes reservation/release RPCs idempotent, adds `cancel_purchase_order()`, and restricts `EXECUTE` on `SECURITY DEFINER` RPCs to `service_role`.
   - Creates `orders`, `order_items` (immutable product/price/cost/VAT snapshots), `order_payments`, `order_fulfilments`, `order_fulfilment_items`, `order_returns`, and `order_return_items` with RLS.
7. **`202612210006_atomic_orders_shipping_crm.sql`** *(Depends on `202612210005`)*
   - Adds single-transaction `reserve_order_stock()` RPC (all-or-nothing deterministic locking) and `release_expired_order_reservations()` RPC.
   - Adds configurable `tax_classes`, `shipping_zones`, `shipping_methods`, and persistent `order_refunds` transaction ledger.
   - Adds CRM tables (`customers`, `customer_quotes`, `support_tickets`, `product_reviews`) and extends `inquiries` & `orders` with `customer_id`.
8. **`202612210007_crm_leads_consent_privacy.sql`** *(Depends on `202612210006`)*
   - Adds dedicated `leads`, `lead_tasks`, `lead_communications`, `customer_consents`, and `customer_privacy_requests` tables, plus `upsert_customer_safe()` RPC and `customer_quotes.lead_id`.
9. **`202612210008_cms_seo_redirects.sql`** *(Depends on `202612210001`, `202612210003`, `202612210007`)*
   - Adds `cms_pages`, `cms_page_revisions`, `navigation_menus`, `seo_metadata`, and `url_redirects` with RLS.
10. **`202612210009_crm_protection_cms_seo_marketing.sql`** *(Depends on `202612210007`, `202612210008`)*
    - Hardens `upsert_customer_safe()` so unauthenticated enquiries never overwrite existing customer PII.
    - Adds `scheduled_publish_at` + `blocks_json` on `cms_pages`, `seo_audit_history`, and PROMPT 007 `discounts` + `campaigns` tables with RLS.
11. **`202612210010_marketing_engine_cms_seo_bi.sql`** *(Depends on `202612210009`)*
    - Splits `upsert_customer_safe` into `link_unverified_enquiry_customer()` (unauthenticated, never overwrites PII) and `upsert_verified_customer()` (service_role only).
    - Adds `process_scheduled_cms_publications()`, full PROMPT 007 discount targeting/stacking/exclusions, `discount_redemptions`, `redeem_discount_atomic()`, `marketing_automations`, and `back_in_stock_subscriptions`.
12. **`202612210011_discount_lifecycle_automations_reports.sql`** *(Depends on `202612210010`)*
    - Implements `reserved -> redeemed -> released` discount lifecycle (`reserve_discount_atomic`, `confirm_discount_redemption`, `release_discount_reservation`) and updates `release_expired_order_reservations()`.
    - Adds `cms_scheduled_jobs`, `automation_queue` (idempotent + retryable), and `saved_reports` with RLS.
13. **`202612210012_security_definer_hardening_integrations.sql`** *(Depends on `202612210001`–`202612210011`)*
    - Hardens `SECURITY DEFINER` functions with `SET search_path = ''` and explicit schema qualification.
    - Adds `claim_pending_automations()`, `integrations` registry (11 core integrations), and `webhook_events` reliability ledger with RLS.
14. **`202612210013_complete_search_path_hardening.sql`** *(Depends on `202612210012`)*
    - Completes `SET search_path = ''` hardening and strict `service_role`-only `EXECUTE` grants on inventory, order, and discount RPCs.
15. **`202612210014_final_security_qa_cleanup.sql`** *(Depends on `202612210013`)*
    - Drops superseded `redeem_discount_atomic()`, hardens trigger/helper functions (`auth_aal`, `prevent_audit_log_mutation`, `prevent_inventory_movement_mutation`), and verifies `authenticated` grants for RLS helpers.
16. **`202612210015_security_remediation_001a.sql`** *(Depends on `202612210001`–`202612210014`)*
    - Enforces column-level `SELECT` isolation on `product_variants` (`cost_price_gbp` excluded) and `order_items` (`unit_cost_gbp` excluded) for `anon`/`authenticated`.
    - Provisions private `customer-documents` storage bucket (`public = false`) and `order_documents` table with RLS.
17. **`202612210016_customer_dashboard_foundation.sql`** *(Depends on `202612210001`–`202612210015`)*
    - Adds `customers.auth_user_id`, `email_verified_at`, `preferred_units`, `customer_addresses` table (with default billing/shipping unique indexes), and `order_fulfilments` tracking fields (`tracking_url`, `estimated_delivery_at`).
    - Adds hardened `public.current_customer_id()` helper and customer-scoped RLS policies across `customers`, `customer_addresses`, `orders`, `order_items`, `order_fulfilments`, `order_fulfilment_items`, `order_documents`, `customer_consents`, and `customer_privacy_requests`.
18. **`202612210017_customer_services_expansion.sql`** *(Depends on `202612210001`–`202612210016`)*
    - Extends `order_returns`, `order_return_items`, `support_tickets`, and `order_documents` for full customer-initiated returns, threaded support, and expanded document categories.
    - Adds `order_return_events`, `order_return_attachments`, `support_ticket_messages` (with `is_internal_note = false` customer RLS), and `customer_notifications` with RLS.
19. **`202612210018_bike_ownership_lifecycle.sql`** *(Depends on `202612210001`–`202612210017`)*
    - Adds `customer_bikes`, `bike_ownership_history`, `bike_components`, `bike_warranties`, `bike_service_records`, `maintenance_recommendations`, and `bike_maintenance_tasks` with strict customer/admin RLS and partial unique serial-number index.
    - Extends `order_documents` (`bike_id`, `warranty_id`, `service_record_id`, `component_id`) and `support_tickets` (`bike_id`) without duplicating storage or support infrastructure.
20. **`202612210019_peak_club_plus_subscriptions.sql`** *(Depends on `202612210001`–`202612210018`)*
    - Adds `customers.stripe_customer_id`, `membership_plans` (seeded with £7.99/mo & £79.00/yr test-ready rows), `customer_subscriptions` (enforcing at most one active paid subscription per customer), `subscription_events`, and `membership_entitlements` with strict customer/admin RLS.
21. **`202612210020_stripe_checkout_terminal_pos.sql`** *(Depends on `202612210001`–`202612210019`)*
    - Extends `orders` with `stripe_checkout_session_id`, `channel` (`online` | `pos`), `terminal_reader_id`, and `terminal_location_id`, plus unique `order_refunds.provider_refund_id`.
    - Adds `stripe_terminal_locations` (seeded with Peak Bikes Chesterfield address) and `stripe_terminal_readers` for Stripe Reader S710 SDI with admin RLS.
22. **`202612210021_peak_club_plus_benefits.sql`** *(Depends on `202612210001`–`202612210020`)*
    - Seeds `member_product_pricing`, `enhanced_delivery`, and `priority_support` in `membership_entitlements` (default `is_feature_enabled = false`).
    - Adds `member_pricing_rules` (with margin-floor protection), `member_delivery_policies`, `support_sla_config`, `member_benefit_usages`, and priority support columns on `support_tickets` with strict RLS.
23. **`202612220020_media_merchandising_relationships.sql`** *(Depends on `202612210000`, `202612210003`, `202612210008`, `202612210009`, `202612210014`, `20261221203000`, `202612220002`)*
    - Extends `storefront_media_assets` (`category`, `tags`) and adds nullable `ON DELETE SET NULL` media asset FKs on `product_media`, `brands`, `categories`, and `cms_pages`, plus `cms_page_media` with `anon`-safe RLS.
    - Hardens `storefront_collection_products` with duplicate detection, `idx_storefront_collection_products_unique_pid`, `sync_storefront_collection_product_ref()` (`SET search_path = ''`), and `sync_collection_slug_on_product_rename()`.
    - Seeds `alkota` (`draft`, `is_indexed = false`), `home`/`bikes` (`draft`, no placeholder images), and `header`/`footer` `navigation_menus` idempotently. **Awaiting owner approval before production execution.**

---

## Migration History & Storage Bucket Security Notes

- **Production history may not match these file names.** The base tables came from the old `supabase/schema.sql`, applied outside the migration history. Never run `supabase db push` against production until its history has been compared and reconciled.
- **`202612230001_safe_checkout.sql` must be applied before the code that uses it is deployed.** Checkout, payment webhooks, bookings and enquiries depend on it.
- **Production is up to date to `202612240003`, with the workshop price list, as of 26 December 2026.** `202612220003` had not been run before then, despite an earlier note here. The five files run that day are recorded in the history by their version numbers; older entries do not match these file names.
- **`supabase/apply_all.sql` is an old combined copy** and now refuses to run. For a new environment, run the files in this folder instead.

- **Migration History Tracking:** If deploying via `supabase db push`, the Supabase CLI tracks applied timestamps in `supabase_migrations.schema_migrations`. If you run the files by hand in the SQL Editor instead, record their versions there before using `supabase db push`.
- **Storage Bucket Permissions:** `product-media` and `brand-assets` are public-read for storefront rendering. Any future internal supplier invoices, customer quotes, or private admin documents must use a **private** bucket (`public: false`) with signed URLs generated strictly on the server after `requireAdminSession()`.

---

## Initial Owner Enrolment & Recovery Procedure (Preventing Lockout)

Because `owner` requires `aal2` (TOTP MFA), the initial Owner account must be bootstrapped safely:

1. **Create the Auth User** in Supabase Dashboard → Authentication → Users (or invite via `auth.admin.inviteUserByEmail`).
2. **Insert the Owner Profile & Role** (run in Supabase SQL Editor):
   ```sql
   insert into public.admin_users (id, email, full_name, is_active)
   values ('<AUTH_USER_UUID>', 'owner@peakbikes.co.uk', 'Peak Bikes Owner', true);

   insert into public.admin_user_roles (admin_user_id, role_id)
   select '<AUTH_USER_UUID>', id from public.roles where slug = 'owner';
   ```
3. **First Login & TOTP Enrolment:**
   - Sign in at `/admin/login` with email + password (`aal1`).
   - The server detects `mfa_required = true` and `aal !== 'aal2'` with zero enrolled TOTP factors, and **automatically routes the Owner to `/admin/mfa/enroll`** (allowed at `aal1` strictly for enrolling the first factor).
   - Scan the QR code with an authenticator app (1Password, Google Authenticator, Authy) and submit the 6-digit TOTP code to elevate the session to `aal2`.
4. **Lost Device / Recovery Procedure:**
   - Another `Owner` (at `aal2`) can reset a staff member's TOTP factor in `/admin/configuration/users` (logged to `admin_mfa_recovery_events` and `audit_logs`), forcing re-enrolment on next login.
   - If the sole Owner loses their authenticator device, remove the TOTP factor via Supabase Dashboard → Authentication → Users → MFA Factors, or run `supabase.auth.admin.mfa.deleteFactor` using the server-side admin client, then sign in and re-enrol at `/admin/mfa/enroll`.
