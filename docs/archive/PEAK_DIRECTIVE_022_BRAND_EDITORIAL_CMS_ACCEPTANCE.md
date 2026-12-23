# PEAK DIRECTIVE 022 — BRAND EDITORIAL & CMS ACCEPTANCE REPORT

**Project:** Peak Bikes — Brand Authority & SEO Expansion  
**Status:** Local CMS & Editorial Readiness Complete (No Production Content Published or Indexed)

---

## 1. Editorial Content & Publication Readiness
- **Original, non-duplicated content** prepared in `src/lib/brands/brand-profiles.ts` for all 18 database brands, grounded strictly in stocked Peak Bikes SKUs and verified manufacturer specs:
  - **Multi-product Priority Brands:** `peak-bikes` (6 SKUs), `endura` (2 SKUs), `peatys` (2 SKUs), `fox` (7 apparel/helmet/armour SKUs; `fox-38-factory-grip2` excluded from curated merchandising).
  - **Single-product P1 Brands (Editorial Gate Approved):** `shimano`, `sram`, `rockshox`, `maxxis`, `dt-swiss` — each includes discipline context, buying guidance, verified compatibility notes, Chesterfield workshop support, and FAQs.
  - **Single-product P2 Brands (Held at `PUBLISHED_NOINDEX`):** `hope`, `renthal`, `five-ten`, `100-percent`, `exposure-lights`, `evoc`, `rrp`, `crankbrothers` — `editorialQualityApproved: false` until owner editorial review or additional SKUs are added.
  - **No-stock Brand:** `santa-cruz` (0 SKUs) — permanently `noindex`.
  - **Separate Flagship:** `alkota` — preserved under its bespoke R00 architecture.
  - **FOX Factory:** Excluded from public register pending owner decision.

---

## 2. CMS Editability & Persistence (`AdminBrandsManager`)
- **API (`src/app/api/admin/brands/route.ts`):**
  - Extended Zod schema (`brandSchema`) with `brand_kind`, `tagline`, `hero_image_url`, `hero_alt`, `brand_palette`, `visual_theme`, `priority_tier`, `disciplines`, `editorial_content`, `faqs`, `publication_status`, `is_indexed`, `featured_product_ids`, `related_brand_ids`, and `seo`.
  - Enforces `chk_brands_index_requires_published` (`is_indexed` cannot be `true` unless `publication_status === 'published'`).
  - Persists to `public.brands`, `public.brand_featured_products`, `public.brand_relations`, and `public.seo_metadata` (`entity_type = 'brand'`, `entity_id = brand.id`) with RBAC (`categories:write`) and `recordAuditLog`.
- **Admin UI (`src/app/(admin)/admin/(protected)/brands/page.tsx` + `src/components/admin/AdminBrandsManager.tsx`):**
  - Replaced read-only table with a full CMS editor supporting name, slug (with 301-redirect warning), tagline, visual theme, accent hex, logo/hero URLs, SEO title/description, editorial summary, buying guidance, FAQ JSON, publication status, indexing toggle, and live preview link.

---

## 3. Closure of Outstanding Directive 019 Acceptance Conditions
- **A. Inquiry Functionality (`/api/inquiries/route.ts`):** Verified server-side validation (`name`, `email`, `message`, regex email check), honeypot (`website_hp`), IP sliding-window rate limit (`5` requests / `10` min → `429`), 5-min duplicate submission deduplication, and CRM `inquiries` persistence.
- **B. Finish Switching (`Project01CinematicExperience.tsx`):** Verified `selectedFinish` (`glacier` | `carbon`) dynamically switches `activeFinish.heroImage` and `activeFinish.standaloneImage` in Stages 1 and 2, not merely a decorative label.
- **C. Catalogue Integration:** `ManufacturerBrandView` and `Project01ComponentsView` read live `StorefrontProduct` records from Supabase (`price`, `inStock`, `stockCount`, `/products/[slug]`).
- **D. CMS Editability:** Real persistence implemented via `/api/admin/brands` (`PATCH`/`POST`) and `AdminBrandsManager.tsx`.
- **E. Content Quality:** Documented in the Editorial Readiness Register above and enforced in `evaluateBrandIndexingEligibility()`.
