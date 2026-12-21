-- Migration 0011: Discount Redemption Lifecycle, Automation Queue, CMS Scheduler Logs & Saved BI Reports
-- Depends on: 202612210010_marketing_engine_cms_seo_bi.sql
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Discount Redemption Lifecycle (reserved -> redeemed -> released)
-- ============================================================================

alter table public.discount_redemptions
  add column if not exists status text not null default 'reserved'
    check (status in ('reserved', 'redeemed', 'released')),
  add column if not exists reserved_at timestamptz not null default now(),
  add column if not exists released_at timestamptz,
  add column if not exists restore_on_refund boolean not null default false;

alter table public.discount_redemptions
  alter column redeemed_at drop not null,
  alter column redeemed_at drop default;

-- 1. Reserve discount atomically during checkout
create or replace function public.reserve_discount_atomic(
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

  if exists (
    select 1 from public.discount_redemptions
    where discount_id = p_discount_id and order_id = p_order_id
  ) then
    return v_disc;
  end if;

  if v_disc.max_uses is not null and v_disc.uses_count >= v_disc.max_uses then
    raise exception 'Discount usage limit reached';
  end if;

  if v_disc.per_customer_limit is not null then
    select count(*) into v_cust_uses
    from public.discount_redemptions
    where discount_id = p_discount_id
      and customer_email = v_email
      and status in ('reserved', 'redeemed');
    if v_cust_uses >= v_disc.per_customer_limit then
      raise exception 'Per-customer discount limit reached';
    end if;
  end if;

  insert into public.discount_redemptions (
    discount_id, order_id, customer_email, discount_amount_gbp, status, reserved_at
  ) values (
    p_discount_id, p_order_id, v_email, p_discount_amount_gbp, 'reserved', now()
  );

  update public.discounts
  set uses_count = uses_count + 1, updated_at = now()
  where id = p_discount_id
  returning * into v_disc;

  return v_disc;
end;
$$;

-- 2. Confirm discount redemption after payment webhook succeeds (idempotent)
create or replace function public.confirm_discount_redemption(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.discount_redemptions
  set status = 'redeemed', redeemed_at = coalesce(redeemed_at, now())
  where order_id = p_order_id
    and status = 'reserved';
end;
$$;

-- 3. Release reserved discount on failed payment / expiry / cancellation (idempotent)
create or replace function public.release_discount_reservation(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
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

-- Update expiry processor to also release discount reservations
create or replace function public.release_expired_order_reservations(p_limit int default 100)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
  v_item record;
  v_released_count int := 0;
begin
  for v_order in
    select id
    from public.orders
    where status = 'pending_payment'
      and payment_status in ('unpaid', 'failed')
      and reservation_expires_at is not null
      and reservation_expires_at < now()
    order by reservation_expires_at asc
    limit p_limit
    for update skip locked
  loop
    for v_item in
      select variant_id, location_id, qty_ordered
      from public.order_items
      where order_id = v_order.id
        and variant_id is not null
        and location_id is not null
      order by variant_id, location_id
    loop
      perform public.release_variant_stock(
        v_item.variant_id,
        v_item.location_id,
        v_item.qty_ordered,
        v_order.id::text,
        null,
        'system',
        'expire:' || v_order.id::text || ':' || v_item.variant_id::text
      );
    end loop;

    perform public.release_discount_reservation(v_order.id);

    update public.orders
    set
      status = 'cancelled',
      cancellation_reason = 'reservation_expired',
      cancelled_at = now(),
      updated_at = now()
    where id = v_order.id;

    v_released_count := v_released_count + 1;
  end loop;

  return v_released_count;
end;
$$;

revoke all on function public.reserve_discount_atomic(uuid, uuid, text, numeric) from public, anon, authenticated;
grant execute on function public.reserve_discount_atomic(uuid, uuid, text, numeric) to service_role;

revoke all on function public.confirm_discount_redemption(uuid) from public, anon, authenticated;
grant execute on function public.confirm_discount_redemption(uuid) to service_role;

revoke all on function public.release_discount_reservation(uuid) from public, anon, authenticated;
grant execute on function public.release_discount_reservation(uuid) to service_role;

-- ============================================================================
-- PART B: CMS Scheduled Execution Logs & Marketing Automation Queue
-- ============================================================================

create table if not exists public.cms_scheduled_jobs (
  id uuid primary key default gen_random_uuid(),
  run_at timestamptz not null default now(),
  published_count int not null default 0,
  status text not null check (status in ('succeeded', 'failed')),
  error_message text,
  retried_from_id uuid references public.cms_scheduled_jobs(id) on delete set null
);

create table if not exists public.automation_queue (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text unique not null,
  trigger_type text not null,
  customer_id uuid references public.customers(id) on delete set null,
  recipient_email text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (
    status in ('pending', 'processing', 'sent', 'skipped_no_consent', 'failed')
  ),
  attempts int not null default 0,
  max_attempts int not null default 3,
  next_retry_at timestamptz not null default now(),
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_automation_queue_pending
  on public.automation_queue (status, next_retry_at)
  where status in ('pending', 'failed');

-- ============================================================================
-- PART C: Saved BI Report Configurations (PROMPT 008)
-- ============================================================================

create table if not exists public.saved_reports (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  report_type text not null check (
    report_type in ('executive', 'sales', 'products', 'inventory', 'customers', 'marketing', 'seo')
  ),
  filters_json jsonb not null default '{}'::jsonb,
  created_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- RLS
alter table public.cms_scheduled_jobs enable row level security;
alter table public.automation_queue enable row level security;
alter table public.saved_reports enable row level security;

create policy "Admin read cms_scheduled_jobs" on public.cms_scheduled_jobs
  for select using (public.admin_has_permission('cms:read'));

create policy "Admin read automation_queue" on public.automation_queue
  for select using (public.admin_has_permission('marketing:read'));

create policy "Admin read saved_reports" on public.saved_reports
  for select using (public.admin_has_permission('analytics:read'));
