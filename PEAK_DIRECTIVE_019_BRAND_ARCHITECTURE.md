# PEAK DIRECTIVE 019 — BRAND ECOSYSTEM ARCHITECTURE

**Date:** 22 December 2026  
**Repository:** `PeteCurrey/PeakBikes.RB.AG.V001`  

---

## 1. Reusable Route Architecture

Peak Bikes' Brand Ecosystem extends the existing `/brands` directory using two dynamic Next.js App Router segments:

- `/brands` (`src/app/(storefront)/brands/page.tsx` → `src/views/BrandsPage.jsx`): Brand directory featuring published Brand Ecosystem hubs alongside the live Supabase brand grid.
- `/brands/[slug]` (`src/app/(storefront)/brands/[slug]/page.tsx` → `BrandHubView`): Reusable brand hub template with hero, philosophy, flagship project showcase, engineering preview, published journal entries, and live-stocked Peak Bikes products.
- `/brands/[slug]/[...sections]` (`src/app/(storefront)/brands/[slug]/[...sections]/page.tsx`): Dynamic nested sections supporting:
  - `project-01` → Flagship 2.5D experience + pre-production interest capture
  - `project-01/engineering` → R00 engineering baseline, geometry, standards, and testing
  - `project-01/components` → Integrated component architecture linked to live Peak Bikes SKUs
  - `journal` → Category-filterable development journal

Unpublished or unknown slugs/sections call `notFound()` and return `noindex, nofollow` metadata.

---

## 2. Reusable Brand Content Model (`src/lib/brands/ecosystem.ts`)

`BrandEcosystemEntry` provides a typed, extensible content model for onboarding future brands (e.g. FOX, SRAM, Hope Technology, DT Swiss, Maxxis) without creating bespoke page files:

- Brand identity (`slug`, `name`, `tagline`, `headline`, `intro`, `story[]`, `logoDark`, `logoLight`, `monogram`, `heroImage`, `accentHex`, `status`).
- Flagship project (`codeName`, `revision`, `programmeStatus`, `milestones[]`, `finishes[]`, `geometryLargeMaster`, `specs[]`, `standards[]`, `components[]`).
- Journal (`BrandJournalArticle[]` with `published` / `draft` status filtering).
- Catalogue linkage (`relatedCatalogueBrands[]` + `peakBikesProductSlug` per component).
- Merchandising Studio integration: Added `brands-alkota`, `brands-alkota-project-01`, `brands-alkota-project-01-engineering`, `brands-alkota-project-01-components`, and `brands-alkota-journal` to `MANAGED_STOREFRONT_PAGES` in `src/lib/admin/merchandising.ts`, and added all routes to `src/app/sitemap.ts`.
