-- Migration 0024: Merchandising Studio & Visual Commerce Management System (CD011)
-- Depends on: 202612210001, 202612210003, 202612210008, 202612210010
-- Do NOT apply directly to production without explicit approval.

-- 1. Extend cms_pages for Visual Page Editor, In-Review workflow & Mobile Hero
alter table public.cms_pages
  drop constraint if exists cms_pages_status_check;

alter table public.cms_pages
  add constraint cms_pages_status_check
  check (status in ('draft', 'in_review', 'scheduled', 'published', 'archived'));

alter table public.cms_pages
  add column if not exists route_path text,
  add column if not exists mobile_hero_image_url text,
  add column if not exists hero_focal_point text default 'center center',
  add column if not exists hero_overlay text default 'dark-gradient',
  add column if not exists submitted_for_review_at timestamptz,
  add column if not exists approved_by uuid references public.admin_users(id) on delete set null,
  add column if not exists published_version int not null default 0,
  add column if not exists row_version int not null default 1;

create index if not exists idx_cms_pages_route_path on public.cms_pages (route_path) where route_path is not null;

-- 2. Extend cms_page_revisions with status & change_summary
alter table public.cms_page_revisions
  add column if not exists status text not null default 'draft',
  add column if not exists change_summary text;

-- 3. Centralised Visual Media Library
create table if not exists public.storefront_media_assets (
  id uuid primary key default gen_random_uuid(),
  bucket text not null check (bucket in ('product-media', 'brand-assets', 'documents')),
  storage_path text not null,
  public_url text unique not null,
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  title text not null,
  alt_text text not null default '',
  focal_point text not null default '50% 50%',
  mime_type text,
  file_size_bytes bigint,
  width int,
  height int,
  created_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_storefront_media_type on public.storefront_media_assets (media_type, created_at desc);

-- 4. Curated Retail Collections & Campaigns
create table if not exists public.storefront_collections (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  internal_name text not null,
  public_title text not null,
  description text not null default '',
  hero_image_url text,
  mobile_hero_image_url text,
  status text not null default 'draft' check (status in ('draft', 'in_review', 'scheduled', 'published', 'archived')),
  display_order int not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  scheduled_publish_at timestamptz,
  published_at timestamptz,
  seo_title text,
  seo_description text,
  og_image_url text,
  created_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_storefront_collections_status on public.storefront_collections (status, display_order);

create table if not exists public.storefront_collection_products (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.storefront_collections(id) on delete cascade,
  product_id uuid references public.products(id) on delete cascade,
  product_slug text not null,
  display_order int not null default 0,
  merchandising_note text,
  created_at timestamptz not null default now(),
  unique (collection_id, product_slug)
);

create index if not exists idx_collection_products_order on public.storefront_collection_products (collection_id, display_order);

-- 5. Storefront Merchandising Settings (Featured Products, New Arrivals, Featured Brands)
create table if not exists public.storefront_merchandising_config (
  key text primary key,
  value_json jsonb not null default '{}'::jsonb,
  updated_by uuid references public.admin_users(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- 6. RLS Policies
alter table public.storefront_media_assets enable row level security;
alter table public.storefront_collections enable row level security;
alter table public.storefront_collection_products enable row level security;
alter table public.storefront_merchandising_config enable row level security;

drop policy if exists "Public read storefront_media_assets" on public.storefront_media_assets;
create policy "Public read storefront_media_assets" on public.storefront_media_assets
  for select using (true);

drop policy if exists "Admin manage storefront_media_assets" on public.storefront_media_assets;
create policy "Admin manage storefront_media_assets" on public.storefront_media_assets
  for all using (public.admin_has_permission('media:manage'))
  with check (public.admin_has_permission('media:manage'));

drop policy if exists "Public read published storefront_collections" on public.storefront_collections;
create policy "Public read published storefront_collections" on public.storefront_collections
  for select using (status = 'published' or public.admin_has_permission('cms:read'));

drop policy if exists "Admin manage storefront_collections" on public.storefront_collections;
create policy "Admin manage storefront_collections" on public.storefront_collections
  for all using (public.admin_has_permission('merchandising:manage'))
  with check (public.admin_has_permission('merchandising:manage'));

drop policy if exists "Public read collection products for published collections" on public.storefront_collection_products;
create policy "Public read collection products for published collections" on public.storefront_collection_products
  for select using (
    exists (
      select 1 from public.storefront_collections c
      where c.id = collection_id
        and (c.status = 'published' or public.admin_has_permission('cms:read'))
    )
  );

drop policy if exists "Admin manage storefront_collection_products" on public.storefront_collection_products;
create policy "Admin manage storefront_collection_products" on public.storefront_collection_products
  for all using (public.admin_has_permission('merchandising:manage'))
  with check (public.admin_has_permission('merchandising:manage'));

drop policy if exists "Public read storefront_merchandising_config" on public.storefront_merchandising_config;
create policy "Public read storefront_merchandising_config" on public.storefront_merchandising_config
  for select using (true);

drop policy if exists "Admin manage storefront_merchandising_config" on public.storefront_merchandising_config;
create policy "Admin manage storefront_merchandising_config" on public.storefront_merchandising_config
  for all using (public.admin_has_permission('merchandising:manage'))
  with check (public.admin_has_permission('merchandising:manage'));

-- 6b. Storage Bucket RLS for Merchandising Media (brand-assets & product-media)
drop policy if exists "Public read merchandising buckets" on storage.objects;
create policy "Public read merchandising buckets" on storage.objects
  for select using (bucket_id in ('brand-assets', 'product-media'));

drop policy if exists "Admin upload merchandising buckets" on storage.objects;
create policy "Admin upload merchandising buckets" on storage.objects
  for insert with check (
    bucket_id in ('brand-assets', 'product-media')
    and public.admin_has_permission('media:manage')
  );

drop policy if exists "Admin update merchandising buckets" on storage.objects;
create policy "Admin update merchandising buckets" on storage.objects
  for update using (
    bucket_id in ('brand-assets', 'product-media')
    and public.admin_has_permission('media:manage')
  );

drop policy if exists "Admin delete merchandising buckets" on storage.objects;
create policy "Admin delete merchandising buckets" on storage.objects
  for delete using (
    bucket_id in ('brand-assets', 'product-media')
    and public.admin_has_permission('media:manage')
  );

-- 7. Extend Atomic Scheduled Publisher to include Storefront Collections
create or replace function public.process_scheduled_cms_publications()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pages_count int := 0;
  v_cols_count int := 0;
begin
  update public.cms_pages
  set status = 'published',
      published_at = now(),
      published_version = published_version + 1,
      row_version = row_version + 1,
      updated_at = now()
  where status = 'scheduled'
    and scheduled_publish_at is not null
    and scheduled_publish_at <= now();

  get diagnostics v_pages_count = row_count;

  update public.storefront_collections
  set status = 'published',
      published_at = now(),
      updated_at = now()
  where status = 'scheduled'
    and scheduled_publish_at is not null
    and scheduled_publish_at <= now();

  get diagnostics v_cols_count = row_count;

  return v_pages_count + v_cols_count;
end;
$$;

revoke all on function public.process_scheduled_cms_publications() from public, anon, authenticated;
grant execute on function public.process_scheduled_cms_publications() to service_role;

-- 8. Seed new permissions into existing roles
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'permissions') then
    insert into public.permissions (key, module, description) values
      ('cms:publish', 'website', 'Approve, publish, schedule, and restore CMS pages and collections'),
      ('media:manage', 'website', 'Upload, edit, and safely manage visual media assets'),
      ('merchandising:manage', 'website', 'Manage featured products, brands, and curated retail collections')
    on conflict (key) do update set
      module = excluded.module,
      description = excluded.description;

    insert into public.role_permissions (role_id, permission_id)
    select r.id, p.id
    from public.roles r
    join public.permissions p on p.key in ('cms:publish', 'media:manage', 'merchandising:manage')
    where r.slug in ('owner', 'store_manager', 'marketing_seo_manager')
    on conflict do nothing;

    insert into public.role_permissions (role_id, permission_id)
    select r.id, p.id
    from public.roles r
    join public.permissions p on p.key in ('media:manage', 'merchandising:manage')
    where r.slug = 'catalogue_manager'
    on conflict do nothing;
  end if;
end $$;
