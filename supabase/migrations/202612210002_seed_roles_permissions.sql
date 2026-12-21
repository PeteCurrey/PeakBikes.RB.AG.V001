-- Migration 0002: Seed System Roles & Granular Permissions
-- Depends on: 202612210001_admin_rbac_mfa_audit.sql

insert into public.roles (slug, name, description, mfa_required, is_system) values
  ('owner', 'Owner / Super Administrator', 'Full unrestricted access across all modules, users, settings, and audit logs.', true, true),
  ('store_manager', 'Store Manager', 'Full operational management across catalogue, inventory, orders, customers, and CMS.', true, true),
  ('catalogue_manager', 'Product Catalogue Manager', 'Manage products, variants, cycling specs, categories, brands, and media. No cost or refund access.', false, true),
  ('inventory_manager', 'Inventory Manager', 'Manage stock levels, movements, stocktakes, suppliers, and purchase orders.', true, true),
  ('fulfilment_staff', 'Order Fulfilment Staff', 'Process orders, dispatch shipments, and handle approved returns.', true, true),
  ('marketing_seo_manager', 'Marketing and SEO Manager', 'Manage SEO Centre, CMS pages, homepage promos, blog/guides, discounts, and campaigns.', false, true),
  ('customer_service_manager', 'Customer Service Manager', 'Manage customers, leads, enquiries, support tickets, and reviews.', false, true),
  ('read_only', 'Reporting / Read Only', 'Read-only access to intelligence dashboards and reports.', false, true)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  mfa_required = excluded.mfa_required;

insert into public.permissions (key, module, description) values
  ('dashboard:read', 'overview', 'View executive dashboard and activity'),
  ('products:read', 'commerce', 'View products, variants, and cycling specs'),
  ('products:write', 'commerce', 'Create and edit products, variants, and media'),
  ('products:cost_read', 'commerce', 'View product and variant purchase costs'),
  ('products:cost_write', 'commerce', 'Edit product and variant purchase costs'),
  ('products:publish', 'commerce', 'Publish, unpublish, and archive products'),
  ('categories:write', 'commerce', 'Manage categories and brands'),
  ('inventory:read', 'commerce', 'View stock levels and movement ledger'),
  ('inventory:adjust', 'commerce', 'Record stock adjustments and stocktakes'),
  ('suppliers:read', 'commerce', 'View suppliers and supplier SKUs'),
  ('suppliers:write', 'commerce', 'Manage suppliers and purchase orders'),
  ('orders:read', 'commerce', 'View customer orders'),
  ('orders:fulfil', 'commerce', 'Pick, pack, and dispatch orders'),
  ('orders:refund', 'commerce', 'Issue order refunds and process returns'),
  ('customers:read', 'customers', 'View customer profiles and order history'),
  ('customers:write', 'customers', 'Edit customer profiles and notes'),
  ('leads:read', 'customers', 'View enquiries, leads, and support tickets'),
  ('leads:write', 'customers', 'Update lead statuses, assign, and reply'),
  ('reviews:moderate', 'customers', 'Approve or reject product reviews'),
  ('cms:read', 'website', 'View CMS pages, navigation, and media library'),
  ('cms:write', 'website', 'Edit CMS pages, homepage lockups, and media'),
  ('seo:read', 'growth', 'View SEO Centre and metadata'),
  ('seo:write', 'growth', 'Edit SEO metadata, canonicals, and redirects'),
  ('marketing:read', 'growth', 'View discounts, promotions, and campaigns'),
  ('marketing:write', 'growth', 'Create and edit discounts, promotions, and campaigns'),
  ('analytics:read', 'intelligence', 'View intelligence dashboards and reports'),
  ('users:read', 'configuration', 'View admin users and role assignments'),
  ('users:manage', 'configuration', 'Invite users, change roles, and reset MFA'),
  ('settings:read', 'configuration', 'View store, shipping, tax, and integration settings'),
  ('settings:manage', 'configuration', 'Edit store, shipping, tax, and integration settings'),
  ('audit:read', 'configuration', 'View immutable audit logs')
on conflict (key) do update set
  module = excluded.module,
  description = excluded.description;

-- Owner gets all permissions
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.slug = 'owner'
on conflict do nothing;

-- Store Manager: everything except users:manage and settings:manage
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key not in ('users:manage', 'settings:manage')
where r.slug = 'store_manager'
on conflict do nothing;

-- Product Catalogue Manager
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key in (
  'dashboard:read', 'products:read', 'products:write', 'products:publish',
  'categories:write', 'cms:read', 'seo:read'
)
where r.slug = 'catalogue_manager'
on conflict do nothing;

-- Inventory Manager
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key in (
  'dashboard:read', 'products:read', 'products:cost_read', 'products:cost_write',
  'inventory:read', 'inventory:adjust', 'suppliers:read', 'suppliers:write', 'analytics:read'
)
where r.slug = 'inventory_manager'
on conflict do nothing;

-- Order Fulfilment Staff
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key in (
  'dashboard:read', 'products:read', 'inventory:read', 'orders:read', 'orders:fulfil', 'customers:read'
)
where r.slug = 'fulfilment_staff'
on conflict do nothing;

-- Marketing and SEO Manager
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key in (
  'dashboard:read', 'products:read', 'products:write', 'cms:read', 'cms:write',
  'seo:read', 'seo:write', 'marketing:read', 'marketing:write', 'analytics:read'
)
where r.slug = 'marketing_seo_manager'
on conflict do nothing;

-- Customer Service Manager
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key in (
  'dashboard:read', 'products:read', 'orders:read', 'orders:refund',
  'customers:read', 'customers:write', 'leads:read', 'leads:write', 'reviews:moderate'
)
where r.slug = 'customer_service_manager'
on conflict do nothing;

-- Reporting / Read Only
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key in (
  'dashboard:read', 'products:read', 'inventory:read', 'orders:read',
  'customers:read', 'leads:read', 'seo:read', 'marketing:read', 'analytics:read'
)
where r.slug = 'read_only'
on conflict do nothing;
