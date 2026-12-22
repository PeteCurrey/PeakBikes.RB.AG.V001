# PEAK MERCHANDISING STUDIO ARCHITECTURE 011

## 1. Reuse of Existing Infrastructure
Rather than creating a second CMS or product catalogue, Directive 011 extends:
- `cms_pages` & `cms_page_revisions` (from `202612210008` / `202612210010`)
- `seo_metadata` & `url_redirects` (`/api/admin/seo`)
- `products` & `brands` (`getPublishedStorefrontProducts`, `getPublishedStorefrontBrands`)
- `Supabase Storage` (`brand-assets`, `product-media`, `documents`)
- `process_scheduled_cms_publications()` & `/api/internal/cron/orchestrator`
- `admin_audit_logs` (`recordAuditLog`) and `requireAdminSession` / `AdminShell`

## 2. Admin Workspace Navigation (`/admin/merchandising/*`)
1. **Studio Overview** (`/admin/merchandising`)
2. **Storefront Pages** (`/admin/merchandising/pages`) — `/` (Homepage), `/bikes`, and all 5 category hubs
3. **Category Experiences** (`/admin/merchandising/categories`) — `/bikes/mountain`, `/bikes/road`, `/bikes/gravel`, `/bikes/electric`, `/bikes/kids`
4. **Visual Media Library** (`/admin/merchandising/media`)
5. **Product Merchandising** (`/admin/merchandising/products`)
6. **Collections & Campaigns** (`/admin/merchandising/collections`)
7. **Publishing & Scheduling** (`/admin/merchandising/publishing`)
8. **SEO & Social Metadata** (`/admin/merchandising/seo`)
9. **Revision History** (`/admin/merchandising/revisions`)
10. **Admin Draft Preview** (`/admin/merchandising/preview/[slug]`)
