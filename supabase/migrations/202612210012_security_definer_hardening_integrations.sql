-- Migration 0012: SECURITY DEFINER Hardening (SET search_path = ''), Integrations & Webhooks (PROMPT 009)
-- Depends on: 202612210001 through 202612210011
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Harden SECURITY DEFINER functions with SET search_path = ''
-- ============================================================================

create or replace function public.admin_requires_mfa(target_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select u.mfa_required_override from public.admin_users u where u.id = target_uid),
    exists (
      select 1
      from public.admin_user_roles aur
      join public.roles r on r.id = aur.role_id
      where aur.admin_user_id = target_uid
        and r.mfa_required = true
    ),
    false
  );
$$;

create or replace function public.is_verified_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users u
    where u.id = auth.uid()
      and u.is_active = true
      and (
        not public.admin_requires_mfa(u.id)
        or coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      )
  );
$$;

create or replace function public.admin_has_permission(perm_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_verified_admin()
    and exists (
      select 1
      from public.admin_user_roles aur
      join public.role_permissions rp on rp.role_id = aur.role_id
      join public.permissions p on p.id = rp.permission_id
      where aur.admin_user_id = auth.uid()
        and p.key = perm_key
    );
$$;

create or replace function public.link_unverified_enquiry_customer(
  p_email text,
  p_first_name text default null,
  p_last_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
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

create or replace function public.upsert_verified_customer(
  p_email text,
  p_first_name text default null,
  p_last_name text default null,
  p_phone text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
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

create or replace function public.process_scheduled_cms_publications()
returns int
language plpgsql
security definer
set search_path = ''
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

create or replace function public.confirm_discount_redemption(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.discount_redemptions
  set status = 'redeemed', redeemed_at = coalesce(redeemed_at, now())
  where order_id = p_order_id
    and status = 'reserved';
end;
$$;

create or replace function public.release_discount_reservation(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_red record;
begin
  for v_red in
    select id, discount_id
    from public.discount_redemptions
    where order_id = p_order_id
      and status = 'reserved'
    for update
  loop
    update public.discount_redemptions
    set status = 'released', released_at = now()
    where id = v_red.id;

    update public.discounts
    set uses_count = greatest(0, uses_count - 1), updated_at = now()
    where id = v_red.discount_id;
  end loop;
end;
$$;

-- Safe multi-worker job claiming for automation_queue
create or replace function public.claim_pending_automations(p_limit int default 50)
returns setof public.automation_queue
language sql
security definer
set search_path = ''
as $$
  with claimed as (
    select id
    from public.automation_queue
    where status in ('pending', 'failed')
      and next_retry_at <= now()
      and attempts < max_attempts
    order by next_retry_at asc
    limit p_limit
    for update skip locked
  )
  update public.automation_queue q
  set status = 'processing', updated_at = now()
  from claimed
  where q.id = claimed.id
  returning q.*;
$$;

revoke all on function public.claim_pending_automations(int) from public, anon, authenticated;
grant execute on function public.claim_pending_automations(int) to service_role;

-- ============================================================================
-- PART B: PROMPT 009 Integrations Registry & Webhook Event Reliability
-- ============================================================================

create table if not exists public.integrations (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  category text not null check (
    category in ('payments', 'communications', 'google', 'shipping', 'product_data', 'marketing')
  ),
  name text not null,
  status text not null default 'awaiting_credentials' check (
    status in ('connected', 'awaiting_credentials', 'error', 'disabled')
  ),
  required_env_vars text[] not null default '{}',
  config_json jsonb not null default '{}'::jsonb,
  last_synced_at timestamptz,
  last_error text,
  updated_by uuid references public.admin_users(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.integrations (key, category, name, status, required_env_vars) values
  ('stripe', 'payments', 'Stripe Payments & Refunds', 'awaiting_credentials', '{STRIPE_SECRET_KEY,NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,STRIPE_WEBHOOK_SECRET}'),
  ('resend', 'communications', 'Resend Transactional Email', 'awaiting_credentials', '{RESEND_API_KEY}'),
  ('newsletter', 'communications', 'Newsletter & Subscriber Sync', 'awaiting_credentials', '{RESEND_API_KEY}'),
  ('google_search_console', 'google', 'Google Search Console', 'awaiting_credentials', '{GOOGLE_GSC_CLIENT_EMAIL,GOOGLE_GSC_PRIVATE_KEY}'),
  ('google_analytics_4', 'google', 'Google Analytics 4', 'awaiting_credentials', '{NEXT_PUBLIC_GA_MEASUREMENT_ID}'),
  ('google_merchant_center', 'google', 'Google Merchant Center', 'awaiting_credentials', '{GOOGLE_MERCHANT_ID}'),
  ('pagespeed_insights', 'google', 'PageSpeed Insights API', 'awaiting_credentials', '{GOOGLE_PAGESPEED_API_KEY}'),
  ('shipping_carrier', 'shipping', 'UK Carrier & Label API (DPD / Royal Mail)', 'awaiting_credentials', '{CARRIER_API_KEY}'),
  ('product_csv_gtin', 'product_data', 'CSV Import / Export & Barcode GTIN', 'connected', '{}'),
  ('supplier_feeds', 'product_data', 'Supplier Product Feeds', 'awaiting_credentials', '{SUPPLIER_FEED_URL}'),
  ('ad_conversion_tracking', 'marketing', 'Advertising Conversion Tracking', 'awaiting_credentials', '{META_PIXEL_ID,GOOGLE_ADS_ID}')
on conflict (key) do nothing;

create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  event_type text not null,
  signature_verified boolean not null default false,
  status text not null default 'received' check (status in ('received', 'processed', 'duplicate', 'failed')),
  attempts int not null default 1,
  last_error text,
  payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, event_id)
);

create index if not exists idx_webhook_events_created on public.webhook_events (created_at desc);

-- RLS
alter table public.integrations enable row level security;
alter table public.webhook_events enable row level security;

create policy "Admin read integrations" on public.integrations
  for select using (public.admin_has_permission('settings:read'));

create policy "Admin read webhook_events" on public.webhook_events
  for select using (public.admin_has_permission('settings:read'));
