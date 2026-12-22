-- Store Settings table for configurable storefront features (including Trail Assistant Chatbot)
create table if not exists public.store_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.store_settings enable row level security;

-- Public storefront can read non-sensitive storefront settings (e.g. chatbot config)
drop policy if exists "Public can read chatbot store settings" on public.store_settings;
create policy "Public can read chatbot store settings"
  on public.store_settings
  for select
  using (key in ('chatbot'));

-- Admins with settings:read can view all store settings
drop policy if exists "Admins can read store settings" on public.store_settings;
create policy "Admins can read store settings"
  on public.store_settings
  for select
  using (public.admin_has_permission('settings:read'));

-- Admins with settings:manage can insert/update store settings
drop policy if exists "Admins can manage store settings" on public.store_settings;
create policy "Admins can manage store settings"
  on public.store_settings
  for all
  using (public.admin_has_permission('settings:manage'))
  with check (public.admin_has_permission('settings:manage'));

insert into public.store_settings (key, value)
values (
  'chatbot',
  '{
    "enabled": true,
    "name": "Sam",
    "roleTitle": "Trail Specialist",
    "avatarUrl": null,
    "launcherLabel": "Ask Sam",
    "proactiveNudgesEnabled": true,
    "welcomeMessage": "Hey! I''m Sam, your Peak Bikes trail specialist. Whether you''re sizing up a new mountain bike, checking component compatibility, or exploring 0% finance, just ask."
  }'::jsonb
)
on conflict (key) do nothing;
