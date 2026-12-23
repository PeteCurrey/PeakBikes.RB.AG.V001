# Peak Bikes — Supabase Deployment Readiness 001A

**Document ID:** `PEAK_SUPABASE_DEPLOYMENT_READINESS_001A`  
**Inspection Date:** 2026-12-21  
**Target Environment:** Supabase project configured in `.env.local` (non-placeholder URL verified)

---

## 1. Live Target Environment Inspection Results

Querying the target Supabase project using `SUPABASE_SERVICE_ROLE_KEY` revealed:

| Component | Target State | Details |
| :--- | :--- | :--- |
| **Storage Buckets** | **3 Buckets Exist** | `product-media (public=true)`, `documents (public=true)`, `brand-assets (public=true)`. `customer-documents (public=false)` does **not** exist yet. |
| **Database Tables (`public.*`)** | **0 / 15 Core Tables Exist** | `service_role` queries to `brands`, `categories`, `products`, `inquiries`, `admin_users`, `product_variants`, `inventory_levels`, `orders`, `order_items`, `customers`, `leads`, `cms_pages`, `discounts`, `integrations`, `webhook_events` all returned: `Could not find the table 'public.<table>' in the schema cache`. |

**Conclusion:** **None of `supabase/schema.sql` or migrations `0001`–`0014` have been applied to the target Supabase database yet.**

---

## 2. Migration Inventory & Parity Check

| Migration | File / Location | Status | Notes |
| :--- | :--- | :--- | :--- |
| Base Schema | `supabase/schema.sql` | Staged (Not Applied) | `brands`, `categories`, `products`, `inquiries` |
| `0001`–`0012` | `supabase/migrations/202612210001`–`0012` | Staged (Not Applied) | Present in both `supabase/migrations/` and `supabase/apply_all.sql` |
| `0013` | `supabase/apply_all.sql` (lines 2772–2817) | Staged in `apply_all.sql` only | `SET search_path = ''` hardening for inventory/order/discount RPCs. Not present as a standalone file in `supabase/migrations/`. |
| `0014` (New) | `supabase/migrations/202612210014_security_remediation_001a.sql` & `apply_all.sql` | Staged (Not Applied) | Cost-price column-level `REVOKE`/`GRANT`, `customer-documents` private bucket, `order_documents` table & RLS. |

---

## 3. Safe Deployment & Rollback Procedure (Staging First)

1. **Staging First:** Create a staging Supabase project or branch; apply `supabase/apply_all.sql` (or `schema.sql` + `0001`–`0014` in order). Do **not** mix `supabase db push` and manual SQL Editor execution without recording versions in `supabase_migrations.schema_migrations`.
2. **Post-Apply Verification Queries (Run on Staging):**
   - Confirm `anon` cannot select `product_variants.cost_price_gbp` (`permission denied for table product_variants` or column-level error).
   - Confirm `authenticated` cannot select `order_items.unit_cost_gbp`.
   - Confirm `customer-documents` bucket has `public = false`.
   - Bootstrap initial `Owner` account per `supabase/migrations/README.md` and verify TOTP MFA (`aal2`).
3. **Rollback Guidance for Migration `0014`:**
   - Drop `order_documents` (`drop table if exists public.order_documents;`) and remove `Admin read customer-documents` storage policy if reverting `0014`.
   - Note: Re-granting `SELECT` on `product_variants` / `order_items` without column restrictions is **not recommended** as it re-exposes wholesale cost prices.
4. **Environment Variables Required Before Production:**
   - `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` (required for `/api/webhooks/payments`).
   - `CRON_SECRET` (for `/api/internal/reservations/expire`).
