-- Migration 0015: Security Remediation 001A (Cost-Price Isolation & Private Document Storage)
-- Depends on: 202612210001 through 202612210014
-- Do NOT apply directly to production without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Wholesale Cost-Price Column Isolation
-- Prevents anon and authenticated roles from querying cost_price_gbp or
-- unit_cost_gbp via PostgREST/RLS while preserving public catalogue reads and
-- service_role / verified admin RBAC access.
-- ============================================================================

revoke select on public.product_variants from anon, authenticated;
grant select (
  id,
  product_id,
  sku,
  barcode_gtin,
  title,
  option_values,
  price_gbp,
  compare_at_gbp,
  weight_grams,
  shipping_class,
  stock_count,
  is_active,
  sort_order,
  created_at,
  updated_at
) on public.product_variants to anon, authenticated;

revoke select on public.order_items from anon, authenticated;
grant select (
  id,
  order_id,
  product_id,
  variant_id,
  location_id,
  product_name,
  variant_title,
  sku,
  unit_price_gbp,
  tax_rate,
  vat_amount_gbp,
  discount_amount_gbp,
  line_total_gbp,
  qty_ordered,
  qty_fulfilled,
  qty_returned
) on public.order_items to authenticated;

-- Defence-in-depth: ensure supplier/PO cost tables are never readable by anon
revoke all on public.supplier_products from anon;
revoke all on public.supplier_cost_history from anon;
revoke all on public.purchase_order_items from anon;

-- ============================================================================
-- PART B: Private Customer Document Storage & Order Documents Registry
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'customer-documents',
  'customer-documents',
  false,
  10485760,
  array['application/pdf', 'image/png', 'image/jpeg']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = array['application/pdf', 'image/png', 'image/jpeg'];

create table if not exists public.order_documents (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  doc_type text not null check (doc_type in ('invoice', 'receipt', 'credit_note', 'warranty_certificate')),
  storage_bucket text not null default 'customer-documents' check (storage_bucket = 'customer-documents'),
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null default 'application/pdf',
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 10485760),
  uploaded_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_documents_order on public.order_documents (order_id);
create index if not exists idx_order_documents_customer on public.order_documents (customer_id);

alter table public.order_documents enable row level security;

create policy "Admin read order_documents" on public.order_documents
  for select using (public.admin_has_permission('orders:read'));

-- Storage RLS: zero public/anon access to customer-documents; admin read only
-- (Customer ownership RLS will be added alongside customers.auth_user_id in CD002)
drop policy if exists "Admin read customer-documents" on storage.objects;
create policy "Admin read customer-documents" on storage.objects
  for select
  using (
    bucket_id = 'customer-documents'
    and public.admin_has_permission('orders:read')
  );
