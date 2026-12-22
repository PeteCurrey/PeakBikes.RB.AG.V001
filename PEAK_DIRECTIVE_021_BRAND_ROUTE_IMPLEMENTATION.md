# PEAK DIRECTIVE 021 — BRAND ROUTE IMPLEMENTATION REPORT

**Project:** Peak Bikes — Brand Authority & SEO Expansion  
**Status:** Local Implementation Complete (Not Deployed; Production DB Publication/Indexing Unchanged)

---

## 1. Existing Implementation Audit
- Preserved the Directive 019 `alkota` ecosystem (`src/lib/brands/ecosystem.ts`, `src/components/brands/BrandHubView.tsx`, `Project01FlagshipView.tsx`, `Project01CinematicExperience.tsx`, `Project01EngineeringView.tsx`, `Project01ComponentsView.tsx`, `BrandJournalView.tsx`, `Project01InterestForm.tsx`) and all `/brands/alkota/*` routes without regression.
- Verified `src/app/(storefront)/brands/[slug]/page.tsx` previously only called `getPublishedBrand(slug)` (`alkota`), causing all 18 Supabase brands and 10 navigation links to return `404`.

---

## 2. Dynamic Route & Visual Architecture Implemented
- **`src/lib/brands/brand-profiles.ts`:** Per-brand visual themes (`light`, `dark`, `editorial`), colour palettes (`primary`, `accent`, `surface`, `text`), disciplines, buying guidance, compatibility notes, key families, and FAQs for the 18 database brands.
- **`src/lib/brands/catalogue-brands.ts`:** Server-side Supabase loader (`getPublishedCatalogueBrandPageData`) filtering `is_active = true AND publication_status = 'published'`, joining `seo_metadata` by `brand.id` (UUID), `brand_featured_products`, `brand_relations`, and live `getPublishedStorefrontProducts()`.
- **`src/components/brands/ManufacturerBrandView.tsx`:** Reusable, theme-aware manufacturer landing view featuring:
  - Differentiated brand hero & identity badge (`Peak Bikes House Brand` vs `Manufacturer Stockist`)
  - Stock overview & key product families
  - Interactive category filter tabs & cross-links (`/components`, `/clothing`, `/helmets`, `/accessories`, `/bikes/*`)
  - Live product cards (genuine name, image, GBP price, RRP, stock status/count, `/products/[slug]`)
  - Buying guidance, verified compatibility notes, Chesterfield workshop CTA, FAQ accordion, and related brands grid.
- **`src/app/(storefront)/brands/[slug]/page.tsx`:**
  - Resolves `alkota` first, then Supabase published brands; returns `404` (`notFound()`) for unknown, inactive, `draft`, or `archived` slugs.
  - Generates server-rendered metadata (`seo_metadata` keyed by `brand.id`), self-referencing canonical (`/brands/[slug]`), and `Brand`, `BreadcrumbList`, `ItemList`, and `FAQPage` JSON-LD.

---

## 3. Navigation, Directory & FOX Classification Safeguards
- **`src/lib/storefront/catalogue.ts` & `src/views/BrandsPage.jsx`:** Updated `getPublishedStorefrontBrands()` to filter `publication_status = 'published'` so draft brands never leak into `/brands`. Fixed product-count matching to exact brand name equality.
- **`src/data/mega-menu.ts`:** Split `'Renthal & Peaty’s'` into separate links: `Renthal` (`/brands/renthal`) and `Peaty's` (`/brands/peatys`).
- **FOX Separation Safeguard:** `FOX Factory` is not inserted into production. On `/brands/fox` (`Fox Racing`), `fox-38-factory-grip2` is explicitly excluded from Fox Racing's curated merchandising (`FOX_RACING_CURATION_EXCLUSION_SLUGS`) pending owner data reassignment approval.

---

## 4. Verification Summary (Local)
- `npx tsc --noEmit`: **0 errors**.
- `tests/unit/brand-architecture-016b.test.mjs` + `tests/unit/ai-assistant.test.mjs`: **31 / 31 tests passed**.
