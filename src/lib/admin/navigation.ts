import type { PermissionKey } from '@/lib/admin/permissions'

export interface AdminNavItem {
  label: string
  href: string
  icon: string
  permission?: PermissionKey
  badge?: string
}

export interface AdminNavGroup {
  section: string
  items: AdminNavItem[]
}

export const ADMIN_NAVIGATION: AdminNavGroup[] = [
  {
    section: 'OVERVIEW',
    items: [
      { label: 'Dashboard', href: '/admin', icon: 'LayoutDashboard', permission: 'dashboard:read' },
      { label: 'Activity', href: '/admin/activity', icon: 'Activity', permission: 'dashboard:read' },
      { label: 'Notifications', href: '/admin/notifications', icon: 'Bell', permission: 'dashboard:read' },
    ],
  },
  {
    section: 'COMMERCE',
    items: [
      { label: 'Products', href: '/admin/products', icon: 'Bike', permission: 'products:read' },
      { label: 'Categories', href: '/admin/categories', icon: 'FolderTree', permission: 'products:read' },
      { label: 'Brands', href: '/admin/brands', icon: 'Award', permission: 'products:read' },
      { label: 'Inventory', href: '/admin/inventory', icon: 'Boxes', permission: 'inventory:read' },
      { label: 'Purchase Orders', href: '/admin/purchase-orders', icon: 'ClipboardList', permission: 'suppliers:read' },
      { label: 'Suppliers', href: '/admin/suppliers', icon: 'Factory', permission: 'suppliers:read' },
      { label: 'Orders', href: '/admin/orders', icon: 'ShoppingBag', permission: 'orders:read' },
      { label: 'POS Terminal', href: '/admin/pos', icon: 'CreditCard', permission: 'orders:fulfil' },
      { label: 'Returns and Refunds', href: '/admin/returns', icon: 'RotateCcw', permission: 'orders:read' },
    ],
  },
  {
    section: 'CUSTOMERS',
    items: [
      { label: 'Customers', href: '/admin/customers', icon: 'Users', permission: 'customers:read' },
      { label: 'Peak Club', href: '/admin/peak-club', icon: 'Award', permission: 'customers:read' },
      { label: 'Bike Ownership', href: '/admin/bikes', icon: 'Bike', permission: 'customers:read' },
      { label: 'Workshop & Mobile', href: '/admin/services', icon: 'Wrench', permission: 'orders:read' },
      { label: 'Leads', href: '/admin/leads', icon: 'UserPlus', permission: 'leads:read' },
      { label: 'Enquiries', href: '/admin/enquiries', icon: 'Inbox', permission: 'leads:read' },
      { label: 'Customer Support', href: '/admin/support', icon: 'LifeBuoy', permission: 'leads:read' },
      { label: 'Reviews', href: '/admin/reviews', icon: 'Star', permission: 'reviews:moderate' },
    ],
  },
  {
    section: 'MERCHANDISING STUDIO',
    items: [
      { label: 'Studio Overview', href: '/admin/merchandising', icon: 'Layout', permission: 'cms:read' },
      { label: 'Storefront Pages', href: '/admin/merchandising/pages', icon: 'FileText', permission: 'cms:read' },
      { label: 'Category Experiences', href: '/admin/merchandising/categories', icon: 'FolderTree', permission: 'cms:read' },
      { label: 'Visual Media Library', href: '/admin/merchandising/media', icon: 'Image', permission: 'cms:read' },
      { label: 'Product Merchandising', href: '/admin/merchandising/products', icon: 'Bike', permission: 'merchandising:manage' },
      { label: 'Collections & Campaigns', href: '/admin/merchandising/collections', icon: 'Sparkles', permission: 'merchandising:manage' },
      { label: 'Publishing & Scheduling', href: '/admin/merchandising/publishing', icon: 'Send', permission: 'cms:read' },
      { label: 'SEO & Social Metadata', href: '/admin/merchandising/seo', icon: 'SearchCheck', permission: 'seo:read' },
      { label: 'Revision History', href: '/admin/merchandising/revisions', icon: 'ScrollText', permission: 'cms:read' },
    ],
  },
  {
    section: 'WEBSITE',
    items: [
      { label: 'Website Overview', href: '/admin/website', icon: 'Globe', permission: 'cms:read' },
      { label: 'Pages', href: '/admin/website/pages', icon: 'FileText', permission: 'cms:read' },
      { label: 'Navigation', href: '/admin/website/navigation', icon: 'Menu', permission: 'cms:read' },
      { label: 'Homepage Management', href: '/admin/website/homepage', icon: 'Home', permission: 'cms:read' },
      { label: 'Landing Pages', href: '/admin/website/landing-pages', icon: 'Layout', permission: 'cms:read' },
      { label: 'Blog and Guides', href: '/admin/website/blog', icon: 'BookOpen', permission: 'cms:read' },
      { label: 'Media Library', href: '/admin/website/media', icon: 'Image', permission: 'cms:read' },
    ],
  },
  {
    section: 'GROWTH',
    items: [
      { label: 'SEO Centre', href: '/admin/seo', icon: 'SearchCheck', permission: 'seo:read' },
      { label: 'Marketing', href: '/admin/marketing', icon: 'Megaphone', permission: 'marketing:read' },
      { label: 'Discounts', href: '/admin/discounts', icon: 'Percent', permission: 'marketing:read' },
      { label: 'Promotions', href: '/admin/promotions', icon: 'Sparkles', permission: 'marketing:read' },
      { label: 'Campaigns', href: '/admin/campaigns', icon: 'Send', permission: 'marketing:read' },
    ],
  },
  {
    section: 'INTELLIGENCE',
    items: [
      { label: 'Sales Analytics', href: '/admin/analytics/sales', icon: 'TrendingUp', permission: 'analytics:read' },
      { label: 'Product Performance', href: '/admin/analytics/products', icon: 'BarChart3', permission: 'analytics:read' },
      { label: 'Stock Intelligence', href: '/admin/analytics/stock', icon: 'PackageSearch', permission: 'analytics:read' },
      { label: 'Customer Analytics', href: '/admin/analytics/customers', icon: 'PieChart', permission: 'analytics:read' },
      { label: 'Website Performance', href: '/admin/analytics/website', icon: 'Gauge', permission: 'analytics:read' },
      { label: 'SEO Performance', href: '/admin/analytics/seo', icon: 'LineChart', permission: 'analytics:read' },
      { label: 'Reports', href: '/admin/analytics/reports', icon: 'FileSpreadsheet', permission: 'analytics:read' },
    ],
  },
  {
    section: 'CONFIGURATION',
    items: [
      { label: 'Users and Permissions', href: '/admin/configuration/users', icon: 'ShieldCheck', permission: 'users:read' },
      { label: 'Integrations', href: '/admin/configuration/integrations', icon: 'Plug', permission: 'settings:read' },
      { label: 'Store Settings', href: '/admin/configuration/settings', icon: 'Settings', permission: 'settings:read' },
      { label: 'Shipping', href: '/admin/configuration/shipping', icon: 'Truck', permission: 'settings:read' },
      { label: 'Tax', href: '/admin/configuration/tax', icon: 'Receipt', permission: 'settings:read' },
      { label: 'Audit Logs', href: '/admin/configuration/audit-logs', icon: 'ScrollText', permission: 'audit:read' },
    ],
  },
]

export const QUICK_CREATE_ITEMS: { label: string; href: string; permission?: PermissionKey }[] = [
  { label: 'New Product', href: '/admin/products?action=new', permission: 'products:write' },
  { label: 'New Purchase Order', href: '/admin/purchase-orders?action=new', permission: 'suppliers:write' },
  { label: 'New Discount', href: '/admin/discounts?action=new', permission: 'marketing:write' },
  { label: 'New CMS Page', href: '/admin/website/pages?action=new', permission: 'cms:write' },
  { label: 'Invite Staff User', href: '/admin/configuration/users?action=invite', permission: 'users:manage' },
]

export function findNavItemByPath(pathname: string): { section: string; item: AdminNavItem } | null {
  for (const group of ADMIN_NAVIGATION) {
    for (const item of group.items) {
      if (item.href === pathname) {
        return { section: group.section, item }
      }
    }
  }
  return null
}
