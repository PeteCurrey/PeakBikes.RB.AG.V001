# PEAK DIRECTIVE 020 — CMS, SEO & SITEMAP AUDIT

## 1. Merchandising Studio Integration

- `MANAGED_STOREFRONT_PAGES` in `src/lib/admin/merchandising.ts` registers all 5 ALKOTA targets (`brands-alkota`, `brands-alkota-project-01`, `brands-alkota-project-01-engineering`, `brands-alkota-project-01-components`, `brands-alkota-journal`).
- `src/app/(storefront)/brands/[slug]/page.tsx` and `src/app/(storefront)/brands/[slug]/[...sections]/page.tsx` now load `getPublishedMerchandisingPage(slug)` so only `status = 'published'` `cms_pages` and `seo_metadata` overrides apply publicly; drafts/scheduled revisions never leak.
- Admin permissions (`cms:read`, `cms:write`, `cms:publish`) and optimistic concurrency checks in `/api/admin/merchandising/pages` remain unchanged.

## 2. SEO & Structured Data Validation

- **Canonicals & Open Graph:** Every `/brands/alkota*` route emits a unique canonical URL, title, meta description, and Open Graph image.
- **Structured Data:**
  - `/brands/alkota`: `Brand` + `BreadcrumbList`
  - `/brands/alkota/project-01*`: `WebPage` + `BreadcrumbList` (no `Product` or `Offer` schema, accurately reflecting pre-production status with zero fabricated prices or stock)
  - `/brands/alkota/journal`: `Article` + `BreadcrumbList`
- **Sitemap:** `src/app/sitemap.ts` includes all 6 published routes cleanly.
