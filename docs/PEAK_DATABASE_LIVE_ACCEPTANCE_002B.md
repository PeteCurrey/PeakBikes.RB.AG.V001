# Peak Bikes — Database Live Acceptance 002B

**Document ID:** `PEAK_DATABASE_LIVE_ACCEPTANCE_002B`  
**Target Staging Project:** `eppddahwzrfeavsyxobz`  
**Status:** `BLOCKED — PROJECT OWNER ACTION REQUIRED`

---

## 1. Current Live Schema Inventory
Live inspection via `SUPABASE_SERVICE_ROLE_KEY` on `eppddahwzrfeavsyxobz` confirmed:
- **Public Tables Present:** `0` (`brands`, `products`, `product_variants`, `orders`, `order_items`, `customers`, `customer_addresses`, `order_documents`, `admin_users` are all missing).
- **Storage Buckets Present:** `product-media (public=true)`, `documents (public=true)`, `brand-assets (public=true)`. `customer-documents (public=false)` is not yet created.

## 2. Post-Deployment Verification Queries (Run After `apply_all.sql`)
```sql
-- 1. Confirm all expected public tables exist
select table_name from information_schema.tables
where table_schema = 'public' order by table_name;

-- 2. Confirm RLS is enabled on all customer-accessible tables
select relname as table_name, relrowsecurity as rls_enabled
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and relname in (
    'customers', 'customer_addresses', 'orders', 'order_items',
    'order_fulfilments', 'order_fulfilment_items', 'order_documents',
    'customer_consents', 'customer_privacy_requests'
  );

-- 3. Confirm current_customer_id() and SECURITY DEFINER search_path=''
select p.proname, p.prosecdef, p.proconfig
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prosecdef = true
order by p.proname;

-- 4. Confirm customer-documents bucket is private
select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets where id = 'customer-documents';
```
