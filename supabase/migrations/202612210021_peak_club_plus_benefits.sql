-- Migration 0021: Peak Club Plus Commercial Benefits (Member Pricing, Enhanced Delivery, Priority Support)
-- Depends on: 202612210001 through 202612210020
-- Do NOT apply directly to production without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Extend Central Entitlements with Independently Controllable Keys
-- ============================================================================

insert into public.membership_entitlements (key, name, description, requires_plus, is_feature_enabled)
values
  ('member_product_pricing', 'Member Product Pricing', 'Preferential member pricing on eligible products with margin protection.', true, false),
  ('enhanced_delivery', 'Enhanced Delivery', 'Reduced free-delivery threshold on eligible Peak Club Plus orders.', true, false),
  ('priority_support', 'Priority Support', 'Priority support routing and internal response targets for Peak Club Plus.', true, false)
on conflict (key) do nothing;

-- ============================================================================
-- PART B: Configurable Member Pricing Rules (With Margin Floor)
-- ============================================================================

create table if not exists public.member_pricing_rules (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  scope text not null default 'all' check (scope in ('all', 'product', 'category', 'brand')),
  target_ids uuid[] not null default '{}',
  excluded_product_ids uuid[] not null default '{}',
  excluded_category_ids uuid[] not null default '{}',
  excluded_brand_ids uuid[] not null default '{}',
  discount_type text not null default 'percentage' check (discount_type in ('percentage', 'fixed_gbp')),
  discount_value numeric(10,2) not null default 5.00 check (discount_value >= 0),
  max_discount_gbp numeric(10,2) check (max_discount_gbp is null or max_discount_gbp >= 0),
  min_margin_pct numeric(5,2) not null default 15.00 check (min_margin_pct >= 0 and min_margin_pct <= 100),
  allow_missing_cost boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default false,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.member_pricing_rules (
  name, scope, discount_type, discount_value, max_discount_gbp, min_margin_pct, allow_missing_cost, is_active
)
select
  'Default Peak Club Plus 5% Member Pricing (Inactive Draft)',
  'all',
  'percentage',
  5.00,
  50.00,
  15.00,
  false,
  false
where not exists (select 1 from public.member_pricing_rules);

-- ============================================================================
-- PART C: Configurable Member Delivery Policies
-- ============================================================================

create table if not exists public.member_delivery_policies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  standard_free_threshold_gbp numeric(10,2) not null default 50.00 check (standard_free_threshold_gbp >= 0),
  plus_free_threshold_gbp numeric(10,2) not null default 25.00 check (plus_free_threshold_gbp >= 0),
  base_shipping_gbp numeric(10,2) not null default 4.99 check (base_shipping_gbp >= 0),
  max_subsidy_gbp numeric(10,2) check (max_subsidy_gbp is null or max_subsidy_gbp >= 0),
  eligible_shipping_methods text[] not null default array['standard'],
  excluded_shipping_classes text[] not null default array['oversized', 'bike_freight', 'specialist'],
  excluded_product_ids uuid[] not null default '{}',
  excluded_category_ids uuid[] not null default '{}',
  excluded_postcodes text[] not null default '{}',
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default false,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.member_delivery_policies (
  name, standard_free_threshold_gbp, plus_free_threshold_gbp, base_shipping_gbp, max_subsidy_gbp, is_active
)
select
  'Default Peak Club Plus Delivery Policy (Inactive Draft)',
  50.00,
  25.00,
  4.99,
  4.99,
  false
where not exists (select 1 from public.member_delivery_policies);

-- ============================================================================
-- PART D: Priority Customer Support Extensions & SLA Config
-- ============================================================================

alter table public.support_tickets
  add column if not exists membership_tier text not null default 'free' check (membership_tier in ('free', 'plus')),
  add column if not exists is_priority_club boolean not null default false,
  add column if not exists first_responded_at timestamptz,
  add column if not exists resolved_at timestamptz,
  add column if not exists sla_target_hours integer,
  add column if not exists sla_met boolean;

create index if not exists idx_support_tickets_priority_club
  on public.support_tickets (is_priority_club, status, created_at desc);

create table if not exists public.support_sla_config (
  id uuid primary key default gen_random_uuid(),
  membership_tier text not null unique check (membership_tier in ('free', 'plus')),
  first_response_target_hours integer not null check (first_response_target_hours > 0),
  resolution_target_hours integer not null check (resolution_target_hours > 0),
  is_active boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.support_sla_config (membership_tier, first_response_target_hours, resolution_target_hours, is_active)
values
  ('free', 48, 120, false),
  ('plus', 12, 48, false)
on conflict (membership_tier) do nothing;

-- ============================================================================
-- PART E: Benefit Usage Ledger (Reporting & Audit)
-- ============================================================================

create table if not exists public.member_benefit_usages (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  subscription_id uuid references public.customer_subscriptions(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  ticket_id uuid references public.support_tickets(id) on delete set null,
  benefit_key text not null check (benefit_key in ('member_product_pricing', 'enhanced_delivery', 'priority_support')),
  discount_gbp numeric(10,2) not null default 0,
  shipping_subsidy_gbp numeric(10,2) not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_member_benefit_usages_customer
  on public.member_benefit_usages (customer_id, created_at desc);

create index if not exists idx_member_benefit_usages_benefit
  on public.member_benefit_usages (benefit_key, created_at desc);

-- ============================================================================
-- PART F: Row Level Security Policies
-- ============================================================================

alter table public.member_pricing_rules enable row level security;
alter table public.member_delivery_policies enable row level security;
alter table public.support_sla_config enable row level security;
alter table public.member_benefit_usages enable row level security;

drop policy if exists "Admin read member_pricing_rules" on public.member_pricing_rules;
create policy "Admin read member_pricing_rules" on public.member_pricing_rules
  for select using (public.admin_has_permission('marketing:read') or public.admin_has_permission('settings:read'));

drop policy if exists "Admin read member_delivery_policies" on public.member_delivery_policies;
create policy "Admin read member_delivery_policies" on public.member_delivery_policies
  for select using (public.admin_has_permission('settings:read'));

drop policy if exists "Admin read support_sla_config" on public.support_sla_config;
create policy "Admin read support_sla_config" on public.support_sla_config
  for select using (public.admin_has_permission('leads:read') or public.admin_has_permission('settings:read'));

drop policy if exists "Admin read member_benefit_usages" on public.member_benefit_usages;
create policy "Admin read member_benefit_usages" on public.member_benefit_usages
  for select using (public.admin_has_permission('customers:read') or public.admin_has_permission('analytics:read'));

drop policy if exists "Customer read own member_benefit_usages" on public.member_benefit_usages;
create policy "Customer read own member_benefit_usages" on public.member_benefit_usages
  for select using (customer_id = public.current_customer_id());
