-- Phase 1: safe checkout.
-- Order creation, cancellation and payment confirmation each run in one transaction.

alter table public.orders
  add column if not exists checkout_fingerprint text,
  add column if not exists ready_to_collect_at timestamptz;

-- 1. Order numbers from a sequence. Starts above the old six-digit clock numbers.
create sequence if not exists public.order_number_seq start with 1000001;
revoke all on sequence public.order_number_seq from public, anon, authenticated;

create or replace function public.next_order_number(p_prefix text default 'PB')
returns text
language sql
security definer
set search_path = ''
as $$
  select p_prefix || '-' || nextval('public.order_number_seq')::text;
$$;

-- 2. Shared rate limiter. Keys are hashed by the application; no IP address is stored.
create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 0,
  expires_at timestamptz not null,
  primary key (key, window_start)
);
create index if not exists idx_rate_limits_expires on public.rate_limits (expires_at);
alter table public.rate_limits enable row level security;

create or replace function public.check_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_start timestamptz := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
  );
  v_hits int;
begin
  insert into public.rate_limits as r (key, window_start, hits, expires_at)
  values (p_key, v_start, 1, v_start + make_interval(secs => p_window_seconds))
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning hits into v_hits;

  if random() < 0.01 then
    delete from public.rate_limits where expires_at < now();
  end if;

  return v_hits <= p_max;
end;
$$;

