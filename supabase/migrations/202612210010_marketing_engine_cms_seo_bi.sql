-- Migration 0010: CRM Function Split, Atomic Marketing Engine & Scheduled CMS (PROMPT 007/008)
-- Depends on: 202612210009_crm_protection_cms_seo_marketing.sql
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: CRM Security — Separate Unverified Enquiry Linking from Verified Updates
-- ============================================================================

drop function if exists public.upsert_customer_safe(text, text, text, text, boolean);

-- Unauthenticated enquiry linker: NEVER accepts a verified flag and NEVER overwrites existing PII
create or replace function public.link_unverified_enquiry_customer(
  p_email text,
  p_first_name text default null,
  p_last_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(p_email));
  v_id uuid;
begin
  select id into v_id from public.customers where email = v_email;
  if found then
    return v_id;
  end if;

  insert into public.customers (email, first_name, last_name, marketing_opt_in)
  values (v_email, p_first_name, p_last_name, false)
  on conflict (email) do nothing
  returning id into v_id;

  if v_id is null then
    select id into v_id from public.customers where email = v_email;
  end if;

  return v_id;
end;
$$;

-- Verified customer upsert: strictly for authenticated/admin/checkout server contexts
create or replace function public.upsert_verified_customer(
  p_email text,
  p_first_name text default null,
  p_last_name text default null,
  p_phone text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(p_email));
  v_id uuid;
begin
  insert into public.customers (email, first_name, last_name, phone)
  values (v_email, p_first_name, p_last_name, p_phone)
  on conflict (email) do update set
    first_name = coalesce(excluded.first_name, public.customers.first_name),
    last_name = coalesce(excluded.last_name, public.customers.last_name),
    phone = coalesce(excluded.phone, public.customers.phone),
    updated_at = now()
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.link_unverified_enquiry_customer(text, text, text) from public, anon, authenticated;
grant execute on function public.link_unverified_enquiry_customer(text, text, text) to service_role;

revoke all on function public.upsert_verified_customer(text, text, text, text) from public, anon, authenticated;
grant execute on function public.upsert_verified_customer(text, text, text, text) to service_role;

-- ============================================================================
-- PART B: Scheduled CMS Publishing Helper
-- ============================================================================

create or replace function public.process_scheduled_cms_publications()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
begin
  update public.cms_pages
  set status = 'published', published_at = now(), updated_at = now()
  where status = 'scheduled'
    and scheduled_publish_at is not null
    and scheduled_publish_at <= now();

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.process_scheduled_cms_publications() from public, anon, authenticated;
grant execute on function public.process_scheduled_cms_publications() to service_role;

-- ============================================================================
-- PART C: PROMPT 007 Complete Marketing Engine
-- ============================================================================

alter table public.discounts
  drop constraint if exists discounts_discount_type_check;

alter table public.discounts
  add constraint discounts_discount_type_check
  check (discount_type in ('percentage', 'fixed_gbp', 'free_shipping', 'multi_buy', 'bundle'));

alter table public.discounts
  add column if not exists scope text not null default 'basket'
    check (scope in ('basket', 'product', 'brand', 'category', 'customer_voucher')),
  add column if not exists target_ids text[] not null default '{}',
  add column if not exists excluded_product_ids text[] not null default '{}',
  add column if not exists excluded_category_ids text[] not null default '{}',
  add column if not exists per_customer_limit int check (per_customer_limit is null or per_customer_limit > 0),
  add column if not exists is_stackable boolean not null default false,
  add column if not exists customer_segment text not null default 'all'
    check (customer_segment in ('all', 'first_time', 'repeat', 'high_value', 'specific_customer')),
  add column if not exists allowed_customer_emails text[] not null default '{}',
  add column if not exists bundle_config jsonb not null default '{}'::jsonb;

create table if not exists public.discount_redemptions (
  id uuid primary key default gen_random_uuid(),
  discount_id uuid not null references public.discounts(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  customer_email text not null,
  discount_amount_gbp numeric(10, 2) not null check (discount_amount_gbp >= 0),
  redeemed_at timestamptz not null default now(),
  unique (discount_id, order_id)
);

-- Transactional atomic discount redemption (prevents concurrent over-redemption)
create or replace function public.redeem_discount_atomic(
  p_discount_id uuid,
  p_order_id uuid,
  p_customer_email text,
  p_discount_amount_gbp numeric
)
returns public.discounts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_disc public.discounts;
  v_email text := lower(trim(p_customer_email));
  v_cust_uses int;
begin
  select * into v_disc
  from public.discounts
  where id = p_discount_id
  for update;

  if not found or not v_disc.is_active then
    raise exception 'Discount code is not active';
  end if;

  if v_disc.starts_at is not null and v_disc.starts_at > now() then
    raise exception 'Discount code is not yet active';
  end if;

  if v_disc.ends_at is not null and v_disc.ends_at < now() then
    raise exception 'Discount code has expired';
  end if;

  if exists (select 1 from public.discount_redemptions where discount_id = p_discount_id and order_id = p_order_id) then
    return v_disc;
  end if;

  if v_disc.max_uses is not null and v_disc.uses_count >= v_disc.max_uses then
    raise exception 'Discount usage limit reached';
  end if;

  if v_disc.per_customer_limit is not null then
    select count(*) into v_cust_uses
    from public.discount_redemptions
    where discount_id = p_discount_id and customer_email = v_email;
    if v_cust_uses >= v_disc.per_customer_limit then
      raise exception 'Per-customer discount limit reached';
    end if;
  end if;

  insert into public.discount_redemptions (discount_id, order_id, customer_email, discount_amount_gbp)
  values (p_discount_id, p_order_id, v_email, p_discount_amount_gbp);

  update public.discounts
  set uses_count = uses_count + 1, updated_at = now()
  where id = p_discount_id
  returning * into v_disc;

  return v_disc;
end;
$$;

revoke all on function public.redeem_discount_atomic(uuid, uuid, text, numeric) from public, anon, authenticated;
grant execute on function public.redeem_discount_atomic(uuid, uuid, text, numeric) to service_role;

alter table public.campaigns
  add column if not exists landing_page_id uuid references public.cms_pages(id) on delete set null,
  add column if not exists product_ids text[] not null default '{}',
  add column if not exists category_ids text[] not null default '{}';

create table if not exists public.marketing_automations (
  id uuid primary key default gen_random_uuid(),
  trigger_type text not null check (
    trigger_type in (
      'abandoned_basket',
      'back_in_stock',
      'post_purchase',
      'review_request',
      'customer_reactivation',
      'promotional_campaign'
    )
  ),
  name text not null,
  is_enabled boolean not null default false,
  requires_marketing_consent boolean not null default true,
  delay_minutes int not null default 60 check (delay_minutes >= 0),
  template_subject text,
  updated_by uuid references public.admin_users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.back_in_stock_subscriptions (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  email text not null,
  customer_id uuid references public.customers(id) on delete set null,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (variant_id, email)
);

-- RLS
alter table public.discount_redemptions enable row level security;
alter table public.marketing_automations enable row level security;
alter table public.back_in_stock_subscriptions enable row level security;

create policy "Admin read discount_redemptions" on public.discount_redemptions
  for select using (public.admin_has_permission('marketing:read'));

create policy "Admin read marketing_automations" on public.marketing_automations
  for select using (public.admin_has_permission('marketing:read'));

create policy "Admin read back_in_stock" on public.back_in_stock_subscriptions
  for select using (public.admin_has_permission('marketing:read'));
