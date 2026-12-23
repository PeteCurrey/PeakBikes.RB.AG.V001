# Peak Bikes — Staging Security Verification 001B

**Document ID:** `PEAK_STAGING_SECURITY_VERIFICATION_001B`  
**Target Staging Project:** `eppddahwzrfeavsyxobz`

---

## 1. Verification Status Summary

| Security Control | Local / Unit Verification | Live Staging DB Verification |
| :--- | :--- | :--- |
| **Stripe Webhook Cryptographic Verification** | **PASS** (6 tests in `security-001a.test.ts` using `stripe.webhooks.generateTestHeaderString()`) | Pending `STRIPE_WEBHOOK_SECRET` + `stripe listen` in staging |
| **Wholesale Cost-Price Isolation (`0015`)** | **PASS** (RBAC unit tests + projection audit of `catalogue.ts`) | **Blocked** — `0001`–`0015` not yet applied to `eppddahwzrfeavsyxobz` |
| **Private `customer-documents` Bucket & Signed URLs (`0015`)** | **PASS** (MIME/size/path traversal & cross-customer ownership tests) | **Blocked** — `customer-documents` bucket not yet provisioned on `eppddahwzrfeavsyxobz` |
| **`SECURITY DEFINER` `search_path = ''` Hardening (`0012`–`0014`)** | **PASS** (SQL static audit across `0012`–`0014` & `apply_all.sql`) | **Blocked** — functions not yet created in `eppddahwzrfeavsyxobz` |
| **Admin RBAC & MFA (`aal2`) Enforcement** | **PASS** (`permissions.test.ts` + `auth.ts` audit) | **Blocked** — `admin_users` not yet created in `eppddahwzrfeavsyxobz` |

---

## 2. Post-Bootstrap Staging Verification SQL (Run Immediately After `apply_all.sql`)

Run these queries in the Supabase SQL Editor (or via `psql`) on `eppddahwzrfeavsyxobz` to externally verify Directive 001B:

```sql
-- 1. Verify all 15 migrations' core tables exist
select table_name from information_schema.tables
where table_schema = 'public'
order by table_name;

-- 2. Verify private customer-documents bucket is NOT public
select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
where id in ('product-media', 'documents', 'brand-assets', 'customer-documents');

-- 3. Verify anon & authenticated CANNOT select cost_price_gbp or unit_cost_gbp
select grantee, table_name, column_name, privilege_type
from information_schema.column_privileges
where table_schema = 'public'
  and table_name in ('product_variants', 'order_items')
  and column_name in ('cost_price_gbp', 'unit_cost_gbp')
  and grantee in ('anon', 'authenticated');
-- Expected: 0 rows returned!

-- 4. Verify all SECURITY DEFINER functions have search_path=''
select p.proname, p.prosecdef, p.proconfig
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prosecdef = true;
```
