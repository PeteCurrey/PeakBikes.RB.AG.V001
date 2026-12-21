# Peak Bikes — Staging Bootstrap & Migration Deployment 002B

**Document ID:** `PEAK_STAGING_BOOTSTRAP_002B`  
**Target Staging Project Ref:** `eppddahwzrfeavsyxobz`  
**Deployment Status:** `BLOCKED — PROJECT OWNER ACTION REQUIRED`

---

## 1. Staging Project & Tooling Discovery

| Check | Result |
| :--- | :--- |
| **Target Project Ref (`.env.local`)** | `eppddahwzrfeavsyxobz` (Staging only; no production credentials present) |
| **Configured Env Keys** | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL` |
| **Live Public Schema** | **0 tables exist** (`brands`, `products`, `product_variants`, `orders`, `order_items`, `customers`, `customer_addresses`, `order_documents`, `admin_users` all return `Could not find the table 'public.<table>' in the schema cache`) |
| **Live Storage Buckets** | `product-media (public=true)`, `documents (public=true)`, `brand-assets (public=true)` |
| **Supabase CLI / `psql` Access** | `psql` not installed; `SUPABASE_DB_URL` not set; `supabase link --project-ref eppddahwzrfeavsyxobz` failed because the local CLI token belongs to a different Supabase organisation (`TravioGPS`) |

---

## 2. Migration Manifest (`schema.sql` + `0001`–`0016`)

| Migration | Purpose | Dependencies | Destructive? | Status |
| :--- | :--- | :--- | :--- | :--- |
| `schema.sql` | Base `brands`, `categories`, `products`, `inquiries` | None | No | Audited (`apply_all.sql` L1–58) |
| `0001` | Admin RBAC, MFA policy, immutable `audit_logs`, `admin_notifications` | `schema.sql` | No | Audited (`apply_all.sql`) |
| `0002` | Seed 8 system roles & 31 granular permissions | `0001` | No | Audited (`apply_all.sql`) |
| `0003` | Catalogue extensions, variants, media, docs, relations | `schema.sql`, `0001` | No | Audited (`apply_all.sql`) |
| `0004` | Multi-location inventory ledger, stocktakes, suppliers, POs | `0001`, `0003` | No | Audited (`apply_all.sql`) |
| `0005` | Stock bucket `CHECK`, idempotent RPCs, orders, payments, fulfilment, returns | `0004` | No | Audited (`apply_all.sql`) |
| `0006` | `reserve_order_stock()`, `release_expired_order_reservations()`, tax/shipping, refunds, CRM | `0005` | No | Audited (`apply_all.sql`) |
| `0007` | Leads pipeline, tasks, communications, consents, privacy requests | `0006` | No | Audited (`apply_all.sql`) |
| `0008` | CMS pages, revisions, navigation, SEO metadata, redirects | `0001`, `0003`, `0007` | No | Audited (`apply_all.sql`) |
| `0009` | CRM protection, CMS blocks/scheduling, SEO audits, discounts, campaigns | `0007`, `0008` | No | Audited (`apply_all.sql`) |
| `0010` | Unverified enquiry vs verified customer split, marketing automations | `0009` | No | Audited (`apply_all.sql`) |
| `0011` | Discount lifecycle (`reserved`/`redeemed`/`released`), automation queue, reports | `0010` | No | Audited (`apply_all.sql`) |
| `0012` | `SET search_path = ''` on 9 functions, `integrations`, `webhook_events` | `0001`–`0011` | No | Audited (`apply_all.sql`) |
| `0013` | `SET search_path = ''` & `service_role` grants on inventory/order/discount RPCs | `0012` | No | Audited (`apply_all.sql`) |
| `0014` | Drop superseded `redeem_discount_atomic()`, harden `auth_aal` & triggers | `0013` | No (drops superseded fn only) | Audited (`apply_all.sql`) |
| `0015` | Column-level cost-price `REVOKE`/`GRANT`, `customer-documents` private bucket, `order_documents` | `0001`–`0014` | No | Audited (`apply_all.sql`) |
| `0016` | `customers.auth_user_id`, `customer_addresses`, `order_fulfilments` tracking, `current_customer_id()`, customer RLS | `0001`–`0015` | No (rollback SQL is commented) | Audited (`apply_all.sql`) |

---

## 3. Exact Project-Owner Deployment Instructions

1. Log in to the **Supabase Dashboard** using the account that owns staging project **`eppddahwzrfeavsyxobz`**.
2. Confirm the project URL/ref in the browser header is **`eppddahwzrfeavsyxobz`** (never production).
3. Open **SQL Editor** → **New Query**.
4. Copy the complete contents of **`supabase/apply_all.sql`** (covering `schema.sql` + `0001`–`0016`) and paste into the editor.
5. Click **Run**. Expected result: `Success. No rows returned` (or notices for `on conflict do nothing`).
6. If any error occurs, stop and capture the exact SQL line/error message before re-running.
7. Enable **Confirm email** under **Authentication → Providers → Email**.
8. Run the verification queries in `PEAK_DATABASE_LIVE_ACCEPTANCE_002B.md`.
