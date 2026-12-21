-- Migration 0007: Dedicated Leads Pipeline, Tasks, Communications, Consent & Privacy Requests
-- Depends on: 202612210006_atomic_orders_shipping_crm.sql
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- 1. Dedicated Leads Entity (connected to customers, originating inquiries, and converted orders)
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  lead_number text unique not null,
  customer_id uuid not null references public.customers(id) on delete cascade,
  originating_inquiry_id uuid references public.inquiries(id) on delete set null,
  lead_source text not null default 'website_enquiry',
  enquiry_type text not null default 'general' check (
    enquiry_type in ('general', 'bike_sizing', 'custom_build', 'finance', 'cycle_to_work', 'workshop', 'fleet')
  ),
  status text not null default 'new' check (
    status in ('new', 'contacted', 'qualified', 'quoted', 'negotiating', 'won', 'lost')
  ),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  assigned_to uuid references public.admin_users(id) on delete set null,
  estimated_value_gbp numeric(10, 2) check (estimated_value_gbp >= 0),
  next_follow_up_at timestamptz,
  won_lost_reason text,
  converted_order_id uuid references public.orders(id) on delete set null,
  converted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_leads_customer on public.leads (customer_id);
create index if not exists idx_leads_status on public.leads (status, priority);
create index if not exists idx_leads_assigned on public.leads (assigned_to);

-- Link customer_quotes to leads
alter table public.customer_quotes
  add column if not exists lead_id uuid references public.leads(id) on delete set null;

-- 2. Lead Follow-up Tasks
create table if not exists public.lead_tasks (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  title text not null,
  due_at timestamptz,
  is_completed boolean not null default false,
  completed_at timestamptz,
  assigned_to uuid references public.admin_users(id) on delete set null,
  created_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. Lead Communication History
create table if not exists public.lead_communications (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  direction text not null check (direction in ('inbound', 'outbound', 'internal_note')),
  channel text not null check (channel in ('email', 'phone', 'in_store', 'web_form', 'note')),
  subject text,
  body text not null,
  actor_id uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. Granular Customer Consent Ledger (purpose, channel, source, timestamp, withdrawal)
create table if not exists public.customer_consents (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  purpose text not null check (purpose in ('marketing_email', 'sms_alerts', 'service_reminders', 'analytics')),
  channel text not null default 'web',
  source text not null,
  status text not null check (status in ('granted', 'withdrawn')),
  granted_at timestamptz,
  withdrawn_at timestamptz,
  recorded_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_customer_consents_customer on public.customer_consents (customer_id, purpose);

-- 5. Customer Data Access & Deletion Requests (UK GDPR)
create table if not exists public.customer_privacy_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  request_type text not null check (request_type in ('access_export', 'erasure')),
  status text not null default 'pending' check (status in ('pending', 'in_review', 'completed', 'rejected')),
  notes text,
  requested_at timestamptz not null default now(),
  completed_at timestamptz,
  processed_by uuid references public.admin_users(id) on delete set null
);

-- 6. Concurrency-Safe Customer Upsert RPC (prevents duplicate customers under race conditions)
create or replace function public.upsert_customer_safe(
  p_email text,
  p_first_name text default null,
  p_last_name text default null,
  p_phone text default null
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
    first_name = coalesce(public.customers.first_name, excluded.first_name),
    last_name = coalesce(public.customers.last_name, excluded.last_name),
    phone = coalesce(public.customers.phone, excluded.phone),
    updated_at = now()
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.upsert_customer_safe(text, text, text, text) from public, anon, authenticated;
grant execute on function public.upsert_customer_safe(text, text, text, text) to service_role;

-- RLS
alter table public.leads enable row level security;
alter table public.lead_tasks enable row level security;
alter table public.lead_communications enable row level security;
alter table public.customer_consents enable row level security;
alter table public.customer_privacy_requests enable row level security;

create policy "Admin read leads" on public.leads for select using (public.admin_has_permission('leads:read'));
create policy "Admin read lead_tasks" on public.lead_tasks for select using (public.admin_has_permission('leads:read'));
create policy "Admin read lead_communications" on public.lead_communications for select using (public.admin_has_permission('leads:read'));
create policy "Admin read customer_consents" on public.customer_consents for select using (public.admin_has_permission('customers:read'));
create policy "Admin read customer_privacy_requests" on public.customer_privacy_requests for select using (public.admin_has_permission('customers:read'));
