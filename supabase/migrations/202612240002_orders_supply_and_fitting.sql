-- Phase 4: one order for products, fitting and workshop work; supplier stock kept apart from ours.

-- 1. Order lines know what they are ----------------------------------------------------------

alter table public.order_items
  add column if not exists line_kind text not null default 'product' check (line_kind in ('product', 'fitting', 'workshop')),
  add column if not exists supply text not null default 'stock' check (supply in ('stock', 'supplier')),
  add column if not exists supplier_product_id uuid references public.supplier_products (id) on delete set null,
  add column if not exists lead_time_days int,
  add column if not exists service_id uuid references public.service_catalog (id) on delete set null,
  add column if not exists booking_id uuid references public.service_bookings (id) on delete set null,
  add column if not exists job_line_id uuid references public.workshop_job_lines (id) on delete set null,
  add column if not exists purchase_order_id uuid references public.purchase_orders (id) on delete set null,
  add column if not exists cancelled_at timestamptz;
create index if not exists idx_order_items_waiting on public.order_items (variant_id) where supply = 'supplier';

alter table public.orders
  add column if not exists delivery_method text not null default 'delivery' check (delivery_method in ('delivery', 'collection', 'none')),
  add column if not exists delivery_name text,
  add column if not exists delivery_estimate text;

-- 2. Supplier stock ---------------------------------------------------------------------------

alter table public.suppliers
  add column if not exists stock_max_age_hours int not null default 24 check (stock_max_age_hours > 0),
  add column if not exists adapter text not null default 'file',
  add column if not exists column_map jsonb not null default '{}'::jsonb,
  -- Off until Pete confirms the account allows online sale.
  add column if not exists sells_online boolean not null default false,
  add column if not exists last_import_at timestamptz,
  add column if not exists last_import_status text;

alter table public.supplier_products
  add column if not exists barcode text,
  add column if not exists stock_level int check (stock_level >= 0),
  add column if not exists stock_checked_at timestamptz,
  add column if not exists lead_time_days int check (lead_time_days >= 0),
  add column if not exists rrp_gbp numeric(10, 2) check (rrp_gbp >= 0);
create index if not exists idx_supplier_products_variant on public.supplier_products (variant_id);

-- What the supplier had at the last check, less what we have promised since.
create or replace function public.supplier_stock_left(p_supplier_product_id uuid)
returns int
language sql stable security definer set search_path = ''
as $$
  select case when sp.stock_level is null or sp.stock_checked_at < now() - make_interval(hours => s.stock_max_age_hours)
      or not s.is_active or not s.sells_online then null
    else sp.stock_level - coalesce((
      select sum(i.qty_ordered)::int from public.order_items i join public.orders o on o.id = i.order_id
      where i.supplier_product_id = sp.id and i.supply = 'supplier' and i.cancelled_at is null
        and o.status in ('pending_payment', 'confirmed', 'partially_fulfilled') and o.created_at >= sp.stock_checked_at
    ), 0) end
  from public.supplier_products sp join public.suppliers s on s.id = sp.supplier_id
  where sp.id = p_supplier_product_id;
$$;

-- The only supplier facts a shop page may use: no names, costs or account details.
--   stock: ours, ready now. supplier: they have it, and we checked recently.
--   unconfirmed: they stock it, but the last check is too old. none: nobody has it.
create or replace function public.variant_supply(p_variant_ids uuid[])
returns table (variant_id uuid, own_stock int, supply text, orderable int, lead_time_days int)
language sql stable security definer set search_path = ''
as $$
  select v.id, own.qty,
    case when own.qty > 0 then 'stock' when best.left_qty > 0 then 'supplier'
      when best.left_qty is null and best.id is not null then 'unconfirmed' else 'none' end,
    greatest(coalesce(best.left_qty, 0), 0), best.lead
  from unnest(p_variant_ids) as v(id)
  cross join lateral (
    select coalesce(sum(l.available_to_sell), 0)::int as qty from public.inventory_levels l where l.variant_id = v.id
  ) own
  left join lateral (
    select sp.id, public.supplier_stock_left(sp.id) as left_qty, coalesce(sp.lead_time_days, s.lead_time_days) as lead
    from public.supplier_products sp join public.suppliers s on s.id = sp.supplier_id
    where sp.variant_id = v.id and s.is_active and s.sells_online and sp.stock_level is not null
    order by (public.supplier_stock_left(sp.id) > 0) desc nulls last, sp.is_preferred desc, lead
    limit 1
  ) best on true;
