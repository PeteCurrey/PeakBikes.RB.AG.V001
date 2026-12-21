-- Migration 0001: Admin RBAC, MFA Policy & Immutable Audit Logs
-- Depends on: supabase/schema.sql (pgcrypto extension)
-- Do NOT apply directly without reviewing docs/ and supabase/migrations/README.md.

create extension if not exists "pgcrypto";

-- 1. Roles
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  mfa_required boolean not null default false,
  is_system boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Granular Permissions
create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  module text not null,
  description text
);

-- 3. Role -> Permission mapping
create table if not exists public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);

-- 4. Admin Users (linked 1:1 to auth.users)
create table if not exists public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null,
  avatar_url text,
  is_active boolean not null default true,
  -- Optional per-user override; null means inherit from assigned roles
  mfa_required_override boolean,
  mfa_enrolled_at timestamptz,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Admin User -> Role mapping
create table if not exists public.admin_user_roles (
  admin_user_id uuid not null references public.admin_users(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete cascade,
  assigned_by uuid references public.admin_users(id) on delete set null,
  assigned_at timestamptz not null default now(),
  primary key (admin_user_id, role_id)
);

-- 6. MFA Recovery & Lost-Device Events
create table if not exists public.admin_mfa_recovery_events (
  id uuid primary key default gen_random_uuid(),
  target_user_id uuid not null references public.admin_users(id) on delete cascade,
  performed_by uuid references public.admin_users(id) on delete set null,
  event_type text not null check (event_type in ('factor_reset', 'recovery_bypass_granted', 'recovery_completed')),
  reason text not null,
  created_at timestamptz not null default now()
);

-- 7. Immutable Audit Logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.admin_users(id) on delete set null,
  actor_email text not null,
  action text not null,
  entity_type text not null,
  entity_id text,
  before_data jsonb,
  after_data jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at on public.audit_logs (created_at desc);
create index if not exists idx_audit_logs_entity on public.audit_logs (entity_type, entity_id);
create index if not exists idx_audit_logs_actor on public.audit_logs (actor_id);

-- Enforce append-only immutability on audit_logs
create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_logs is append-only and cannot be updated or deleted';
end;
$$;

drop trigger if exists trg_audit_logs_immutable on public.audit_logs;
create trigger trg_audit_logs_immutable
  before update or delete on public.audit_logs
  for each row execute function public.prevent_audit_log_mutation();

-- 8. Admin Notifications
create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid references public.admin_users(id) on delete cascade,
  severity text not null default 'info' check (severity in ('info', 'warning', 'critical')),
  title text not null,
  body text,
  action_url text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 9. Security Helper Functions
create or replace function public.auth_aal()
returns text
language sql
stable
as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1');
$$;

create or replace function public.admin_requires_mfa(target_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select u.mfa_required_override from public.admin_users u where u.id = target_uid),
    exists (
      select 1
      from public.admin_user_roles aur
      join public.roles r on r.id = aur.role_id
      where aur.admin_user_id = target_uid
        and r.mfa_required = true
    ),
    false
  );
$$;

create or replace function public.is_verified_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users u
    where u.id = auth.uid()
      and u.is_active = true
      and (
        not public.admin_requires_mfa(u.id)
        or public.auth_aal() = 'aal2'
      )
  );
$$;

create or replace function public.admin_has_permission(perm_key text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_verified_admin()
    and exists (
      select 1
      from public.admin_user_roles aur
      join public.role_permissions rp on rp.role_id = aur.role_id
      join public.permissions p on p.id = rp.permission_id
      where aur.admin_user_id = auth.uid()
        and p.key = perm_key
    );
$$;

-- 10. Row Level Security
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.admin_users enable row level security;
alter table public.admin_user_roles enable row level security;
alter table public.admin_mfa_recovery_events enable row level security;
alter table public.audit_logs enable row level security;
alter table public.admin_notifications enable row level security;

-- Admin users can read their own profile even at aal1 (needed during MFA enrollment/challenge)
create policy "Admin read own profile"
  on public.admin_users for select
  using (auth.uid() = id);

create policy "Verified admin read all profiles"
  on public.admin_users for select
  using (public.admin_has_permission('users:read'));

create policy "Verified admin read roles"
  on public.roles for select
  using (public.is_verified_admin());

create policy "Verified admin read permissions"
  on public.permissions for select
  using (public.is_verified_admin());

create policy "Verified admin read role_permissions"
  on public.role_permissions for select
  using (public.is_verified_admin());

create policy "Admin read own role assignments"
  on public.admin_user_roles for select
  using (auth.uid() = admin_user_id or public.admin_has_permission('users:read'));

create policy "Verified admin read audit_logs"
  on public.audit_logs for select
  using (public.admin_has_permission('audit:read'));

create policy "Admin read own notifications"
  on public.admin_notifications for select
  using (public.is_verified_admin() and (recipient_id is null or recipient_id = auth.uid()));
