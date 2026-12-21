-- Migration 0018: Bike Ownership & Lifecycle Management
-- Depends on: 202612210001 through 202612210017
-- Do NOT apply directly to production without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Customer Bikes Registry
-- ============================================================================

create table if not exists public.customer_bikes (
  id uuid primary key default gen_random_uuid(),
  ownership_reference text not null unique,
  customer_id uuid not null references public.customers(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  order_item_id uuid references public.order_items(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  manufacturer text not null,
  model text not null,
  model_year integer check (model_year is null or (model_year >= 1970 and model_year <= 2100)),
  bike_category text not null default 'mtb'
    check (bike_category in ('mtb', 'road', 'gravel', 'emtb', 'hybrid', 'bmx', 'kids', 'other')),
  frame_size text,
  colour text,
  frame_serial_number text,
  purchase_date date,
  purchase_source text not null default 'external'
    check (purchase_source in ('peak_bikes', 'external')),
  purchase_location text,
  original_retailer text,
  registration_date timestamptz not null default now(),
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'verified', 'rejected', 'requires_info')),
  verified_at timestamptz,
  verified_by uuid references auth.users(id) on delete set null,
  verification_notes text,
  warranty_status text not null default 'none'
    check (warranty_status in ('none', 'recorded', 'registered', 'verified', 'manufacturer_confirmed', 'expired', 'claim_open')),
  is_primary boolean not null default false,
  image_url text,
  specs_snapshot jsonb not null default '{}'::jsonb,
  registration_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customer_bikes_customer
  on public.customer_bikes (customer_id, created_at desc);

create index if not exists idx_customer_bikes_verification
  on public.customer_bikes (verification_status, created_at desc);

create index if not exists idx_customer_bikes_order
  on public.customer_bikes (order_id) where order_id is not null;

-- Prevent duplicate active serial numbers across the registry
create unique index if not exists idx_customer_bikes_unique_serial
  on public.customer_bikes (lower(trim(frame_serial_number)))
  where frame_serial_number is not null
    and trim(frame_serial_number) <> ''
    and verification_status <> 'rejected';

-- ============================================================================
-- PART B: Bike Ownership & Verification Audit History
-- ============================================================================

create table if not exists public.bike_ownership_history (
  id uuid primary key default gen_random_uuid(),
  bike_id uuid not null references public.customer_bikes(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  event_type text not null
    check (event_type in ('registered', 'verification_updated', 'transfer_requested', 'transferred', 'details_updated')),
  previous_status text,
  new_status text,
  note text,
  actor_type text not null check (actor_type in ('customer', 'admin', 'system')),
  actor_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists idx_bike_ownership_history_bike
  on public.bike_ownership_history (bike_id, created_at asc);

-- ============================================================================
-- PART C: Bike Components Register (Preserves Full Replacement History)
-- ============================================================================

create table if not exists public.bike_components (
  id uuid primary key default gen_random_uuid(),
  bike_id uuid not null references public.customer_bikes(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  category text not null
    check (category in ('fork', 'rear_shock', 'brakes', 'drivetrain', 'wheels', 'tyres', 'dropper_post', 'handlebars', 'saddle', 'other')),
  manufacturer text not null,
  model text not null,
  serial_number text,
  origin_type text not null default 'original'
    check (origin_type in ('original', 'upgrade', 'replacement')),
  status text not null default 'active'
    check (status in ('active', 'replaced', 'removed')),
  installed_at date,
  last_serviced_at date,
  replaced_at date,
  replaced_by_component_id uuid references public.bike_components(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bike_components_bike
  on public.bike_components (bike_id, status, created_at desc);

create index if not exists idx_bike_components_customer
  on public.bike_components (customer_id);

-- ============================================================================
-- PART D: Bike Warranty Records
-- ============================================================================

create table if not exists public.bike_warranties (
  id uuid primary key default gen_random_uuid(),
  bike_id uuid not null references public.customer_bikes(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  component_id uuid references public.bike_components(id) on delete set null,
  warranty_scope text not null default 'bike'
    check (warranty_scope in ('bike', 'manufacturer', 'product', 'component')),
  warranty_provider text not null,
  warranty_type text not null,
  warranty_reference text,
  start_date date,
  end_date date,
  coverage_description text,
  proof_document_id uuid references public.order_documents(id) on delete set null,
  status text not null default 'recorded'
    check (status in (
      'recorded',
      'registration_submitted',
      'registration_verified',
      'manufacturer_confirmed',
      'claim_submitted',
      'claim_resolved',
      'expired'
    )),
  verified_by uuid references auth.users(id) on delete set null,
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bike_warranties_bike
  on public.bike_warranties (bike_id, created_at desc);

create index if not exists idx_bike_warranties_customer
  on public.bike_warranties (customer_id);

-- ============================================================================
-- PART E: Bike Service History
-- ============================================================================

create table if not exists public.bike_service_records (
  id uuid primary key default gen_random_uuid(),
  service_reference text not null unique,
  bike_id uuid not null references public.customer_bikes(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  service_date date not null,
  service_type text not null,
  service_provider text not null,
  work_performed text not null,
  parts_replaced text,
  service_notes text,
  document_id uuid references public.order_documents(id) on delete set null,
  verification_status text not null default 'customer_submitted'
    check (verification_status in (
      'customer_submitted',
      'documentation_provided',
      'admin_verified',
      'approved_provider_verified'
    )),
  recorded_by_type text not null default 'customer'
    check (recorded_by_type in ('customer', 'admin')),
  recorded_by_id uuid,
  verified_by uuid references auth.users(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bike_service_records_bike
  on public.bike_service_records (bike_id, service_date desc);

create index if not exists idx_bike_service_records_customer
  on public.bike_service_records (customer_id);

-- ============================================================================
-- PART F: Maintenance Recommendations & Per-Bike Maintenance Tasks
-- ============================================================================

create table if not exists public.maintenance_recommendations (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null
    check (category in ('general', 'suspension', 'drivetrain', 'brakes', 'wheels')),
  bike_category text,
  manufacturer text,
  component_category text,
  interval_days integer check (interval_days is null or interval_days > 0),
  interval_hours integer check (interval_hours is null or interval_hours > 0),
  guidance_source text not null default 'general_recommendation'
    check (guidance_source in ('manufacturer_guidance', 'general_recommendation')),
  instructions text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_maintenance_recommendations_active
  on public.maintenance_recommendations (is_active, category);

create table if not exists public.bike_maintenance_tasks (
  id uuid primary key default gen_random_uuid(),
  bike_id uuid not null references public.customer_bikes(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  recommendation_id uuid references public.maintenance_recommendations(id) on delete set null,
  component_id uuid references public.bike_components(id) on delete set null,
  title text not null,
  category text not null
    check (category in ('general', 'suspension', 'drivetrain', 'brakes', 'wheels')),
  guidance_source text not null default 'general_recommendation'
    check (guidance_source in ('manufacturer_guidance', 'general_recommendation')),
  interval_days integer check (interval_days is null or interval_days > 0),
  last_completed_at date,
  next_due_at date,
  status text not null default 'upcoming'
    check (status in ('upcoming', 'due_soon', 'overdue', 'completed')),
  completion_notes text,
  document_id uuid references public.order_documents(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bike_maintenance_tasks_bike
  on public.bike_maintenance_tasks (bike_id, next_due_at asc);

create index if not exists idx_bike_maintenance_tasks_customer
  on public.bike_maintenance_tasks (customer_id, status);

-- ============================================================================
-- PART G: Extend Existing Document & Support Infrastructure (No Duplication)
-- ============================================================================

alter table public.order_documents
  drop constraint if exists order_documents_doc_type_check;

alter table public.order_documents
  add constraint order_documents_doc_type_check check (
    doc_type in (
      'invoice',
      'receipt',
      'credit_note',
      'refund_confirmation',
      'return_label',
      'warranty_certificate',
      'ownership_record',
      'service_record',
      'proof_of_purchase',
      'warranty_registration',
      'bike_photo',
      'maintenance_receipt',
      'other'
    )
  );

alter table public.order_documents
  add column if not exists bike_id uuid references public.customer_bikes(id) on delete set null,
  add column if not exists warranty_id uuid references public.bike_warranties(id) on delete set null,
  add column if not exists service_record_id uuid references public.bike_service_records(id) on delete set null,
  add column if not exists component_id uuid references public.bike_components(id) on delete set null;

create index if not exists idx_order_documents_bike
  on public.order_documents (bike_id) where bike_id is not null;

alter table public.support_tickets
  add column if not exists bike_id uuid references public.customer_bikes(id) on delete set null;

-- ============================================================================
-- PART H: Row Level Security Policies (Strict Customer & Admin Isolation)
-- ============================================================================

alter table public.customer_bikes enable row level security;
alter table public.bike_ownership_history enable row level security;
alter table public.bike_components enable row level security;
alter table public.bike_warranties enable row level security;
alter table public.bike_service_records enable row level security;
alter table public.maintenance_recommendations enable row level security;
alter table public.bike_maintenance_tasks enable row level security;

-- customer_bikes
drop policy if exists "Admin read customer_bikes" on public.customer_bikes;
create policy "Admin read customer_bikes" on public.customer_bikes
  for select using (public.admin_has_permission('customers:read'));

drop policy if exists "Customer read own customer_bikes" on public.customer_bikes;
create policy "Customer read own customer_bikes" on public.customer_bikes
  for select using (customer_id = public.current_customer_id());

-- bike_ownership_history
drop policy if exists "Admin read bike_ownership_history" on public.bike_ownership_history;
create policy "Admin read bike_ownership_history" on public.bike_ownership_history
  for select using (public.admin_has_permission('customers:read'));

drop policy if exists "Customer read own bike_ownership_history" on public.bike_ownership_history;
create policy "Customer read own bike_ownership_history" on public.bike_ownership_history
  for select using (
    exists (
      select 1 from public.customer_bikes b
      where b.id = bike_id and b.customer_id = public.current_customer_id()
    )
  );

-- bike_components
drop policy if exists "Admin read bike_components" on public.bike_components;
create policy "Admin read bike_components" on public.bike_components
  for select using (public.admin_has_permission('customers:read'));

drop policy if exists "Customer read own bike_components" on public.bike_components;
create policy "Customer read own bike_components" on public.bike_components
  for select using (customer_id = public.current_customer_id());

-- bike_warranties
drop policy if exists "Admin read bike_warranties" on public.bike_warranties;
create policy "Admin read bike_warranties" on public.bike_warranties
  for select using (public.admin_has_permission('customers:read'));

drop policy if exists "Customer read own bike_warranties" on public.bike_warranties;
create policy "Customer read own bike_warranties" on public.bike_warranties
  for select using (customer_id = public.current_customer_id());

-- bike_service_records
drop policy if exists "Admin read bike_service_records" on public.bike_service_records;
create policy "Admin read bike_service_records" on public.bike_service_records
  for select using (public.admin_has_permission('customers:read'));

drop policy if exists "Customer read own bike_service_records" on public.bike_service_records;
create policy "Customer read own bike_service_records" on public.bike_service_records
  for select using (customer_id = public.current_customer_id());

-- maintenance_recommendations (read-only catalogue of general/admin recommendations)
drop policy if exists "Read active maintenance_recommendations" on public.maintenance_recommendations;
create policy "Read active maintenance_recommendations" on public.maintenance_recommendations
  for select using (is_active = true or public.admin_has_permission('products:read'));

-- bike_maintenance_tasks
drop policy if exists "Admin read bike_maintenance_tasks" on public.bike_maintenance_tasks;
create policy "Admin read bike_maintenance_tasks" on public.bike_maintenance_tasks
  for select using (public.admin_has_permission('customers:read'));

drop policy if exists "Customer read own bike_maintenance_tasks" on public.bike_maintenance_tasks;
create policy "Customer read own bike_maintenance_tasks" on public.bike_maintenance_tasks
  for select using (customer_id = public.current_customer_id());

-- Seed baseline general maintenance recommendations (explicitly marked general_recommendation)
insert into public.maintenance_recommendations (title, category, interval_days, guidance_source, instructions)
select v.title, v.category, v.interval_days, 'general_recommendation', v.instructions
from (
  values
    ('General Bike & Bolt Torque Inspection', 'general', 90, 'General recommendation: check stem, bar, axle, and suspension pivot bolts to manufacturer torque specs.'),
    ('Fork Lower-Leg Service Check', 'suspension', 180, 'General recommendation: inspect stanchions and seals; consult fork manufacturer service schedule for exact hour intervals.'),
    ('Chain Wear & Drivetrain Check', 'drivetrain', 60, 'General recommendation: measure chain elongation with a wear gauge and inspect cassette/chainring teeth.'),
    ('Brake Pad & Rotor Inspection', 'brakes', 60, 'General recommendation: check pad compound thickness and rotor straightness before wet or alpine rides.'),
    ('Tubeless Sealant Top-Up & Tyre Check', 'wheels', 90, 'General recommendation: refresh tubeless sealant and inspect sidewalls for cuts or dry rot.')
) as v(title, category, interval_days, instructions)
where not exists (select 1 from public.maintenance_recommendations);
