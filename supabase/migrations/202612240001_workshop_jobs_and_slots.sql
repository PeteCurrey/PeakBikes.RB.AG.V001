-- Phase 4B: the workshop.
-- One priced catalogue, live slots from real shifts, and jobs with stages and approvals.
-- Loads no prices: run supabase/seed/workshop_price_list.sql for those.

create extension if not exists btree_gist;

-- 1. Catalogue: what a job costs, how long it takes and how it may be booked -----------------

alter table public.service_catalog
  add column if not exists price_type text not null default 'fixed'
    check (price_type in ('fixed', 'from', 'free', 'hourly')),
  add column if not exists min_minutes int check (min_minutes > 0),
  add column if not exists max_minutes int check (max_minutes > 0),
  add column if not exists booking_mode text not null default 'hidden_until_capability_confirmed'
    check (booking_mode in ('instant', 'assessment_first', 'hidden_duplicate',
                            'hidden_until_capability_confirmed', 'staff_only')),
  add column if not exists duplicate_of text references public.service_catalog (slug)
    on update cascade deferrable initially deferred,
  add column if not exists fits_product_type text,
  add column if not exists free_fitting_with text[] not null default '{}',
  add column if not exists package_prices jsonb not null default '{}'::jsonb,
  add column if not exists pair_slug text;

comment on column public.service_catalog.package_prices is
  'Price when added to a package, by package slug, e.g. {"performance-service": 45}.';
comment on column public.service_catalog.free_fitting_with is
  'Packages that fit this part free, when it was bought here and fitted during that package.';

alter table public.service_catalog
  add constraint service_catalog_duplicate_named
    check (booking_mode <> 'hidden_duplicate' or duplicate_of is not null) not valid;

insert into public.service_categories (slug, name, description, sort_order) values
  ('packages', 'Service packages', 'Whole-bike services at one price.', 0),
  ('builds-upgrades', 'Builds and upgrades', 'New bikes built, frames swapped and upgrades fitted.', 7),
  ('ebike', 'E-bikes', 'Mechanical work on e-bikes.', 8),
  ('cleaning-protection', 'Cleaning and protection', 'Washing, degreasing and frame protection.', 9),
  ('inspection-specialist', 'Inspections and set-up', 'Checks before you buy, reports and set-up help.', 10)
on conflict (slug) do nothing;

-- Packages now live in the catalogue, so the four-tier limit goes and the old plans retire.
alter table public.service_plans drop constraint if exists service_plans_tier_code_check;
alter table public.service_plans drop constraint if exists service_plans_tier_code_channel_key;
update public.service_plans set is_active = false, updated_at = now() where is_active;

-- The first 15 catalogue rows had no prices and are replaced by the price list.
update public.service_catalog
set is_active = false, updated_at = now()
where min_minutes is null and is_active;

-- 2. When we work --------------------------------------------------------------------------

create table public.workshop_settings (
  id boolean primary key default true check (id),
  handover_minutes int not null default 15 check (handover_minutes between 0 and 120),
  slot_step_minutes int not null default 30 check (slot_step_minutes in (15, 30, 60)),
  free_checks_per_day int not null default 3 check (free_checks_per_day >= 0),
  notice_hours int not null default 24 check (notice_hours >= 0),
  horizon_days int not null default 42 check (horizon_days between 1 and 180),
  assessment_minutes int not null default 30 check (assessment_minutes > 0),
  travel_minutes int not null default 30 check (travel_minutes >= 0),
  service_reminder_months int not null default 6 check (service_reminder_months between 1 and 36),
  updated_at timestamptz not null default now()
);
insert into public.workshop_settings default values;

-- No rows until Pete gives the hours. No hours means no slots, and the form asks for a date instead.
create table public.workshop_opening_hours (
  weekday int primary key check (weekday between 0 and 6),
  opens time not null,
  closes time not null,
  check (closes > opens)
);

