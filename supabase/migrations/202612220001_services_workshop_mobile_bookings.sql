-- Migration 202612220001: Peak Bikes Workshop & Mobile Bike Shop Ecosystem
-- Depends on: 202612210001 through 20261221203000
-- Do NOT apply directly to production without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Service Categories & Individual Service Catalogue
-- ============================================================================

create table if not exists public.service_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.service_catalog (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.service_categories(id) on delete set null,
  slug text not null unique,
  name text not null,
  short_description text not null,
  symptoms_or_reasons text,
  work_involved text not null,
  supported_bike_types text[] not null default array['mtb', 'road', 'gravel', 'emtb', 'hybrid', 'kids'],
  operation_mode text not null default 'both'
    check (operation_mode in ('workshop_only', 'mobile_only', 'both')),
  workshop_capability_verified boolean not null default true,
  mobile_capability_verified boolean not null default false,
  parts_included boolean not null default false,
  parts_note text default 'Replacement parts and consumables are quoted and charged separately from labour.',
  workshop_price_gbp numeric(10, 2),
  mobile_price_gbp numeric(10, 2),
  is_price_confirmed boolean not null default false,
  estimated_duration_minutes integer check (estimated_duration_minutes is null or estimated_duration_minutes > 0),
  is_duration_confirmed boolean not null default false,
  limitations text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_service_catalog_active
  on public.service_catalog (is_active, operation_mode, sort_order);

-- ============================================================================
-- PART B: Tiered Service Plans (Workshop & Mobile)
-- ============================================================================

create table if not exists public.service_plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  tier_code text not null check (tier_code in ('essential', 'performance', 'complete', 'premium_overhaul')),
  channel text not null check (channel in ('workshop', 'mobile')),
  name text not null,
  tagline text not null,
  intended_customer text not null,
  recommended_frequency text not null,
  price_gbp numeric(10, 2),
  is_price_confirmed boolean not null default false,
  estimated_duration_minutes integer check (estimated_duration_minutes is null or estimated_duration_minutes > 0),
  is_duration_confirmed boolean not null default false,
  workshop_capability_verified boolean not null default true,
  inclusions_json jsonb not null default '[]'::jsonb,
  exclusions_json jsonb not null default '[]'::jsonb,
  labour_note text not null default 'Includes workshop labour only. Replacement parts, cables, pads, chains, sealants, and specialist consumables are quoted separately with customer approval.',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tier_code, channel)
);

create index if not exists idx_service_plans_channel_active
  on public.service_plans (channel, is_active, sort_order);

-- ============================================================================
-- PART C: Mobile Coverage Areas & Out-of-Area Enquiries
-- ============================================================================