-- 3. Create the order, its lines, the stock hold and the discount hold together.
--    Any failure rolls the whole thing back.
create or replace function public.create_checkout_order(
  p_order jsonb,
  p_lines jsonb,
  p_discount_id uuid default null
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
begin
  insert into public.orders (
    order_number, idempotency_key, checkout_fingerprint, customer_id,
    customer_email, customer_name, customer_phone, shipping_address, billing_address,
    status, payment_status, discount_code, subtotal_gbp, discount_total_gbp,
    shipping_total_gbp, vat_total_gbp, total_gbp, reservation_expires_at
  ) values (
    public.next_order_number('PB'),
    p_order->>'idempotency_key',
    p_order->>'checkout_fingerprint',
    (p_order->>'customer_id')::uuid,
    p_order->>'customer_email',
    p_order->>'customer_name',
    p_order->>'customer_phone',
    p_order->'shipping_address',
    p_order->'shipping_address',
    'pending_payment', 'unpaid',
    p_order->>'discount_code',
    (p_order->>'subtotal_gbp')::numeric,
    (p_order->>'discount_total_gbp')::numeric,
    (p_order->>'shipping_total_gbp')::numeric,
    (p_order->>'vat_total_gbp')::numeric,
    (p_order->>'total_gbp')::numeric,
    (p_order->>'reservation_expires_at')::timestamptz
  )
  returning * into v_order;

  insert into public.order_items (
    order_id, product_id, variant_id, location_id, product_name, variant_title, sku,
    unit_price_gbp, unit_cost_gbp, tax_rate, vat_amount_gbp, discount_amount_gbp,
    line_total_gbp, qty_ordered
  )
  select
    v_order.id, l.product_id, l.variant_id, l.location_id, l.product_name, l.variant_title, l.sku,
    l.unit_price_gbp, l.unit_cost_gbp, l.tax_rate, l.vat_amount_gbp, l.discount_amount_gbp,
    l.line_total_gbp, l.qty_ordered
  from jsonb_to_recordset(p_lines) as l(
    product_id uuid, variant_id uuid, location_id uuid, product_name text, variant_title text,
    sku text, unit_price_gbp numeric, unit_cost_gbp numeric, tax_rate numeric,
    vat_amount_gbp numeric, discount_amount_gbp numeric, line_total_gbp numeric, qty_ordered int
  );

  perform public.reserve_order_stock(
    v_order.id,
    (select jsonb_agg(jsonb_build_object(
      'variant_id', l->>'variant_id', 'location_id', l->>'location_id', 'qty', l->>'qty_ordered'
    )) from jsonb_array_elements(p_lines) as l),
    null,
    'customer'
  );

  if p_discount_id is not null then
    perform public.reserve_discount_atomic(
      p_discount_id, v_order.id, v_order.customer_email, v_order.discount_total_gbp
    );
  end if;

  return v_order;
end;
$$;

-- 4. Cancel an order that was never paid, releasing stock and discount.
--    Returns false when the order is no longer awaiting payment.
create or replace function public.cancel_unpaid_order(
  p_order_id uuid,
  p_reason text,
  p_payment_status text default 'unpaid'
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
  v_item record;
begin
  select status into v_status from public.orders where id = p_order_id for update;
  if v_status is distinct from 'pending_payment' then
    return false;
  end if;

  for v_item in
    select variant_id, location_id, sum(qty_ordered)::int as qty
    from public.order_items
    where order_id = p_order_id and variant_id is not null and location_id is not null
    group by variant_id, location_id
    order by variant_id, location_id
  loop
    perform public.release_variant_stock(
      v_item.variant_id, v_item.location_id, v_item.qty, p_order_id::text, null, 'system',
      'cancel_unpaid:' || p_order_id::text || ':' || v_item.variant_id::text
    );
  end loop;

  perform public.release_discount_reservation(p_order_id);

  update public.orders
  set status = 'cancelled', payment_status = p_payment_status, cancellation_reason = p_reason,
      cancelled_at = now(), updated_at = now()
  where id = p_order_id;

  return true;
end;
$$;

-- 5. Record a successful payment exactly once and confirm the order.
--    A payment that lands after the hold was released takes stock again if it can.
--    If it cannot, the order is flagged for a person to refund or resolve.
create or replace function public.confirm_order_payment(
  p_order_id uuid,
  p_provider text,
  p_event_id text,
  p_payment_intent_id text,
  p_amount_gbp numeric
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
  v_item record;
  v_level public.inventory_levels;
  v_ok boolean := true;
  v_outcome text;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;

  -- Stripe sends payment_intent.succeeded and checkout.session.completed for one payment.
  if not exists (
    select 1 from public.order_payments
    where order_id = p_order_id and status = 'succeeded'
      and (provider_event_id = p_event_id or payment_intent_id = p_payment_intent_id)
  ) then
    insert into public.order_payments (
      order_id, provider, provider_event_id, payment_intent_id, amount_gbp, status
    ) values (
      p_order_id, p_provider, p_event_id, p_payment_intent_id,
      coalesce(p_amount_gbp, v_order.total_gbp), 'succeeded'
    );
  end if;

  if v_order.status not in ('pending_payment', 'cancelled')
     or v_order.payment_status in ('paid', 'partially_refunded', 'refunded') then
    return 'already_recorded';
  end if;

  if v_order.status = 'pending_payment' then
    v_outcome := 'confirmed';
  else
    -- Only automatic cancellations may be undone. One made by staff must stay cancelled.
    v_ok := coalesce(v_order.cancellation_reason, '') in ('reservation_expired', 'payment_failed')
      and exists (select 1 from public.order_items where order_id = p_order_id)
      and not exists (
        select 1 from public.order_items
        where order_id = p_order_id and (variant_id is null or location_id is null)
      );

    if v_ok then
      for v_item in
        select variant_id, location_id, sum(qty_ordered)::int as qty
        from public.order_items where order_id = p_order_id
        group by variant_id, location_id order by variant_id, location_id
      loop
        select * into v_level from public.inventory_levels
        where variant_id = v_item.variant_id and location_id = v_item.location_id
        for update;
        if not found or v_level.on_hand - v_level.reserved - v_level.damaged
             - v_level.quarantined < v_item.qty then
          v_ok := false;
          exit;
        end if;
      end loop;
    end if;

    if not v_ok then
      update public.orders
      set payment_status = 'paid',
          payment_intent_id = coalesce(p_payment_intent_id, payment_intent_id),
          reconciliation_status = 'delayed_payment_after_expiry_needs_review',
          updated_at = now()
      where id = p_order_id;
      return 'needs_review';
    end if;

    for v_item in
      select variant_id, location_id, sum(qty_ordered)::int as qty
      from public.order_items where order_id = p_order_id
      group by variant_id, location_id order by variant_id, location_id
    loop
      update public.inventory_levels
      set reserved = reserved + v_item.qty, updated_at = now()
      where variant_id = v_item.variant_id and location_id = v_item.location_id
      returning * into v_level;

      insert into public.inventory_movements (
        variant_id, location_id, movement_type, bucket, qty_before, qty_change, qty_after,
        reason, reference_type, reference_id, actor_type, idempotency_key
      ) values (
        v_item.variant_id, v_item.location_id, 'order_allocation', 'reserved',
        v_level.reserved - v_item.qty, v_item.qty, v_level.reserved,
        'Payment received after hold expired', 'order', p_order_id::text, 'webhook',
        'reallocate:' || p_order_id::text || ':' || v_item.variant_id::text
      );
    end loop;

    update public.discounts d
    set uses_count = uses_count + 1, updated_at = now()
    from public.discount_redemptions r
    where r.order_id = p_order_id and r.status = 'released' and d.id = r.discount_id;

    update public.discount_redemptions
    set status = 'reserved' where order_id = p_order_id and status = 'released';

    v_outcome := 'reconciled';
  end if;

  perform public.confirm_discount_redemption(p_order_id);

  update public.orders
  set status = 'confirmed',
      payment_status = 'paid',
      payment_intent_id = coalesce(p_payment_intent_id, payment_intent_id),
      reconciliation_status = case when v_outcome = 'reconciled' then 'reconciled'
                                   else reconciliation_status end,
      cancellation_reason = null,
      cancelled_at = null,
      confirmed_at = now(),
      updated_at = now()
  where id = p_order_id;

  return v_outcome;
end;
$$;

-- 6. Email outbox. dedupe_key makes each event send once.
create table if not exists public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  dedupe_key text not null unique,
  template text not null,
  to_email text not null,
  reply_to text,
  subject text not null,
  html text,
  body_text text,
  status text not null default 'pending'
    check (status in ('pending', 'sending', 'sent', 'failed', 'expired')),
  attempts int not null default 0,
  next_attempt_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '48 hours',
  provider_message_id text,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_email_outbox_due on public.email_outbox (status, next_attempt_at);
alter table public.email_outbox enable row level security;

create or replace function public.claim_due_emails(p_limit int default 20)
returns setof public.email_outbox
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Old mail is dropped, not delivered late.
  update public.email_outbox
  set status = 'expired', html = null, body_text = null
  where status in ('pending', 'sending') and expires_at < now();

  return query
  update public.email_outbox e
  set status = 'sending', attempts = e.attempts + 1,
      next_attempt_at = now() + interval '5 minutes'
  where e.id in (
    select id from public.email_outbox
    where status in ('pending', 'sending') and next_attempt_at <= now()
    order by created_at
    limit p_limit
    for update skip locked
  )
  returning e.*;
end;
$$;

-- 7. Newsletter with double opt-in.
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'unsubscribed')),
  token_hash text not null unique,
  consent_text text not null,
  source text not null default 'website',
  requested_at timestamptz not null default now(),
  confirmed_at timestamptz,
  unsubscribed_at timestamptz
);
alter table public.newsletter_subscribers enable row level security;

-- 8. Server-only functions.
do $$
declare f text;
begin
  foreach f in array array[
    'next_order_number(text)',
    'check_rate_limit(text, int, int)',
    'create_checkout_order(jsonb, jsonb, uuid)',
    'cancel_unpaid_order(uuid, text, text)',
    'confirm_order_payment(uuid, text, text, text, numeric)',
    'claim_due_emails(int)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- 9. Release expired stock holds every five minutes, where pg_cron is available.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule(
      'release-expired-order-reservations', '*/5 * * * *',
      'select public.release_expired_order_reservations(200)'
    );
  end if;
exception when others then
  raise warning 'pg_cron not scheduled: %', sqlerrm;
end $$;
