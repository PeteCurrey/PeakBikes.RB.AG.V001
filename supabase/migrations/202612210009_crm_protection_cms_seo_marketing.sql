-- Migration 0009: CRM Customer Protection, CMS Blocks/Scheduling, SEO Audits & Marketing (PROMPT 006/007)
-- Depends on: 202612210007_crm_leads_consent_privacy.sql, 202612210008_cms_seo_redirects.sql
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- 1. Harden upsert_customer_safe: unauthenticated contexts NEVER overwrite existing customer PII
create or replace function public.upsert_customer_safe(
  p_email text,
  p_first_name text default null,
  p_last_name text default null,
  p_phone text default null,
  p_is_verified_context boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(p_email));
  v_id uuid;
begin
  insert into public.customers (email, first_name, last_name, phone)
  values (v_email, p_first_name, p_last_name, p_phone)
  on conflict (email) do update set
    first_name = case
      when p_is_verified_context then coalesce(excluded.first_name, public.customers.first_name)
      else public.customers.first_name
    end,
    last_name = case
      when p_is_verified_context then coalesce(excluded.last_name, public.customers.last_name)
      else public.customers.last_name
    end,
    phone = case
      when p_is_verified_context then coalesce(excluded.phone, public.customers.phone)
      else public.customers.phone
    end,
    updated_at = now()
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.upsert_customer_safe(text, text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.upsert_customer_safe(text, text, text, text, boolean) to service_role;

-- 2. Extend CMS Pages for scheduled publishing & reusable content blocks
alter table public.cms_pages
  drop constraint if exists cms_pages_status_check;

alter table public.cms_pages
  add constraint cms_pages_status_check
  check (status in ('draft', 'scheduled', 'published', 'archived'));

alter table public.cms_pages
  add column if not exists scheduled_publish_at timestamptz,
  add column if not exists blocks_json jsonb not null default '[]'::jsonb;

-- 3. SEO Audit History
create table if not exists public.seo_audit_history (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id text not null,
  health_score int not null check (health_score >= 0 and health_score <= 100),
  issues jsonb not null default '[]'::jsonb,
  source text not null default 'local_check' check (source in ('local_check', 'pagespeed_api', 'gsc_api')),
  audited_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. Marketing, Discounts, Promotions & Campaigns (PROMPT 007)
create table if not exists public.discounts (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  title text not null,
  discount_type text not null check (discount_type in ('percentage', 'fixed_gbp', 'free_shipping')),
  value numeric(10, 2) not null check (value >= 0),
  min_order_gbp numeric(10, 2) not null default 0 check (min_order_gbp >= 0),
  max_uses int check (max_uses is null or max_uses > 0),
  uses_count int not null default 0 check (uses_count >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  channel text not null default 'onsite' check (channel in ('onsite', 'email', 'social', 'ppc', 'affiliate')),
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'active', 'ended', 'paused')),
  budget_gbp numeric(10, 2) check (budget_gbp >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  notes text,
  created_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- RLS
alter table public.seo_audit_history enable row level security;
alter table public.discounts enable row level security;
alter table public.campaigns enable row level security;

create policy "Admin read seo_audit_history" on public.seo_audit_history
  for select using (public.admin_has_permission('seo:read'));

create policy "Admin read discounts" on public.discounts
  for select using (public.admin_has_permission('marketing:read'));

create policy "Admin read campaigns" on public.campaigns
  for select using (public.admin_has_permission('marketing:read'));