create table if not exists public.mobile_service_areas (
  id uuid primary key default gen_random_uuid(),
  postcode_prefix text not null unique,
  zone_name text not null,
  towns_covered text,
  travel_surcharge_gbp numeric(10, 2) not null default 0 check (travel_surcharge_gbp >= 0),
  minimum_booking_gbp numeric(10, 2) check (minimum_booking_gbp is null or minimum_booking_gbp >= 0),
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.mobile_area_enquiries (
  id uuid primary key default gen_random_uuid(),
  postcode text not null,
  email text not null,
  name text,
  bike_type text,
  notes text,
  customer_id uuid references public.customers(id) on delete set null,
  status text not null default 'new' check (status in ('new', 'reviewed', 'notified', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_mobile_area_enquiries_postcode
  on public.mobile_area_enquiries (postcode, created_at desc);

-- ============================================================================
-- PART D: Appointment Availability Slots (Genuine Capacity Only)
-- ============================================================================

create table if not exists public.service_availability_slots (
  id uuid primary key default gen_random_uuid(),
  channel text not null check (channel in ('workshop', 'mobile')),
  slot_date date not null,
  start_time time not null,
  end_time time not null,
  window_label text not null,
  capacity integer not null default 1 check (capacity > 0),
  booked_count integer not null default 0 check (booked_count >= 0 and booked_count <= capacity),
  zone_name text,
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (channel, slot_date, start_time, end_time)
);

create index if not exists idx_service_slots_lookup
  on public.service_availability_slots (channel, slot_date, is_active);

-- ============================================================================
-- PART E: Service Bookings & Audit Trail
-- ============================================================================

create table if not exists public.service_bookings (
  id uuid primary key default gen_random_uuid(),
  booking_reference text not null unique,
  channel text not null check (channel in ('workshop', 'mobile')),
  booking_kind text not null default 'booking_request'
    check (booking_kind in ('confirmed_appointment', 'booking_request')),
  status text not null default 'pending_review'
    check (status in ('pending_review', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rescheduled')),
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  bike_id uuid references public.customer_bikes(id) on delete set null,
  bike_type text not null,
  bike_manufacturer text,
  bike_model text,
  bike_year integer check (bike_year is null or (bike_year >= 1970 and bike_year <= 2100)),
  bike_serial_number text,
  bike_notes text,
  service_plan_id uuid references public.service_plans(id) on delete set null,
  service_catalog_id uuid references public.service_catalog(id) on delete set null,
  selected_service_title text not null,
  issue_description text not null,
  photo_paths jsonb not null default '[]'::jsonb,
  slot_id uuid references public.service_availability_slots(id) on delete set null,
  requested_date date,
  requested_window text,
  -- Mobile-specific fields
  service_postcode text,
  service_address_line1 text,
  service_address_line2 text,
  service_city text,
  parking_access_notes text,
  area_id uuid references public.mobile_service_areas(id) on delete set null,
  travel_surcharge_gbp numeric(10, 2) not null default 0,
  -- Commercial & completion tracking
  quoted_labour_gbp numeric(10, 2),
  parts_estimate_gbp numeric(10, 2),
  service_notes text,
  completed_work_summary text,
  linked_service_record_id uuid references public.bike_service_records(id) on delete set null,
  duplicate_guard_key text,
  cancellation_reason text,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_service_bookings_customer
  on public.service_bookings (customer_id, created_at desc);

create index if not exists idx_service_bookings_status
  on public.service_bookings (channel, status, requested_date asc);

create unique index if not exists idx_service_bookings_duplicate_guard
  on public.service_bookings (duplicate_guard_key)
  where duplicate_guard_key is not null and status not in ('cancelled', 'completed');

create table if not exists public.service_booking_events (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.service_bookings(id) on delete cascade,
  event_type text not null,
  previous_status text,
  new_status text,
  note text,
  actor_type text not null check (actor_type in ('customer', 'admin', 'system')),
  actor_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists idx_service_booking_events_booking
  on public.service_booking_events (booking_id, created_at asc);

-- ============================================================================
-- PART F: Atomic Slot Reservation & Release RPCs (service_role only)
-- ============================================================================

create or replace function public.reserve_service_slot(p_slot_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_updated integer;
begin
  update public.service_availability_slots
  set booked_count = booked_count + 1,
      updated_at = now()
  where id = p_slot_id
    and is_active = true
    and booked_count < capacity
    and slot_date >= current_date;

  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$$;

create or replace function public.release_service_slot(p_slot_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.service_availability_slots
  set booked_count = greatest(0, booked_count - 1),
      updated_at = now()
  where id = p_slot_id;
end;
$$;

revoke all on function public.reserve_service_slot(uuid) from public, anon, authenticated;
revoke all on function public.release_service_slot(uuid) from public, anon, authenticated;
grant execute on function public.reserve_service_slot(uuid) to service_role;
grant execute on function public.release_service_slot(uuid) to service_role;

-- ============================================================================
-- PART G: Row Level Security Policies
-- ============================================================================

alter table public.service_categories enable row level security;
alter table public.service_catalog enable row level security;
alter table public.service_plans enable row level security;
alter table public.mobile_service_areas enable row level security;
alter table public.mobile_area_enquiries enable row level security;
alter table public.service_availability_slots enable row level security;
alter table public.service_bookings enable row level security;
alter table public.service_booking_events enable row level security;

-- Public read of active service catalogue, plans, coverage areas, and future slots
create policy "Public read active service_categories" on public.service_categories
  for select using (is_active = true or public.admin_has_permission('products:read'));

create policy "Public read active service_catalog" on public.service_catalog
  for select using (is_active = true or public.admin_has_permission('products:read'));

create policy "Public read active service_plans" on public.service_plans
  for select using (is_active = true or public.admin_has_permission('products:read'));

create policy "Public read active mobile_service_areas" on public.mobile_service_areas
  for select using (is_active = true or public.admin_has_permission('settings:read'));

create policy "Public read future service_availability_slots" on public.service_availability_slots
  for select using (
    (is_active = true and slot_date >= current_date and booked_count < capacity)
    or public.admin_has_permission('orders:read')
  );

-- Admin write policies
create policy "Admin manage service_categories" on public.service_categories
  for all using (public.admin_has_permission('products:write'))
  with check (public.admin_has_permission('products:write'));

create policy "Admin manage service_catalog" on public.service_catalog
  for all using (public.admin_has_permission('products:write'))
  with check (public.admin_has_permission('products:write'));

create policy "Admin manage service_plans" on public.service_plans
  for all using (public.admin_has_permission('products:write'))
  with check (public.admin_has_permission('products:write'));

create policy "Admin manage mobile_service_areas" on public.mobile_service_areas
  for all using (public.admin_has_permission('settings:manage'))
  with check (public.admin_has_permission('settings:manage'));

create policy "Admin manage service_availability_slots" on public.service_availability_slots
  for all using (public.admin_has_permission('orders:fulfil'))
  with check (public.admin_has_permission('orders:fulfil'));

-- Out-of-area enquiries: Admin read/manage
create policy "Admin read mobile_area_enquiries" on public.mobile_area_enquiries
  for select using (public.admin_has_permission('leads:read'));

create policy "Admin update mobile_area_enquiries" on public.mobile_area_enquiries
  for update using (public.admin_has_permission('leads:write'))
  with check (public.admin_has_permission('leads:write'));

-- Bookings: strict customer & admin isolation
create policy "Admin read service_bookings" on public.service_bookings
  for select using (public.admin_has_permission('orders:read'));

create policy "Admin manage service_bookings" on public.service_bookings
  for all using (public.admin_has_permission('orders:fulfil'))
  with check (public.admin_has_permission('orders:fulfil'));

create policy "Customer read own service_bookings" on public.service_bookings
  for select using (customer_id = public.current_customer_id());

create policy "Admin read service_booking_events" on public.service_booking_events
  for select using (public.admin_has_permission('orders:read'));

create policy "Customer read own service_booking_events" on public.service_booking_events
  for select using (
    exists (
      select 1 from public.service_bookings b
      where b.id = booking_id and b.customer_id = public.current_customer_id()
    )
  );

-- ============================================================================
-- PART H: Seed Baseline Service Categories, Plans, Repairs & Coverage Areas
-- Note: Prices and durations remain NULL (is_price_confirmed = false) until
-- commercially approved in Admin -> Workshop & Mobile Services.
-- ============================================================================

insert into public.service_categories (slug, name, description, sort_order)
values
  ('brakes', 'Brake Servicing & Hydraulics', 'Pad replacement, rotor alignment, cable replacement, and hydraulic brake bleeding.', 1),
  ('drivetrain', 'Drivetrain & Shifting', 'Gear indexing, hanger alignment, chain, cassette, and chainring replacement.', 2),
  ('tyres-wheels', 'Tyres, Tubeless & Wheels', 'Puncture repairs, tubeless setup, spoke replacement, and wheel truing.', 3),
  ('bearings-chassis', 'Bearings, Headset & Bottom Bracket', 'Headset, bottom bracket, and frame pivot bearing assessment and replacement.', 4),
  ('suspension', 'Suspension & Dropper Posts', 'Lower-leg servicing, air-can servicing, and damper diagnostics where workshop tooling is confirmed.', 5),
  ('ebike-assembly', 'E-Bike Mechanicals & Assembly', 'E-bike mechanical servicing, boxed bike assembly, component fitting, and safety checks.', 6)
on conflict (slug) do nothing;

insert into public.service_plans (
  slug, tier_code, channel, name, tagline, intended_customer, recommended_frequency,
  is_price_confirmed, is_duration_confirmed, workshop_capability_verified,
  inclusions_json, exclusions_json, sort_order
)
values
  (
    'workshop-essential', 'essential', 'workshop', 'Essential',
    'Routine inspection and adjustment.',
    'Regular commuters, leisure riders, and seasonal check-ups before a big ride.',
    'Every 3 to 6 months or after wet-weather mileage.',
    false, false, true,
    '["Full M-check safety inspection","Brake inspection, pad wear check, and caliper/cable adjustment","Gear indexing and derailleur hanger visual check","Drivetrain wear measurement (chain gauge) and external lubrication","Tyre pressure, tread, and sidewall inspection","Wheel spoke tension check and basic lateral true assessment","Headset and bottom bracket play check","Critical fastener torque check to manufacturer specification"]'::jsonb,
    '["Replacement parts, cables, pads, chains, or cassettes","Hydraulic brake bleeding","Hub, headset, or bottom bracket bearing replacement","Suspension fork or rear shock strip-down"]'::jsonb,
    1
  ),
  (
    'workshop-performance', 'performance', 'workshop', 'Performance',
    'More comprehensive servicing for regular riders.',
    'Keen trail, road, and gravel riders putting in consistent weekly mileage.',
    'Every 6 months or 1,000 miles.',
    false, false, true,
    '["Everything in Essential","Drivetrain removal and deep ultrasonic/solvent clean","Trueing of both wheels in a workshop truing stand","Hub bearing assessment and preload adjustment","Headset and bottom bracket strip, clean, and re-grease (where serviceable)","Torque check across cockpit, stem, seatpost, cranks, and axles","Detailed written workshop inspection report"]'::jsonb,
    '["Replacement bearings, cables, brake pads, chains, or cassettes","Hydraulic brake fluid flush/bleed (quoted as add-on)","Suspension internal servicing","Frame pivot bearing replacement"]'::jsonb,
    2
  ),
  (
    'workshop-complete', 'complete', 'workshop', 'Complete',
    'Comprehensive maintenance and component assessment.',
    'Enduro, gravel, and high-mileage riders preparing for events or post-winter reset.',
    'Annually or after heavy winter/alpine riding.',
    false, false, true,
    '["Everything in Performance","Full strip-down to bare frame inspection","Gear cable and outer housing replacement labour (parts charged separately)","Hydraulic brake bleed assessment and caliper piston clean/alignment","Full bearing assessment (headset, bottom bracket, hubs, and linkage pivots)","Tubeless sealant refresh labour (sealant charged separately)","Comprehensive post-service test ride and safety sign-off"]'::jsonb,
    '["Replacement bearings, rotors, pads, tyres, and drivetrain components","Full suspension damper rebuilds (subject to specialist tooling confirmation)","E-bike proprietary motor firmware updates unless authorised"]'::jsonb,
    3
  ),
  (
    'workshop-premium-overhaul', 'premium_overhaul', 'workshop', 'Premium Overhaul',
    'Extensive servicing and overhaul, subject to actual workshop capabilities.',
    'Full-suspension mountain bikes, race machines, and custom builds needing a ground-up rebuild.',
    'Annually for aggressive trail, enduro, and race bikes.',
    false, false, false,
    '["Full frame-up strip, clean, and structural inspection","Complete drivetrain, brake, and cockpit rebuild labour","Full bearing inspection and replacement labour (bearings charged separately)","Precision wheel truing and tension balancing","Dropper post and suspension inspection (specialist damper rebuilds subject to confirmed workshop capability)","Recorded service dossier entry in your Peak Bikes Garage"]'::jsonb,
    '["All replacement parts, bearings, seals, fluids, and consumables","Specialist suspension damper rebuilds where factory service centre tooling is required"]'::jsonb,
    4
  ),
  (
    'mobile-essential', 'essential', 'mobile', 'Mobile Essential',
    'Doorstep safety inspection and tuning at your home or workplace.',
    'Riders who want a thorough safety and tuning check without transporting their bike.',
    'Every 3 to 6 months.',
    false, false, true,
    '["Full M-check safety inspection at your home or workplace","Brake inspection and cable/caliper adjustment","Gear indexing and limit screw adjustment","Chain wear check and drivetrain lubrication","Tyre pressure and sidewall inspection","Headset and bottom bracket play check","Torque check on stem, bars, seatpost, and wheels"]'::jsonb,
    '["Workshop-only frame-up strip-downs and suspension damper rebuilds","Replacement parts and consumables","Hydraulic brake bleeding where specialist bench tooling is required"]'::jsonb,
    1
  ),
  (
    'mobile-performance', 'performance', 'mobile', 'Mobile Performance',
    'Comprehensive mobile drivetrain, brake, and wheel servicing.',
    'Regular riders wanting full mechanical tuning delivered to their driveway or office.',
    'Every 6 months.',
    false, false, true,
    '["Everything in Mobile Essential","On-site drivetrain deep clean and degrease","Lateral wheel truing and spoke tension check","Brake caliper alignment and pad replacement labour","Gear cable replacement labour (parts charged separately)","Bearing assessment across headset, bottom bracket, and hubs","Digital service report saved to your Peak Bikes account"]'::jsonb,
    '["Full frame-up strip-down or pivot bearing press work","Suspension fork/shock internal overhauls","E-bike proprietary motor diagnostics"]'::jsonb,
    2
  ),
  (
    'mobile-complete', 'complete', 'mobile', 'Mobile Complete',
    'Full-service mobile overhaul for well-ridden bikes.',
    'Riders seeking maximum mechanical refresh without visiting the Chesterfield workshop.',
    'Annually.',
    false, false, true,
    '["Everything in Mobile Performance","Comprehensive component wear audit","Brake fluid bleed labour (supported Shimano/SRAM systems)","Tubeless sealant top-up and valve check labour","Headset and bottom bracket service labour (where accessible on-site)","Full safety sign-off and maintenance schedule update"]'::jsonb,
    '["Replacement parts, fluids, and consumables","Complex frame pivot bearing extraction or facing/chasing","Specialist suspension rebuilds"]'::jsonb,
    3
  )
on conflict (slug) do nothing;

insert into public.mobile_service_areas (postcode_prefix, zone_name, towns_covered, travel_surcharge_gbp, is_active, notes)
values
  ('S40', 'Chesterfield Central & West', 'Chesterfield, Brampton, Walton', 0.00, true, 'Primary Chesterfield mobile workshop zone.'),
  ('S41', 'Chesterfield North & Hasland', 'Chesterfield, Hasland, Old Whittington', 0.00, true, 'Home base zone near Unit 2 Old Brick Works Lane.'),
  ('S42', 'Chesterfield South & Clay Cross', 'Wingerworth, Clay Cross, Tupton, Holymoorside', 0.00, true, 'Core mobile coverage area.'),
  ('S43', 'Staveley & Barlborough', 'Staveley, Clowne, Barlborough, Eckington', 0.00, true, 'Core mobile coverage area.'),
  ('S45', 'Dronfield & North Derbyshire', 'Dronfield, Coal Aston, Holmesfield', 0.00, true, 'Core mobile coverage area.'),
  ('DE4', 'Matlock & Peak Edge', 'Matlock, Darley Dale, Wirksworth', 0.00, true, 'Peak District edge mobile coverage zone.'),
  ('DE45', 'Bakewell & Chatsworth', 'Bakewell, Baslow, Hathersage edge', 0.00, true, 'Peak District mobile coverage zone.')
on conflict (postcode_prefix) do nothing;
