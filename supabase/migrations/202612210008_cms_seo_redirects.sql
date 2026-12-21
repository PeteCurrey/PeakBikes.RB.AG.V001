-- Migration 0008: Website CMS, Revisions, Navigation, SEO Metadata & Redirects (PROMPT 006)
-- Depends on: 202612210001, 202612210003, 202612210007
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- 1. CMS Pages (Standard, Landing Pages, Blog/Guides, Homepage Sections)
create table if not exists public.cms_pages (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  page_type text not null default 'standard' check (
    page_type in ('standard', 'landing', 'blog', 'homepage_section')
  ),
  title text not null,
  excerpt text,
  content_json jsonb not null default '{}'::jsonb,
  hero_image_url text,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  author_id uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cms_pages_status on public.cms_pages (status, page_type);

-- 2. CMS Revision History
create table if not exists public.cms_page_revisions (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.cms_pages(id) on delete cascade,
  revision_number int not null,
  title text not null,
  content_json jsonb not null default '{}'::jsonb,
  saved_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. Navigation Menus
create table if not exists public.navigation_menus (
  id uuid primary key default gen_random_uuid(),
  location text unique not null check (location in ('header', 'footer')),
  items_json jsonb not null default '[]'::jsonb,
  updated_by uuid references public.admin_users(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- 4. Polymorphic SEO Metadata (Products, Categories, Brands, CMS Pages, Global)
create table if not exists public.seo_metadata (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('product', 'category', 'brand', 'page', 'global')),
  entity_id text not null,
  meta_title text,
  meta_description text,
  canonical_url text,
  og_image_url text,
  robots_index boolean not null default true,
  robots_follow boolean not null default true,
  schema_json jsonb not null default '{}'::jsonb,
  updated_by uuid references public.admin_users(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (entity_type, entity_id)
);

-- 5. URL Redirects (301 / 302)
create table if not exists public.url_redirects (
  id uuid primary key default gen_random_uuid(),
  source_path text unique not null,
  target_path text not null,
  status_code int not null default 301 check (status_code in (301, 302)),
  is_active boolean not null default true,
  hit_count int not null default 0,
  created_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- RLS
alter table public.cms_pages enable row level security;
alter table public.cms_page_revisions enable row level security;
alter table public.navigation_menus enable row level security;
alter table public.seo_metadata enable row level security;
alter table public.url_redirects enable row level security;

create policy "Public read published cms_pages" on public.cms_pages
  for select using (status = 'published' or public.admin_has_permission('cms:read'));

create policy "Admin read cms_page_revisions" on public.cms_page_revisions
  for select using (public.admin_has_permission('cms:read'));

create policy "Public read navigation_menus" on public.navigation_menus
  for select using (true);

create policy "Public read seo_metadata" on public.seo_metadata
  for select using (true);

create policy "Public read active url_redirects" on public.url_redirects
  for select using (is_active = true or public.admin_has_permission('seo:read'));
