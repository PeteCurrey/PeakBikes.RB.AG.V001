-- Migration 0019: Peak Club Plus Subscription Infrastructure, Billing & Entitlements
-- Depends on: 202612210001 through 202612210018
-- Do NOT apply directly to production without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Customer Stripe Account Mapping (Reuse public.customers)
-- ============================================================================

alter table public.customers
  add column if not exists stripe_customer_id text;

create unique index if not exists idx_customers_stripe_customer_id
  on public.customers (stripe_customer_id)
  where stripe_customer_id is not null;

-- ============================================================================
-- PART B: Membership Plans (Configurable Pricing — No Hardcoded Live IDs)
-- ============================================================================

create table if not exists public.membership_plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  tier text not null default 'plus' check (tier in ('free', 'plus')),
  billing_interval text not null check (billing_interval in ('month', 'year')),
  price_gbp numeric(10,2) not null check (price_gbp >= 0),
  vat_rate numeric(5,4) not null default 0.2000 check (vat_rate >= 0 and vat_rate <= 1),
  currency text not null default 'gbp',
  stripe_product_id text,
  stripe_price_id text,
  is_active boolean not null default true,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.membership_plans (slug, name, tier, billing_interval, price_gbp, vat_rate, currency, is_active, is_public)
values
  ('peak_club_plus_monthly', 'Peak Club Plus — Monthly', 'plus', 'month', 7.99, 0.2000, 'gbp', true, false),
  ('peak_club_plus_annual', 'Peak Club Plus — Annual', 'plus', 'year', 79.00, 0.2000, 'gbp', true, false)
on conflict (slug) do nothing;

-- ============================================================================
-- PART C: Customer Subscriptions (One Active Paid Subscription Per Customer)
-- ============================================================================

create table if not exists public.customer_subscriptions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  plan_id uuid not null references public.membership_plans(id),
  stripe_customer_id text,
  stripe_subscription_id text unique,
  stripe_checkout_session_id text unique,
  idempotency_key text unique,
  status text not null
    check (status in ('incomplete', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'expired')),
  billing_interval text not null check (billing_interval in ('month', 'year')),
  gross_amount_gbp numeric(10,2) not null,
  vat_amount_gbp numeric(10,2) not null default 0,
  net_amount_gbp numeric(10,2) not null default 0,
  currency text not null default 'gbp',
  current_period_start timestamptz,
  current_period_end timestamptz,
  grace_period_ends_at timestamptz,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  ended_at timestamptz,
  cooling_off_ends_at timestamptz,
  pre_contract_accepted_at timestamptz,
  last_stripe_event_created_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customer_subscriptions_customer
  on public.customer_subscriptions (customer_id, created_at desc);

create index if not exists idx_customer_subscriptions_status
  on public.customer_subscriptions (status, current_period_end);

-- Enforce at most one active/pending-recovery subscription per customer
create unique index if not exists idx_customer_subscriptions_one_active
  on public.customer_subscriptions (customer_id)
  where status in ('trialing', 'active', 'past_due');

-- ============================================================================
-- PART D: Subscription Lifecycle Events (Immutable History & Webhook Idempotency)
-- ============================================================================

create table if not exists public.subscription_events (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid references public.customer_subscriptions(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  stripe_event_id text unique,
  event_type text not null,
  previous_status text,
  new_status text,
  amount_gbp numeric(10,2),
  actor_type text not null default 'system'
    check (actor_type in ('customer', 'admin', 'stripe', 'system')),
  actor_id uuid,
  payload_summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_subscription_events_customer
  on public.subscription_events (customer_id, created_at desc);

create index if not exists idx_subscription_events_subscription
  on public.subscription_events (subscription_id, created_at asc);

-- ============================================================================
-- PART E: Central Entitlement Definitions (Explicit Activation State)
-- ============================================================================

create table if not exists public.membership_entitlements (
  key text primary key,
  name text not null,
  description text,
  requires_plus boolean not null default true,
  is_feature_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.membership_entitlements (key, name, description, requires_plus, is_feature_enabled)
values
  ('peak_club_plus', 'Peak Club Plus Core Membership', 'Core paid Peak Club Plus subscription status.', true, true),
  ('ai_pit_crew', 'AI Pit Crew', 'Bike-specific AI mechanical troubleshooting & compatibility assistant.', true, false),
  ('member_pricing', 'Member Pricing', 'Exclusive Peak Club Plus discounts on eligible parts and consumables.', true, false),
  ('priority_support', 'Priority Support', 'Priority triage SLA on Peak Bikes customer support tickets.', true, false),
  ('reduced_free_shipping_threshold', 'Express Member Shipping', 'Reduced free UK shipping threshold for Peak Club Plus members.', true, false),
  ('partner_service_benefits', 'Partner Workshop Benefits', 'Preferential servicing rates with approved partner workshops.', true, false)
on conflict (key) do nothing;

-- ============================================================================
-- PART F: Row Level Security (Strict Customer & Admin Isolation)
-- ============================================================================

alter table public.membership_plans enable row level security;
alter table public.customer_subscriptions enable row level security;
alter table public.subscription_events enable row level security;
alter table public.membership_entitlements enable row level security;

drop policy if exists "Read active membership_plans" on public.membership_plans;
create policy "Read active membership_plans" on public.membership_plans
  for select using (is_active = true or public.admin_has_permission('settings:read'));

drop policy if exists "Read membership_entitlements" on public.membership_entitlements;
create policy "Read membership_entitlements" on public.membership_entitlements
  for select using (true);

drop policy if exists "Admin read customer_subscriptions" on public.customer_subscriptions;
create policy "Admin read customer_subscriptions" on public.customer_subscriptions
  for select using (public.admin_has_permission('customers:read'));

drop policy if exists "Customer read own customer_subscriptions" on public.customer_subscriptions;
create policy "Customer read own customer_subscriptions" on public.customer_subscriptions
  for select using (customer_id = public.current_customer_id());

drop policy if exists "Admin read subscription_events" on public.subscription_events;
create policy "Admin read subscription_events" on public.subscription_events
  for select using (public.admin_has_permission('customers:read'));

drop policy if exists "Customer read own subscription_events" on public.subscription_events;
create policy "Customer read own subscription_events" on public.subscription_events
  for select using (customer_id = public.current_customer_id());