create table public.workshop_mechanics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  admin_user_id uuid references public.admin_users (id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.workshop_shifts (
  id uuid primary key default gen_random_uuid(),
  mechanic_id uuid not null references public.workshop_mechanics (id) on delete cascade,
  channel text not null default 'workshop' check (channel in ('workshop', 'mobile')),
  weekday int not null check (weekday between 0 and 6),
  starts_at time not null,
  ends_at time not null,
  check (ends_at > starts_at),
  unique (mechanic_id, weekday, starts_at)
);

create table public.workshop_closures (
  id uuid primary key default gen_random_uuid(),
  starts_on date not null,
  ends_on date not null,
  mechanic_id uuid references public.workshop_mechanics (id) on delete cascade,
  reason text,
  check (ends_on >= starts_on)
);

-- E-bike packages are offered only for the motor systems listed here.
create table public.workshop_ebike_systems (
  name text primary key,
  created_at timestamptz not null default now()
);

alter table public.mobile_service_areas
  add column if not exists travel_minutes int check (travel_minutes >= 0);

-- 3. Jobs ----------------------------------------------------------------------------------

alter table public.service_bookings drop constraint if exists service_bookings_status_check;
alter table public.service_bookings add constraint service_bookings_status_check check (status in (
  'pending_payment', 'pending_review', 'confirmed', 'rescheduled',
  'checked_in', 'assessing', 'awaiting_approval', 'awaiting_parts', 'in_progress',
  'quality_check', 'ready_to_collect', 'collected', 'completed', 'cancelled', 'rejected'
));

alter table public.service_bookings
  -- The customer's private link. Long enough that it cannot be guessed.
  add column if not exists access_token text not null unique
    default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  add column if not exists starts_at timestamptz,
  add column if not exists work_minutes int,
  add column if not exists motor_system text,
  add column if not exists order_id uuid references public.orders (id) on delete set null,
  add column if not exists mechanic_id uuid references public.workshop_mechanics (id) on delete set null,
  add column if not exists check_in_condition text,
  add column if not exists check_in_photo_paths jsonb not null default '[]'::jsonb,
  add column if not exists checked_in_at timestamptz,
  add column if not exists minutes_spent int not null default 0 check (minutes_spent >= 0),
  add column if not exists reminder_consent_at timestamptz,
  add column if not exists reminder_due_on date,
  add column if not exists finished_at timestamptz,
  -- Set when a customer cancels work they paid for online. Staff make the refund.
  add column if not exists refund_due_gbp numeric(10, 2);

create index if not exists idx_service_bookings_starts on public.service_bookings (starts_at);
create index if not exists idx_service_bookings_order on public.service_bookings (order_id);

create table public.workshop_job_lines (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.service_bookings (id) on delete cascade,
  line_type text not null check (line_type in ('labour', 'part', 'fee')),
  service_id uuid references public.service_catalog (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  description text not null check (length(description) between 1 and 300),
  qty int not null default 1 check (qty > 0),
  -- Null while a price is still to be agreed.
  unit_price_gbp numeric(10, 2) check (unit_price_gbp >= 0),
  list_price_gbp numeric(10, 2),
  price_note text,
  status text not null default 'agreed'
    check (status in ('draft', 'proposed', 'agreed', 'approved', 'declined', 'removed')),
  photo_paths jsonb not null default '[]'::jsonb,
  proposed_at timestamptz,
  decided_at timestamptz,
  decided_by text,
  stock_taken_at timestamptz,
  paid_order_id uuid references public.orders (id) on delete set null,
  paid_in_shop_at timestamptz,
  created_at timestamptz not null default now()
);
create index idx_workshop_job_lines_booking on public.workshop_job_lines (booking_id, created_at);

create table public.workshop_job_messages (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.service_bookings (id) on delete cascade,
  sender text not null check (sender in ('customer', 'workshop')),
  body text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index idx_workshop_job_messages_booking on public.workshop_job_messages (booking_id, created_at);

create table public.workshop_appointments (
  id uuid primary key default gen_random_uuid(),
  mechanic_id uuid not null references public.workshop_mechanics (id) on delete restrict,
  booking_id uuid references public.service_bookings (id) on delete cascade,
  channel text not null check (channel in ('workshop', 'mobile')),
  -- Work plus handover or travel time.
  during tstzrange not null check (not isempty(during)),
  is_free_check boolean not null default false,
  created_at timestamptz not null default now(),
  -- The database itself refuses to give one mechanic two jobs at once.
  constraint workshop_no_double_booking exclude using gist (mechanic_id with =, during with &&)
);
create unique index idx_workshop_appointments_booking on public.workshop_appointments (booking_id);

-- 4. Finding and taking a slot -------------------------------------------------------------

create or replace function public.workshop_block_minutes(p_channel text, p_minutes int, p_area_id uuid)
returns int
language sql stable security definer set search_path = ''
as $$
  select p_minutes + case when p_channel = 'mobile'
    then coalesce((select a.travel_minutes from public.mobile_service_areas a where a.id = p_area_id), s.travel_minutes)
    else s.handover_minutes end
  from public.workshop_settings s;
$$;

create or replace function public.workshop_free_starts(
  p_channel text, p_minutes int, p_from date, p_days int, p_free_check boolean default false, p_area_id uuid default null,
  p_ignore_booking uuid default null
)
returns table (starts_at timestamptz, mechanic_id uuid)
language sql stable security definer set search_path = ''
as $$
  with s as (
    select *, make_interval(mins => public.workshop_block_minutes(p_channel, p_minutes, p_area_id)) as block,
      (now() at time zone 'Europe/London')::date as today
    from public.workshop_settings
  ),
  days as (
    select g::date as d from s,
      generate_series(greatest(p_from, s.today), least(p_from + p_days - 1, s.today + s.horizon_days), interval '1 day') g
  ),
  spans as (
    select m.id as mechanic_id, days.d,
      days.d + greatest(sh.starts_at, coalesce(oh.opens, sh.starts_at)) as opens,
      days.d + least(sh.ends_at, coalesce(oh.closes, sh.ends_at)) as closes
    from days
    join public.workshop_shifts sh on sh.weekday = extract(dow from days.d)::int and sh.channel = p_channel
    join public.workshop_mechanics m on m.id = sh.mechanic_id and m.is_active
    left join public.workshop_opening_hours oh on p_channel = 'workshop' and oh.weekday = sh.weekday
    where (p_channel = 'mobile' or oh.weekday is not null)
      and not exists (
        select 1 from public.workshop_closures c
        where days.d between c.starts_on and c.ends_on and (c.mechanic_id is null or c.mechanic_id = m.id)
      )
      and (not p_free_check or (
        select count(*) from public.workshop_appointments a
        where a.is_free_check and (lower(a.during) at time zone 'Europe/London')::date = days.d
          and a.booking_id is distinct from p_ignore_booking
      ) < (select free_checks_per_day from s))
  ),
  starts as (
    select sp.mechanic_id, g at time zone 'Europe/London' as starts_at
    from spans sp, s, generate_series(sp.opens, sp.closes - s.block, make_interval(mins => s.slot_step_minutes)) g
  )
  select st.starts_at, st.mechanic_id
  from starts st, s
  where st.starts_at >= now() + make_interval(hours => s.notice_hours)
    and not exists (
      select 1 from public.workshop_appointments a
      where a.mechanic_id = st.mechanic_id and a.booking_id is distinct from p_ignore_booking
        and a.during && tstzrange(st.starts_at, st.starts_at + s.block)
    );
$$;

create or replace function public.workshop_slots(
  p_channel text, p_minutes int, p_from date, p_days int, p_free_check boolean default false, p_area_id uuid default null
)
returns table (starts_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select distinct f.starts_at
  from public.workshop_free_starts(p_channel, p_minutes, p_from, p_days, p_free_check, p_area_id) f
  order by 1;
$$;

-- Takes the slot for a booking, or moves the booking to it. Raises 'slot_taken' if it has gone.
create or replace function public.take_workshop_slot(p_booking_id uuid, p_starts_at timestamptz)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_booking public.service_bookings;
  v_free boolean;
  v_mechanic uuid;
  v_day date := (p_starts_at at time zone 'Europe/London')::date;
begin
  perform pg_advisory_xact_lock(hashtext('workshop_slots'));
  select * into v_booking from public.service_bookings where id = p_booking_id for update;
  if not found or v_booking.work_minutes is null then raise exception 'booking_not_ready'; end if;

  v_free := exists (
    select 1 from public.workshop_job_lines l join public.service_catalog c on c.id = l.service_id
    where l.booking_id = p_booking_id and c.price_type = 'free'
  );

  select f.mechanic_id into v_mechanic
  from public.workshop_free_starts(v_booking.channel, v_booking.work_minutes, v_day, 1, v_free, v_booking.area_id, p_booking_id) f
  where f.starts_at = p_starts_at
  order by (f.mechanic_id = v_booking.mechanic_id) desc nulls last,
    (select coalesce(sum(upper(a.during) - lower(a.during)), interval '0')
     from public.workshop_appointments a
     where a.mechanic_id = f.mechanic_id and (lower(a.during) at time zone 'Europe/London')::date = v_day),
    f.mechanic_id
  limit 1;
  if v_mechanic is null then raise exception 'slot_taken'; end if;

  insert into public.workshop_appointments (mechanic_id, booking_id, channel, during, is_free_check)
  values (v_mechanic, p_booking_id, v_booking.channel, tstzrange(p_starts_at, p_starts_at + make_interval(
    mins => public.workshop_block_minutes(v_booking.channel, v_booking.work_minutes, v_booking.area_id))), v_free)
  on conflict (booking_id) do update
    set mechanic_id = excluded.mechanic_id, during = excluded.during, is_free_check = excluded.is_free_check;

  update public.service_bookings
  set starts_at = p_starts_at, mechanic_id = v_mechanic, requested_date = v_day,
      requested_window = to_char(p_starts_at at time zone 'Europe/London', 'HH24:MI'),
      booking_kind = 'confirmed_appointment', updated_at = now()
  where id = p_booking_id;
  return v_mechanic;
end;
$$;

-- Booking, its lines, its slot and its history succeed or fail together.
create or replace function public.create_workshop_booking(p_booking jsonb, p_lines jsonb, p_starts_at timestamptz default null)
returns public.service_bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_row public.service_bookings;
  v_seed public.service_bookings;
begin
  v_seed := jsonb_populate_record(null::public.service_bookings, p_booking);
  insert into public.service_bookings (
    booking_reference, channel, booking_kind, status, customer_id, customer_name, customer_email, customer_phone,
    bike_id, bike_type, bike_manufacturer, bike_model, motor_system, service_catalog_id, selected_service_title,
    issue_description, photo_paths, requested_date, requested_window, service_postcode, service_address_line1,
    service_address_line2, service_city, parking_access_notes, area_id, travel_surcharge_gbp, quoted_labour_gbp,
    work_minutes, duplicate_guard_key, order_id, reminder_consent_at
  ) values (
    v_seed.booking_reference, v_seed.channel, 'booking_request', v_seed.status, v_seed.customer_id,
    v_seed.customer_name, v_seed.customer_email, v_seed.customer_phone, v_seed.bike_id, v_seed.bike_type,
    v_seed.bike_manufacturer, v_seed.bike_model, v_seed.motor_system, v_seed.service_catalog_id,
    v_seed.selected_service_title, coalesce(v_seed.issue_description, ''), coalesce(v_seed.photo_paths, '[]'::jsonb),
    v_seed.requested_date, v_seed.requested_window, v_seed.service_postcode, v_seed.service_address_line1,
    v_seed.service_address_line2, v_seed.service_city, v_seed.parking_access_notes, v_seed.area_id,
    coalesce(v_seed.travel_surcharge_gbp, 0), v_seed.quoted_labour_gbp, v_seed.work_minutes,
    v_seed.duplicate_guard_key, v_seed.order_id, v_seed.reminder_consent_at
  ) returning * into v_row;

  insert into public.workshop_job_lines (booking_id, line_type, service_id, variant_id, description, qty, unit_price_gbp, list_price_gbp, price_note, status)
  select v_row.id, l.line_type, l.service_id, l.variant_id, l.description, coalesce(l.qty, 1), l.unit_price_gbp, l.list_price_gbp, l.price_note, coalesce(l.status, 'agreed')
  from jsonb_to_recordset(p_lines) as l(line_type text, service_id uuid, variant_id uuid, description text, qty int,
    unit_price_gbp numeric, list_price_gbp numeric, price_note text, status text);

  if p_starts_at is not null then
    perform public.take_workshop_slot(v_row.id, p_starts_at);
    select * into v_row from public.service_bookings where id = v_row.id;
  end if;

  insert into public.service_booking_events (booking_id, event_type, new_status, note, actor_type, actor_id)
  values (v_row.id, case when p_starts_at is null then 'request_submitted' else 'slot_booked' end, v_row.status,
    v_row.selected_service_title, 'customer', v_row.customer_id);
  return v_row;
end;
$$;

-- However a booking ends, its slot is given back.
create or replace function public.free_slot_of_ended_booking()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status in ('cancelled', 'rejected') and old.status is distinct from new.status then
    delete from public.workshop_appointments where booking_id = new.id;
  end if;
  return new;
end;
$$;
create trigger trg_free_slot_of_ended_booking after update of status on public.service_bookings
  for each row execute function public.free_slot_of_ended_booking();

-- 5. Working on a job ----------------------------------------------------------------------

-- Fitting a stocked part takes it from the shop's own stock, once.
create or replace function public.take_job_part_stock(p_line_id uuid, p_actor_id uuid default null)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_line public.workshop_job_lines;
  v_level public.inventory_levels;
begin
  select * into v_line from public.workshop_job_lines where id = p_line_id for update;
  if not found or v_line.line_type <> 'part' or v_line.variant_id is null then raise exception 'not_a_stocked_part'; end if;
  if v_line.stock_taken_at is not null then return false; end if;
  if v_line.status not in ('agreed', 'approved') then raise exception 'part_not_approved'; end if;

  select i.* into v_level from public.inventory_levels i
  join public.stock_locations loc on loc.id = i.location_id and loc.is_default
  where i.variant_id = v_line.variant_id for update of i;
  if not found or v_level.available_to_sell < v_line.qty then raise exception 'not_enough_stock'; end if;

  update public.inventory_levels set on_hand = on_hand - v_line.qty, updated_at = now() where id = v_level.id;
  insert into public.inventory_movements (
    variant_id, location_id, movement_type, bucket, qty_before, qty_change, qty_after, reason, reference_type,
    reference_id, actor_id, actor_type, idempotency_key
  ) values (
    v_line.variant_id, v_level.location_id, 'workshop_use', 'on_hand', v_level.on_hand, -v_line.qty,
    v_level.on_hand - v_line.qty, 'Fitted in the workshop', 'booking', v_line.booking_id::text, p_actor_id, 'admin',
    'job_part:' || p_line_id::text
  );
  update public.workshop_job_lines set stock_taken_at = now() where id = p_line_id;
  return true;
end;
$$;

-- The customer's answer to each proposed line, given once.
create or replace function public.answer_job_lines(p_booking_id uuid, p_approved uuid[], p_declined uuid[], p_name text)
returns int
language plpgsql security definer set search_path = ''
as $$
declare
  v_count int;
begin
  perform 1 from public.service_bookings where id = p_booking_id for update;
  update public.workshop_job_lines
  set status = case when id = any(p_approved) then 'approved' else 'declined' end, decided_at = now(), decided_by = p_name
  where booking_id = p_booking_id and status = 'proposed' and id = any(p_approved || p_declined)
    and not (id = any(p_approved) and id = any(p_declined));
  get diagnostics v_count = row_count;
  if v_count = 0 then return 0; end if;

  insert into public.service_booking_events (booking_id, event_type, note, actor_type)
  values (p_booking_id, 'estimate_answered',
    p_name || ' approved ' || cardinality(p_approved) || ' and declined ' || cardinality(p_declined) || ' items', 'customer');

  if not exists (select 1 from public.workshop_job_lines where booking_id = p_booking_id and status = 'proposed') then
    update public.service_bookings set status = 'in_progress', updated_at = now()
    where id = p_booking_id and status = 'awaiting_approval';
  end if;
  return v_count;
end;
$$;

-- The stock ledger learns about workshop use.
do $$
declare v_name text;
begin
  for v_name in select conname from pg_constraint where conrelid = 'public.inventory_movements'::regclass and contype = 'c'
    and (pg_get_constraintdef(oid) like '%movement_type%' or pg_get_constraintdef(oid) like '%reference_type%') loop
    execute format('alter table public.inventory_movements drop constraint %I', v_name);
  end loop;
end $$;
alter table public.inventory_movements
  add constraint inventory_movements_movement_type_check check (movement_type in (
    'goods_received', 'order_allocation', 'order_cancellation', 'customer_return', 'supplier_return', 'stock_correction', 'stocktake_adjustment', 'damaged', 'quarantined', 'transfer_out', 'transfer_in', 'workshop_use'
  )),
  add constraint inventory_movements_reference_type_check check (reference_type in ('order', 'purchase_order', 'stocktake', 'return', 'transfer', 'manual', 'booking'));

-- 6. Access --------------------------------------------------------------------------------

do $$
declare t text; f text;
begin
  foreach t in array array['workshop_settings', 'workshop_opening_hours', 'workshop_mechanics', 'workshop_shifts',
    'workshop_closures', 'workshop_ebike_systems', 'workshop_job_lines', 'workshop_job_messages', 'workshop_appointments'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "Admin read %1$s" on public.%1$I for select using (public.admin_has_permission(''orders:read''))', t);
    execute format('create policy "Admin manage %1$s" on public.%1$I for all using (public.admin_has_permission(''orders:fulfil'')) with check (public.admin_has_permission(''orders:fulfil''))', t);
  end loop;
  foreach f in array array[
    'workshop_block_minutes(text, int, uuid)',
    'workshop_free_starts(text, int, date, int, boolean, uuid, uuid)',
    'workshop_slots(text, int, date, int, boolean, uuid)',
    'take_workshop_slot(uuid, timestamptz)',
    'create_workshop_booking(jsonb, jsonb, timestamptz)',
    'free_slot_of_ended_booking()',
    'take_job_part_stock(uuid, uuid)',
    'answer_job_lines(uuid, uuid[], uuid[], text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- 7. Decision 6: one call-out fee per visit by area, and a £49 minimum for labour.
update public.mobile_service_areas set travel_surcharge_gbp = 20, minimum_booking_gbp = 49, updated_at = now()
  where postcode_prefix in ('S40', 'S41', 'S42', 'S43', 'S45');
update public.mobile_service_areas set travel_surcharge_gbp = 35, minimum_booking_gbp = 49, updated_at = now()
  where postcode_prefix in ('DE4', 'DE45');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('workshop-photos', 'workshop-photos', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
