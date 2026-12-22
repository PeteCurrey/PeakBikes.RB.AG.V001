-- AI Shopping Assistant Governance, Analytics, Security Events & Research Cache
-- Strictly separates aggregate operational telemetry from customer PII.

create table if not exists public.ai_assistant_events (
  id uuid primary key default gen_random_uuid(),
  session_hash text not null,
  event_type text not null check (event_type in ('chat_turn', 'external_research', 'human_escalation', 'product_click', 'feedback')),
  page_type text,
  intent text,
  used_external_research boolean not null default false,
  research_failed boolean not null default false,
  escalated_to_human boolean not null default false,
  latency_ms integer,
  token_count integer default 0,
  estimated_cost_gbp numeric(10, 6) default 0,
  feedback_rating smallint check (feedback_rating in (-1, 1)),
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_assistant_events_created_at
  on public.ai_assistant_events (created_at desc);

alter table public.ai_assistant_events enable row level security;

drop policy if exists "Admins can read ai_assistant_events" on public.ai_assistant_events;
create policy "Admins can read ai_assistant_events"
  on public.ai_assistant_events
  for select
  using (public.admin_has_permission('analytics:read') or public.admin_has_permission('settings:read'));

create table if not exists public.ai_security_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('prompt_injection', 'rate_limit', 'blocked_domain', 'unauthorised_action', 'high_risk_escalation')),
  severity text not null default 'medium' check (severity in ('low', 'medium', 'high')),
  detail text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_security_events_created_at
  on public.ai_security_events (created_at desc);

alter table public.ai_security_events enable row level security;

drop policy if exists "Admins can read ai_security_events" on public.ai_security_events;
create policy "Admins can read ai_security_events"
  on public.ai_security_events
  for select
  using (public.admin_has_permission('audit:read') or public.admin_has_permission('settings:read'));

create table if not exists public.ai_research_cache (
  query_hash text primary key,
  query_text text not null,
  provider text not null,
  results_json jsonb not null default '[]'::jsonb,
  retrieved_at timestamptz not null default now(),
  expires_at timestamptz not null
);

alter table public.ai_research_cache enable row level security;

drop policy if exists "Admins can read ai_research_cache" on public.ai_research_cache;
create policy "Admins can read ai_research_cache"
  on public.ai_research_cache
  for select
  using (public.admin_has_permission('settings:read'));

create table if not exists public.ai_prompt_versions (
  id uuid primary key default gen_random_uuid(),
  version_label text not null,
  system_prompt text not null,
  is_active boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.ai_prompt_versions enable row level security;

drop policy if exists "Admins can manage ai_prompt_versions" on public.ai_prompt_versions;
create policy "Admins can manage ai_prompt_versions"
  on public.ai_prompt_versions
  for all
  using (public.admin_has_permission('settings:manage'))
  with check (public.admin_has_permission('settings:manage'));
