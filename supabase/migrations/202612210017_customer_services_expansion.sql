-- Migration 0017: Customer Services Expansion (Returns & Refunds, Support Centre, Documents & Notifications)
-- Depends on: 202612210001 through 202612210016
-- Do NOT apply directly to production without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Returns & Refunds Extensions (Reusing order_returns & order_refunds)
-- ============================================================================

alter table public.order_returns
  drop constraint if exists order_returns_status_check;

alter table public.order_returns
  add constraint order_returns_status_check check (
    status in (
      'requested',
      'submitted',
      'under_review',
      'approved',
      'rejected',
      'awaiting_return',
      'return_in_transit',
      'received',
      'inspection',
      'refund_processing',
      'refunded',
      'closed'
    )
  );

alter table public.order_returns
  add column if not exists customer_id uuid references public.customers(id) on delete set null,
  add column if not exists customer_notes text,
  add column if not exists return_instructions text,
  add column if not exists return_carrier text,
  add column if not exists return_tracking_number text,
  add column if not exists initiated_by_type text not null default 'admin'
    check (initiated_by_type in ('admin', 'customer')),
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_order_returns_customer on public.order_returns (customer_id, created_at desc);

alter table public.order_return_items
  drop constraint if exists order_return_items_disposition_check;

alter table public.order_return_items
  alter column disposition set default 'pending_inspection';

alter table public.order_return_items
  add constraint order_return_items_disposition_check
  check (disposition in ('pending_inspection', 'restock', 'damaged', 'quarantined'));

create table if not exists public.order_return_events (
  id uuid primary key default gen_random_uuid(),
  return_id uuid not null references public.order_returns(id) on delete cascade,
  status text not null,
  note text,
  actor_type text not null check (actor_type in ('customer', 'admin', 'system')),
  actor_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_return_events_return on public.order_return_events (return_id, created_at asc);

create table if not exists public.order_return_attachments (
  id uuid primary key default gen_random_uuid(),
  return_id uuid not null references public.order_returns(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  storage_bucket text not null default 'customer-documents' check (storage_bucket = 'customer-documents'),
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 10485760),
  created_at timestamptz not null default now()
);

create index if not exists idx_order_return_attachments_return on public.order_return_attachments (return_id);

-- ============================================================================
-- PART B: Customer Support Centre Extensions
-- ============================================================================

alter table public.support_tickets
  drop constraint if exists support_tickets_status_check;

alter table public.support_tickets
  add constraint support_tickets_status_check
  check (status in ('open', 'in_progress', 'pending_customer', 'resolved', 'closed'));

alter table public.support_tickets
  add column if not exists category text not null default 'general'
    check (category in (
      'orders_delivery',
      'returns_refunds',
      'bike_components',
      'warranty',
      'technical_support',
      'payments',
      'general'
    )),
  add column if not exists return_id uuid references public.order_returns(id) on delete set null,
  add column if not exists description text;

create index if not exists idx_support_tickets_customer on public.support_tickets (customer_id, updated_at desc);

create table if not exists public.support_ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_type text not null check (sender_type in ('customer', 'staff', 'system')),
  sender_id uuid,
  body text not null,
  is_internal_note boolean not null default false,
  attachment_path text,
  attachment_name text,
  attachment_mime_type text,
  attachment_size_bytes bigint,
  created_at timestamptz not null default now()
);

create index if not exists idx_support_ticket_messages_ticket
  on public.support_ticket_messages (ticket_id, created_at asc);

-- ============================================================================
-- PART C: Customer Documents Extensions
-- ============================================================================

alter table public.order_documents
  alter column order_id drop not null;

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
      'other'
    )
  );

alter table public.order_documents
  add column if not exists return_id uuid references public.order_returns(id) on delete set null,
  add column if not exists title text;

-- ============================================================================
-- PART D: Customer Notifications Framework
-- ============================================================================

create table if not exists public.customer_notifications (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  event_type text not null,
  title text not null,
  body text not null,
  action_url text,
  entity_type text,
  entity_id text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_customer_notifications_customer
  on public.customer_notifications (customer_id, is_read, created_at desc);

-- ============================================================================
-- PART E: Row Level Security Policies (Customer & Admin)
-- ============================================================================

-- Returns & Refunds
drop policy if exists "Customer read own order_returns" on public.order_returns;
create policy "Customer read own order_returns" on public.order_returns
  for select using (
    customer_id = public.current_customer_id()
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.customer_id = public.current_customer_id()
    )
  );

drop policy if exists "Customer read own order_return_items" on public.order_return_items;
create policy "Customer read own order_return_items" on public.order_return_items
  for select using (
    exists (
      select 1 from public.order_returns r
      join public.orders o on o.id = r.order_id
      where r.id = return_id
        and (r.customer_id = public.current_customer_id() or o.customer_id = public.current_customer_id())
    )
  );

drop policy if exists "Customer read own order_refunds" on public.order_refunds;
create policy "Customer read own order_refunds" on public.order_refunds
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.customer_id = public.current_customer_id()
    )
  );

alter table public.order_return_events enable row level security;
alter table public.order_return_attachments enable row level security;

drop policy if exists "Admin read order_return_events" on public.order_return_events;
create policy "Admin read order_return_events" on public.order_return_events
  for select using (public.admin_has_permission('orders:read'));

drop policy if exists "Customer read own order_return_events" on public.order_return_events;
create policy "Customer read own order_return_events" on public.order_return_events
  for select using (
    exists (
      select 1 from public.order_returns r
      join public.orders o on o.id = r.order_id
      where r.id = return_id
        and (r.customer_id = public.current_customer_id() or o.customer_id = public.current_customer_id())
    )
  );

drop policy if exists "Admin read order_return_attachments" on public.order_return_attachments;
create policy "Admin read order_return_attachments" on public.order_return_attachments
  for select using (public.admin_has_permission('orders:read'));

drop policy if exists "Customer read own order_return_attachments" on public.order_return_attachments;
create policy "Customer read own order_return_attachments" on public.order_return_attachments
  for select using (customer_id = public.current_customer_id());

-- Support Tickets & Messages (strict internal note isolation)
drop policy if exists "Customer read own support_tickets" on public.support_tickets;
create policy "Customer read own support_tickets" on public.support_tickets
  for select using (customer_id = public.current_customer_id());

alter table public.support_ticket_messages enable row level security;

drop policy if exists "Admin read support_ticket_messages" on public.support_ticket_messages;
create policy "Admin read support_ticket_messages" on public.support_ticket_messages
  for select using (public.admin_has_permission('leads:read'));

drop policy if exists "Customer read own public support_ticket_messages" on public.support_ticket_messages;
create policy "Customer read own public support_ticket_messages" on public.support_ticket_messages
  for select using (
    is_internal_note = false
    and exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id and t.customer_id = public.current_customer_id()
    )
  );

-- Customer Notifications
alter table public.customer_notifications enable row level security;

revoke update on public.customer_notifications from anon, authenticated;
grant update (is_read) on public.customer_notifications to authenticated;

drop policy if exists "Customer read own notifications" on public.customer_notifications;
create policy "Customer read own notifications" on public.customer_notifications
  for select using (customer_id = public.current_customer_id());

drop policy if exists "Customer mark own notifications read" on public.customer_notifications;
create policy "Customer mark own notifications read" on public.customer_notifications
  for update
  using (customer_id = public.current_customer_id())
  with check (customer_id = public.current_customer_id());
