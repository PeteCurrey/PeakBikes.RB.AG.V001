-- CD-010: Unified AI Bike Builder, Compatibility Rules & Telemetry
-- Preserves strict customer isolation and admin-only rule governance.

create table if not exists public.ai_bike_builds (
  id uuid primary key default gen_random_uuid(),
  customer_auth_user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Custom Trail Build',
  discipline text,
  frame_size text,
  budget_gbp numeric(10, 2),
  base_bike_slug text,
  component_slugs jsonb not null default '[]'::jsonb,
  estimated_total_gbp numeric(10, 2) not null default 0,
  compatibility_status text not null default 'UNVERIFIED' check (compatibility_status in ('COMPATIBLE', 'INCOMPATIBLE', 'UNVERIFIED')),
  retention_expires_at timestamptz not null default (now() + interval '30 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.ai_bike_builds enable row level security;

drop policy if exists "Customers manage own ai_bike_builds" on public.ai_bike_builds;
create policy "Customers manage own ai_bike_builds"
  on public.ai_bike_builds
  for all
  using (auth.uid() = customer_auth_user_id)
  with check (auth.uid() = customer_auth_user_id);

drop policy if exists "Admins can read ai_bike_builds" on public.ai_bike_builds;
create policy "Admins can read ai_bike_builds"
  on public.ai_bike_builds
  for select
  using (public.admin_has_permission('analytics:read') or public.admin_has_permission('settings:read'));

create table if not exists public.ai_compatibility_rules (
  id uuid primary key default gen_random_uuid(),
  rule_key text unique not null,
  dimension text not null,
  description text not null,
  tolerance_json jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.ai_compatibility_rules enable row level security;

drop policy if exists "Public can read active ai_compatibility_rules" on public.ai_compatibility_rules;
create policy "Public can read active ai_compatibility_rules"
  on public.ai_compatibility_rules
  for select
  using (is_active = true);

drop policy if exists "Admins manage ai_compatibility_rules" on public.ai_compatibility_rules;
create policy "Admins manage ai_compatibility_rules"
  on public.ai_compatibility_rules
  for all
  using (public.admin_has_permission('settings:manage'))
  with check (public.admin_has_permission('settings:manage'));

insert into public.ai_compatibility_rules (rule_key, dimension, description, tolerance_json, is_active)
values
  ('wheel_diameter_match', 'wheel_diameter', 'Fork, wheelset, and tyre diameter must match frame wheel size (Mullet allows 29" front).', '{"allowMulletFront29": true}'::jsonb, true),
  ('fork_travel_tolerance', 'suspension_travel', 'Replacement fork travel must stay within +/-20mm of stock frame travel.', '{"maxDeltaMm": 20}'::jsonb, true),
  ('boost_axle_match', 'axle_hub_spacing', 'Boost 148x12 rear / 110x15 front spacing must align between frame, fork, and wheels.', '{}'::jsonb, true),
  ('drivetrain_speed_match', 'drivetrain_speed', 'Groupset speed count must match frame/wheelset freehub specification.', '{}'::jsonb, true),
  ('cockpit_clamp_match', 'cockpit_clamp', 'Handlebar and stem clamp diameter (31.8mm vs 35mm) must match.', '{}'::jsonb, true)
on conflict (rule_key) do nothing;

create table if not exists public.ai_compatibility_events (
  id uuid primary key default gen_random_uuid(),
  base_bike_slug text,
  component_slug text not null,
  status text not null check (status in ('COMPATIBLE', 'INCOMPATIBLE', 'UNVERIFIED')),
  reason text,
  created_at timestamptz not null default now()
);

alter table public.ai_compatibility_events enable row level security;

drop policy if exists "Admins read ai_compatibility_events" on public.ai_compatibility_events;
create policy "Admins read ai_compatibility_events"
  on public.ai_compatibility_events
  for select
  using (public.admin_has_permission('analytics:read') or public.admin_has_permission('settings:read'));
