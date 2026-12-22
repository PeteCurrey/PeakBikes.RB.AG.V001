export type RoleSlug =
  | 'owner'
  | 'store_manager'
  | 'catalogue_manager'
  | 'inventory_manager'
  | 'fulfilment_staff'
  | 'marketing_seo_manager'
  | 'customer_service_manager'
  | 'read_only'

export type PermissionKey =
  | 'dashboard:read'
  | 'products:read'
  | 'products:write'
  | 'products:cost_read'
  | 'products:cost_write'
  | 'products:publish'
  | 'categories:write'
  | 'inventory:read'
  | 'inventory:adjust'
  | 'suppliers:read'
  | 'suppliers:write'
  | 'orders:read'
  | 'orders:fulfil'
  | 'orders:refund'
  | 'customers:read'
  | 'customers:write'
  | 'leads:read'
  | 'leads:write'
  | 'reviews:moderate'
  | 'cms:read'
  | 'cms:write'
  | 'cms:publish'
  | 'media:manage'
  | 'merchandising:manage'
  | 'seo:read'
  | 'seo:write'
  | 'marketing:read'
  | 'marketing:write'
  | 'analytics:read'
  | 'users:read'
  | 'users:manage'
  | 'settings:read'
  | 'settings:manage'
  | 'audit:read'

export interface RoleDefinition {
  slug: RoleSlug
  name: string
  description: string
  mfaRequired: boolean
  permissions: PermissionKey[]
}

const ALL_PERMISSIONS: PermissionKey[] = [
  'dashboard:read',
  'products:read',
  'products:write',
  'products:cost_read',
  'products:cost_write',
  'products:publish',
  'categories:write',
  'inventory:read',
  'inventory:adjust',
  'suppliers:read',
  'suppliers:write',
  'orders:read',
  'orders:fulfil',
  'orders:refund',
  'customers:read',
  'customers:write',
  'leads:read',
  'leads:write',
  'reviews:moderate',
  'cms:read',
  'cms:write',
  'cms:publish',
  'media:manage',
  'merchandising:manage',
  'seo:read',
  'seo:write',
  'marketing:read',
  'marketing:write',
  'analytics:read',
  'users:read',
  'users:manage',
  'settings:read',
  'settings:manage',
  'audit:read',
]

export const SYSTEM_ROLES: Record<RoleSlug, RoleDefinition> = {
  owner: {
    slug: 'owner',
    name: 'Owner / Super Administrator',
    description: 'Full unrestricted access across all modules, users, settings, and audit logs.',
    mfaRequired: true,
    permissions: ALL_PERMISSIONS,
  },
  store_manager: {
    slug: 'store_manager',
    name: 'Store Manager',
    description: 'Operational management across catalogue, inventory, orders, customers, and CMS.',
    mfaRequired: true,
    permissions: ALL_PERMISSIONS.filter((p) => p !== 'users:manage' && p !== 'settings:manage'),
  },
  catalogue_manager: {
    slug: 'catalogue_manager',
    name: 'Product Catalogue Manager',
    description: 'Manage products, variants, cycling specs, categories, brands, and media.',
    mfaRequired: false,
    permissions: [
      'dashboard:read',
      'products:read',
      'products:write',
      'products:publish',
      'categories:write',
      'cms:read',
      'media:manage',
      'merchandising:manage',
      'seo:read',
    ],
  },
  inventory_manager: {
    slug: 'inventory_manager',
    name: 'Inventory Manager',
    description: 'Manage stock levels, movements, stocktakes, suppliers, and purchase orders.',
    mfaRequired: true,
    permissions: [
      'dashboard:read',
      'products:read',
      'products:cost_read',
      'products:cost_write',
      'inventory:read',
      'inventory:adjust',
      'suppliers:read',
      'suppliers:write',
      'analytics:read',
    ],
  },
  fulfilment_staff: {
    slug: 'fulfilment_staff',
    name: 'Order Fulfilment Staff',
    description: 'Pick, pack, dispatch orders, and process approved returns.',
    mfaRequired: true,
    permissions: [
      'dashboard:read',
      'products:read',
      'inventory:read',
      'orders:read',
      'orders:fulfil',
      'customers:read',
    ],
  },
  marketing_seo_manager: {
    slug: 'marketing_seo_manager',
    name: 'Marketing and SEO Manager',
    description: 'Manage SEO Centre, CMS pages, homepage promos, blog/guides, and campaigns.',
    mfaRequired: false,
    permissions: [
      'dashboard:read',
      'products:read',
      'products:write',
      'cms:read',
      'cms:write',
      'cms:publish',
      'media:manage',
      'merchandising:manage',
      'seo:read',
      'seo:write',
      'marketing:read',
      'marketing:write',
      'analytics:read',
    ],
  },
  customer_service_manager: {
    slug: 'customer_service_manager',
    name: 'Customer Service Manager',
    description: 'Manage customers, leads, enquiries, support tickets, and reviews.',
    mfaRequired: false,
    permissions: [
      'dashboard:read',
      'products:read',
      'orders:read',
      'orders:refund',
      'customers:read',
      'customers:write',
      'leads:read',
      'leads:write',
      'reviews:moderate',
    ],
  },
  read_only: {
    slug: 'read_only',
    name: 'Reporting / Read Only',
    description: 'Read-only access to intelligence dashboards and reports.',
    mfaRequired: false,
    permissions: [
      'dashboard:read',
      'products:read',
      'inventory:read',
      'orders:read',
      'customers:read',
      'leads:read',
      'seo:read',
      'marketing:read',
      'analytics:read',
    ],
  },
}

export function hasPermission(
  granted: readonly string[],
  required?: PermissionKey
): boolean {
  if (!required) return true
  return granted.includes(required)
}

export function requiresMfaForRoles(
  roleSlugs: readonly string[],
  mfaRequiredOverride?: boolean | null
): boolean {
  if (typeof mfaRequiredOverride === 'boolean') {
    return mfaRequiredOverride
  }
  return roleSlugs.some((slug) => {
    const def = SYSTEM_ROLES[slug as RoleSlug]
    return def ? def.mfaRequired : false
  })
}