$$;

-- Server only: which supplier line to use for a quantity.
create or replace function public.pick_supplier_product(p_variant_id uuid, p_qty int)
returns table (supplier_product_id uuid, lead_time_days int)
language sql stable security definer set search_path = ''
as $$
  select sp.id, coalesce(sp.lead_time_days, s.lead_time_days)
  from public.supplier_products sp join public.suppliers s on s.id = sp.supplier_id
  where sp.variant_id = p_variant_id and public.supplier_stock_left(sp.id) >= p_qty
  order by sp.is_preferred desc, 2, sp.last_cost_gbp nulls last
  limit 1;
$$;

create sequence if not exists public.purchase_order_number_seq start with 1000001;
revoke all on sequence public.purchase_order_number_seq from public, anon, authenticated;

-- Puts a paid order's supplier items on a draft purchase order for staff to check and send.
create or replace function public.draft_supplier_orders(p_order_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_item record;
  v_po uuid;
begin
  for v_item in
    select i.id, i.variant_id, i.qty_ordered, sp.supplier_id, coalesce(sp.last_cost_gbp, 0) as cost, o.order_number
    from public.order_items i
    join public.supplier_products sp on sp.id = i.supplier_product_id
    join public.orders o on o.id = i.order_id
    where i.order_id = p_order_id and i.supply = 'supplier' and i.purchase_order_id is null
    order by sp.supplier_id
  loop
    perform pg_advisory_xact_lock(hashtext('draft_po:' || v_item.supplier_id::text));
    select id into v_po from public.purchase_orders
    where supplier_id = v_item.supplier_id and status = 'draft' and notes like 'Customer orders%'
    order by created_at desc limit 1 for update;
    if v_po is null then
      insert into public.purchase_orders (po_number, supplier_id, location_id, status, notes)
      select 'PO-' || nextval('public.purchase_order_number_seq'), v_item.supplier_id, l.id, 'draft', 'Customer orders: ' || v_item.order_number
      from public.stock_locations l where l.is_default returning id into v_po;
    else
      update public.purchase_orders set notes = notes || ', ' || v_item.order_number, updated_at = now()
      where id = v_po and position(v_item.order_number in notes) = 0;
    end if;
    insert into public.purchase_order_items as t (purchase_order_id, variant_id, qty_ordered, unit_cost_gbp)
    values (v_po, v_item.variant_id, v_item.qty_ordered, v_item.cost)
    on conflict (purchase_order_id, variant_id) do update set qty_ordered = t.qty_ordered + excluded.qty_ordered;
    update public.order_items set purchase_order_id = v_po where id = v_item.id;
  end loop;
end;
$$;

-- When a delivery arrives, customers who are waiting get theirs before it goes on sale.
create or replace function public.give_delivery_to_waiting_orders()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_item record;
  v_level public.inventory_levels;
begin
  for v_item in
    select i.id, i.order_id, i.qty_ordered from public.order_items i join public.orders o on o.id = i.order_id
    where i.variant_id = new.variant_id and i.supply = 'supplier' and i.cancelled_at is null
      and o.status in ('confirmed', 'partially_fulfilled')
    order by o.confirmed_at, i.id for update of i
  loop
    select * into v_level from public.inventory_levels
    where variant_id = new.variant_id and location_id = new.location_id for update;
    exit when v_level.available_to_sell < v_item.qty_ordered;
    update public.inventory_levels set reserved = reserved + v_item.qty_ordered, updated_at = now() where id = v_level.id;
    insert into public.inventory_movements (
      variant_id, location_id, movement_type, bucket, qty_before, qty_change, qty_after,
      reason, reference_type, reference_id, actor_type, idempotency_key
    ) values (
      new.variant_id, new.location_id, 'order_allocation', 'reserved', v_level.reserved, v_item.qty_ordered,
      v_level.reserved + v_item.qty_ordered, 'Arrived for a waiting order', 'order', v_item.order_id::text, 'system',
      'arrived:' || v_item.id::text
    );
    update public.order_items set supply = 'stock', location_id = new.location_id where id = v_item.id;
  end loop;
  return null;
end;
$$;
create trigger trg_give_delivery_to_waiting_orders after insert on public.inventory_movements
  for each row when (new.movement_type = 'goods_received' and new.bucket = 'on_hand')
  execute function public.give_delivery_to_waiting_orders();

-- 3. Checkout functions, extended -------------------------------------------------------------

drop function public.create_checkout_order(jsonb, jsonb, uuid);
create or replace function public.create_checkout_order(
  p_order jsonb,
  p_lines jsonb,
  p_discount_id uuid default null,
  p_booking jsonb default null,
  p_booking_lines jsonb default null,
  p_starts_at timestamptz default null
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
  v_booking public.service_bookings;
  v_line record;
  v_stock_lines jsonb;
begin
  insert into public.orders (
    order_number, idempotency_key, checkout_fingerprint, customer_id,
    customer_email, customer_name, customer_phone, shipping_address, billing_address,
    status, payment_status, discount_code, subtotal_gbp, discount_total_gbp,
    shipping_total_gbp, vat_total_gbp, total_gbp, reservation_expires_at,
    delivery_method, delivery_name, delivery_estimate
  ) values (
    public.next_order_number('PB'),
    p_order->>'idempotency_key',
    p_order->>'checkout_fingerprint',
    (p_order->>'customer_id')::uuid,
    p_order->>'customer_email',
    p_order->>'customer_name',
    p_order->>'customer_phone',
    p_order->'shipping_address',
    coalesce(p_order->'billing_address', p_order->'shipping_address'),
    'pending_payment', 'unpaid',
    p_order->>'discount_code',
    (p_order->>'subtotal_gbp')::numeric,
    (p_order->>'discount_total_gbp')::numeric,
    (p_order->>'shipping_total_gbp')::numeric,
    (p_order->>'vat_total_gbp')::numeric,
    (p_order->>'total_gbp')::numeric,
    (p_order->>'reservation_expires_at')::timestamptz,
    coalesce(p_order->>'delivery_method', 'delivery'),
    p_order->>'delivery_name',
    p_order->>'delivery_estimate'
  )
  returning * into v_order;

  insert into public.order_items (
    order_id, product_id, variant_id, location_id, product_name, variant_title, sku,
    unit_price_gbp, unit_cost_gbp, tax_rate, vat_amount_gbp, discount_amount_gbp,
    line_total_gbp, qty_ordered, line_kind, supply, supplier_product_id, lead_time_days, service_id, job_line_id
  )
  select
    v_order.id, l.product_id, l.variant_id, l.location_id, l.product_name, l.variant_title, l.sku,
    l.unit_price_gbp, l.unit_cost_gbp, l.tax_rate, l.vat_amount_gbp, l.discount_amount_gbp,
    l.line_total_gbp, l.qty_ordered, coalesce(l.line_kind, 'product'), coalesce(l.supply, 'stock'),
    l.supplier_product_id, l.lead_time_days, l.service_id, l.job_line_id
  from jsonb_to_recordset(p_lines) as l(
    product_id uuid, variant_id uuid, location_id uuid, product_name text, variant_title text,
    sku text, unit_price_gbp numeric, unit_cost_gbp numeric, tax_rate numeric,
    vat_amount_gbp numeric, discount_amount_gbp numeric, line_total_gbp numeric, qty_ordered int,
    line_kind text, supply text, supplier_product_id uuid, lead_time_days int, service_id uuid, job_line_id uuid
  );

  -- Only our own stock is held. Supplier stock is checked again and counted as promised.
  select jsonb_agg(jsonb_build_object(
    'variant_id', l->>'variant_id', 'location_id', l->>'location_id', 'qty', l->>'qty_ordered'
  )) into v_stock_lines
  from jsonb_array_elements(p_lines) as l
  where coalesce(l->>'line_kind', 'product') = 'product' and coalesce(l->>'supply', 'stock') = 'stock';
  if v_stock_lines is not null then
    perform public.reserve_order_stock(v_order.id, v_stock_lines, null, 'customer');
  end if;

  for v_line in
    select supplier_product_id, variant_id, qty_ordered from public.order_items
    where order_id = v_order.id and supply = 'supplier' order by supplier_product_id
  loop
    perform 1 from public.supplier_products where id = v_line.supplier_product_id for update;
    -- This order's own line is already counted, so what is left must not be below zero.
    if coalesce(public.supplier_stock_left(v_line.supplier_product_id), -1) < 0 then
      raise exception 'Insufficient available stock: supplier line %', v_line.variant_id;
    end if;
  end loop;

  if p_booking is not null then
    v_booking := public.create_workshop_booking(
      p_booking || jsonb_build_object('order_id', v_order.id, 'customer_id', v_order.customer_id, 'status', 'pending_payment'),
      p_booking_lines, p_starts_at
    );
    update public.order_items set booking_id = v_booking.id where order_id = v_order.id and line_kind = 'fitting';
  end if;

  if p_discount_id is not null then
    perform public.reserve_discount_atomic(
      p_discount_id, v_order.id, v_order.customer_email, v_order.discount_total_gbp
    );
  end if;

  return v_order;
end;
$$;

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
    where order_id = p_order_id and supply = 'stock' and variant_id is not null and location_id is not null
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

  -- The fitting slot goes back with the stock.
  update public.service_bookings
  set status = 'cancelled', cancellation_reason = 'payment_not_completed', cancelled_at = now(), updated_at = now()
  where order_id = p_order_id and status = 'pending_payment';

  return true;
end;
$$;

-- Running out of time frees everything the order held: stock, discount and fitting slot.
create or replace function public.release_expired_order_reservations(p_limit int default 100)
returns int
language plpgsql security definer set search_path = ''
as $$
declare
  v_order record;
  v_released int := 0;
begin
  for v_order in
    select id, payment_status from public.orders
    where status = 'pending_payment' and payment_status in ('unpaid', 'failed') and reservation_expires_at < now()
    order by reservation_expires_at
    limit p_limit
    for update skip locked
  loop
    if public.cancel_unpaid_order(v_order.id, 'reservation_expired', v_order.payment_status) then
      v_released := v_released + 1;
    end if;
  end loop;
  return v_released;
end;
$$;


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
  v_booking public.service_bookings;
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
        where order_id = p_order_id and line_kind = 'product' and supply = 'stock'
          and (variant_id is null or location_id is null)
      );

    if v_ok then
      for v_item in
        select variant_id, location_id, sum(qty_ordered)::int as qty
        from public.order_items where order_id = p_order_id and line_kind = 'product' and supply = 'stock'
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

    -- A supplier item, or work already paid for another way, needs the same second check.
    if v_ok and exists (
      select 1 from public.order_items i where i.order_id = p_order_id and (
        (i.supply = 'supplier' and coalesce(public.supplier_stock_left(i.supplier_product_id), -1) < i.qty_ordered)
        or exists (select 1 from public.workshop_job_lines l where l.id = i.job_line_id and l.paid_order_id is not null)
      )
    ) then
      v_ok := false;
    end if;

    -- The fitting slot was given back. Take it again, or leave everything for a person to sort out.
    if v_ok then
      select * into v_booking from public.service_bookings
      where order_id = p_order_id and status = 'cancelled' and cancellation_reason = 'payment_not_completed' for update;
      if found and v_booking.starts_at is not null then
        begin
          perform public.take_workshop_slot(v_booking.id, v_booking.starts_at);
        exception when others then
          v_ok := false;
        end;
      end if;
      if v_ok then
        update public.service_bookings
        set status = 'pending_payment', cancellation_reason = null, cancelled_at = null
        where order_id = p_order_id and status = 'cancelled' and cancellation_reason = 'payment_not_completed';
      end if;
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
      from public.order_items where order_id = p_order_id and line_kind = 'product' and supply = 'stock'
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

  update public.service_bookings
  set status = case when booking_kind = 'confirmed_appointment' then 'confirmed' else 'pending_review' end, updated_at = now()
  where order_id = p_order_id and status = 'pending_payment';

  update public.workshop_job_lines l set paid_order_id = p_order_id
  from public.order_items i
  where i.order_id = p_order_id and i.job_line_id = l.id and l.paid_order_id is null;

  -- What was paid for with the part is not owed again at the workshop.
  update public.workshop_job_lines l set paid_order_id = p_order_id
  from public.service_bookings b
  where b.order_id = p_order_id and l.booking_id = b.id and l.paid_order_id is null and l.created_at <= v_order.created_at + interval '1 minute';

  perform public.draft_supplier_orders(p_order_id);
  return v_outcome;
end;
$$;

-- 6. Taking items off an order -------------------------------------------------------------------------------

-- Takes lines off a paid order that has not been sent. Stock goes back, a draft supplier order shrinks, and
-- fitting goes when it has no part left to fit. A product line's service_id is the job that fits it.
-- Says what the customer is owed. It never moves money.
create or replace function public.cancel_order_items(p_order_id uuid, p_item_ids uuid[], p_actor_id uuid default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_order public.orders;
  v_item public.order_items;
  v_booking public.service_bookings;
  v_ids uuid[];
  v_goods numeric;
  v_goods_off numeric := 0;
  v_labour_off numeric := 0;
  v_refund numeric;
  v_ordered text[] := '{}';
  v_booking_cancelled boolean := false;
  v_left int;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found or v_order.status not in ('confirmed', 'partially_fulfilled') then
    raise exception 'order_not_open';
  end if;

  -- Fitting goes with the last part it was for.
  select array_agg(distinct i.id) into v_ids from public.order_items i
  where i.order_id = p_order_id and i.cancelled_at is null and (
    i.id = any (p_item_ids) or (
      i.line_kind = 'fitting'
      and exists (select 1 from public.order_items p where p.order_id = p_order_id and p.id = any (p_item_ids)
        and p.line_kind = 'product' and p.service_id = i.service_id)
      and not exists (select 1 from public.order_items p where p.order_id = p_order_id and p.id <> all (p_item_ids)
        and p.line_kind = 'product' and p.cancelled_at is null and p.service_id = i.service_id)
    ));
  if v_ids is null then raise exception 'nothing_to_cancel'; end if;
  if exists (select 1 from public.order_items where id = any (v_ids) and qty_fulfilled > 0) then
    raise exception 'already_sent';
  end if;

  select * into v_booking from public.service_bookings where order_id = p_order_id for update;
  if v_booking.id is not null and v_booking.status not in ('pending_review', 'confirmed', 'rescheduled', 'cancelled', 'rejected')
     and exists (select 1 from public.order_items where id = any (v_ids) and service_id is not null) then
    raise exception 'work_started';
  end if;

  select coalesce(sum(line_total_gbp), 0) into v_goods from public.order_items where order_id = p_order_id and line_kind = 'product';

  for v_item in select * from public.order_items where id = any (v_ids) order by variant_id, id loop
    if v_item.line_kind = 'product' then
      v_goods_off := v_goods_off + v_item.line_total_gbp;
      if v_item.supply = 'stock' and v_item.variant_id is not null and v_item.location_id is not null then
        perform public.release_variant_stock(
          v_item.variant_id, v_item.location_id, v_item.qty_ordered, p_order_id::text, p_actor_id,
          case when p_actor_id is null then 'system' else 'admin' end, 'cancel_item:' || v_item.id::text
        );
      elsif v_item.supply = 'supplier' and v_item.purchase_order_id is not null then
        if exists (select 1 from public.purchase_orders where id = v_item.purchase_order_id and status = 'draft') then
          delete from public.purchase_order_items
          where purchase_order_id = v_item.purchase_order_id and variant_id = v_item.variant_id and qty_ordered <= v_item.qty_ordered;
          update public.purchase_order_items set qty_ordered = qty_ordered - v_item.qty_ordered
          where purchase_order_id = v_item.purchase_order_id and variant_id = v_item.variant_id;
        else
          v_ordered := v_ordered || v_item.product_name;
        end if;
      end if;
    else
      v_labour_off := v_labour_off + v_item.line_total_gbp;
    end if;

    -- The job sheet drops the same work, unless another part still needs it.
    if v_booking.id is not null and v_booking.status not in ('cancelled', 'rejected') then
      update public.workshop_job_lines l set status = 'removed'
      where l.booking_id = v_booking.id and l.paid_order_id = p_order_id and (
        (l.service_id = v_item.service_id and (v_item.line_kind = 'fitting' or not exists (
          select 1 from public.order_items p where p.order_id = p_order_id and p.line_kind = 'product'
            and p.cancelled_at is null and p.id <> all (v_ids) and p.service_id = v_item.service_id)))
        -- Matches the wording in src/lib/checkout/basket.ts
        or (v_item.line_kind = 'product' and l.service_id is null and l.description = 'Set up and collect: ' || v_item.product_name)
      );
    end if;
    update public.order_items set cancelled_at = now() where id = v_item.id;
  end loop;

  if v_booking.id is not null and v_booking.status not in ('cancelled', 'rejected') and not exists (
    select 1 from public.workshop_job_lines where booking_id = v_booking.id and status <> 'removed'
  ) then
    update public.service_bookings
    set status = 'cancelled', cancellation_reason = 'Taken off the order', cancelled_at = now(), updated_at = now()
    where id = v_booking.id;
    v_booking_cancelled := true;
  end if;

  select count(*) into v_left from public.order_items where order_id = p_order_id and cancelled_at is null;
  v_refund := v_labour_off + v_goods_off
    - case when v_goods > 0 then round(v_order.discount_total_gbp * v_goods_off / v_goods, 2) else 0 end
    + case when v_left = 0 then v_order.shipping_total_gbp else 0 end;

  update public.orders set
    status = case
      when v_left = 0 then 'cancelled'
      when not exists (select 1 from public.order_items where order_id = p_order_id and cancelled_at is null and qty_fulfilled < qty_ordered) then 'fulfilled'
      else status end,
    cancelled_at = case when v_left = 0 then now() else cancelled_at end,
    cancellation_reason = case when v_left = 0 then 'cancelled_by_staff' else cancellation_reason end,
    updated_at = now()
  where id = p_order_id returning status into v_order.status;

  return jsonb_build_object(
    'status', v_order.status, 'refund_gbp', greatest(v_refund, 0), 'booking_id', v_booking.id,
    'booking_cancelled', v_booking_cancelled, 'already_ordered', to_jsonb(v_ordered)
  );
end;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'supplier_stock_left(uuid)', 'variant_supply(uuid[])', 'pick_supplier_product(uuid, int)', 'draft_supplier_orders(uuid)',
    'give_delivery_to_waiting_orders()', 'create_checkout_order(jsonb, jsonb, uuid, jsonb, jsonb, timestamptz)',
    'cancel_unpaid_order(uuid, text, text)', 'cancel_order_items(uuid, uuid[], uuid)', 'confirm_order_payment(uuid, text, text, text, numeric)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
