# PEAK DIRECTIVE 023 — FINAL BRAND ECOSYSTEM ACCEPTANCE REPORT

**Project:** Peak Bikes — Brand Authority & Organic Acquisition  
**Scope:** Creative Directives 020–023  
**Status:** Local Implementation & Verification Complete — **Awaiting Owner Approval for Production Deployment, Publication & Indexing**

---

## 1. Final Brand Route & Indexing Register

| Brand | URL | `brand_kind` | Production DB `publication_status` | Stocked SKUs | Editorial Quality | Metadata & JSON-LD | Sitemap | Robots | Final Decision |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- | :--- | :--- | :--- |
| **ALKOTA** | `/brands/alkota` | `flagship` | Bespoke (Code) | N/A (Pre-prod) | Approved (019) | Complete (`Brand`, `BreadcrumbList`) | Included | `index, follow` | **APPROVED FOR INDEXING** |
| **Peak Bikes** | `/brands/peak-bikes` | `house` | `draft` | 6 | Approved | Complete (`Brand`, `BreadcrumbList`, `ItemList`, `FAQPage`) | Pending Pub+Idx | `noindex, nofollow` (while draft) | **APPROVED FOR INDEXING** *(upon owner publish)* |
| **Endura** | `/brands/endura` | `manufacturer` | `draft` | 2 | Approved | Complete | Pending Pub+Idx | `noindex, nofollow` (while draft) | **APPROVED FOR INDEXING** *(upon owner publish)* |
| **Peaty's** | `/brands/peatys` | `manufacturer` | `draft` | 2 | Approved | Complete | Pending Pub+Idx | `noindex, nofollow` (while draft) | **APPROVED FOR INDEXING** *(upon owner publish)* |
| **Shimano** | `/brands/shimano` | `manufacturer` | `draft` | 1 | Approved | Complete | Pending Pub+Idx | `noindex, nofollow` (while draft) | **APPROVED FOR INDEXING** *(upon owner publish)* |
| **SRAM** | `/brands/sram` | `manufacturer` | `draft` | 1 | Approved | Complete | Pending Pub+Idx | `noindex, nofollow` (while draft) | **APPROVED FOR INDEXING** *(upon owner publish)* |
| **RockShox** | `/brands/rockshox` | `manufacturer` | `draft` | 1 | Approved | Complete | Pending Pub+Idx | `noindex, nofollow` (while draft) | **APPROVED FOR INDEXING** *(upon owner publish)* |
| **Maxxis** | `/brands/maxxis` | `manufacturer` | `draft` | 1 | Approved | Complete | Pending Pub+Idx | `noindex, nofollow` (while draft) | **APPROVED FOR INDEXING** *(upon owner publish)* |
| **DT Swiss** | `/brands/dt-swiss` | `manufacturer` | `draft` | 1 | Approved | Complete | Pending Pub+Idx | `noindex, nofollow` (while draft) | **APPROVED FOR INDEXING** *(upon owner publish)* |
| **Fox Racing** | `/brands/fox` | `manufacturer` | `draft` | 7 *(excl. Fox 38)* | Editorial Ready | Complete | Excluded | `noindex, follow` (if pub) | **HOLD — PRODUCT DATA** *(Fox 38 fork classification)* |
| **FOX Factory** | `/brands/fox-factory` | `manufacturer` | Not in DB | 0 *(1 pending)* | Pending | Pending | Excluded | N/A | **HOLD — OWNER DECISION** *(create record & reassign Fox 38)* |
| **Hope Tech** | `/brands/hope` | `manufacturer` | `draft` | 1 | Needs Review | Complete | Excluded | `noindex, follow` (if pub) | **APPROVED FOR PUBLICATION — NOINDEX** |
| **Renthal** | `/brands/renthal` | `manufacturer` | `draft` | 1 | Needs Review | Complete | Excluded | `noindex, follow` (if pub) | **APPROVED FOR PUBLICATION — NOINDEX** |
| **Five Ten** | `/brands/five-ten` | `manufacturer` | `draft` | 1 | Needs Review | Complete | Excluded | `noindex, follow` (if pub) | **APPROVED FOR PUBLICATION — NOINDEX** |
| **100%** | `/brands/100-percent` | `manufacturer` | `draft` | 1 | Needs Review | Complete | Excluded | `noindex, follow` (if pub) | **APPROVED FOR PUBLICATION — NOINDEX** |
| **Exposure Lights** | `/brands/exposure-lights` | `manufacturer` | `draft` | 1 | Needs Review | Complete | Excluded | `noindex, follow` (if pub) | **APPROVED FOR PUBLICATION — NOINDEX** |
| **EVOC** | `/brands/evoc` | `manufacturer` | `draft` | 1 | Needs Review | Complete | Excluded | `noindex, follow` (if pub) | **APPROVED FOR PUBLICATION — NOINDEX** |
| **RRP** | `/brands/rrp` | `manufacturer` | `draft` | 1 | Needs Review | Complete | Excluded | `noindex, follow` (if pub) | **APPROVED FOR PUBLICATION — NOINDEX** |
| **Crankbrothers** | `/brands/crankbrothers` | `manufacturer` | `draft` | 1 | Needs Review | Complete | Excluded | `noindex, follow` (if pub) | **APPROVED FOR PUBLICATION — NOINDEX** |
| **Santa Cruz** | `/brands/santa-cruz` | `manufacturer` | `draft` | 0 | N/A (0 SKUs) | Complete | Excluded | `noindex, follow` (if pub) | **HOLD — PRODUCT DATA** *(0 SKUs; must remain noindex)* |

---

## 2. Final Product Association Register
- **31 published products** across **18 database brands** preserved with zero mutations.
- **Fox 38 Factory GRIP2 29" Fork** (`cbd36b1d-67d4-45c4-8ebf-28f684a9f6e5`) remains assigned to `fox` in Supabase, and is **excluded from Fox Racing's curated merchandising** in `src/lib/brands/catalogue-brands.ts` until owner approves creating `fox-factory` and reassigning the fork.
- **Santa Cruz** has `0` products and is hard-blocked from indexing in `evaluateBrandIndexingEligibility()`.

---

## 3. Editorial & CMS Acceptance Evidence
- **Editorial Readiness:** Original brand introductions, disciplines, buying guidance, compatibility notes, workshop support, and FAQs implemented in `src/lib/brands/brand-profiles.ts` and editable in Supabase via `editorial_content` / `faqs`.
- **CMS Editability:** `src/app/api/admin/brands/route.ts` + `src/components/admin/AdminBrandsManager.tsx` + `src/app/(admin)/admin/(protected)/brands/page.tsx` provide full RBAC-protected CRUD, Zod validation (`is_indexed` requires `publication_status = 'published'`), `seo_metadata` persistence (`entity_id = brand.id`), and `recordAuditLog`.
- **Directive 019 Conditions:** `/api/inquiries` rate limiting/honeypot/deduplication verified; `Project01CinematicExperience` finish switching verified; live catalogue integration verified.

---

## 4. Technical SEO, Sitemap & Structured Data
- **Metadata Identity:** `seo_metadata.entity_id` uses `brand.id` (UUID); canonical URLs use `https://peakbikes.co.uk/brands/${brand.slug}`.
- **Sitemap (`src/app/sitemap.ts`):** Async, queries `getIndexableBrandSlugsForSitemap()` (`publication_status = 'published' AND is_indexed = true` + product & editorial gates) and `getPublishedStorefrontProducts()`. Draft, archived, `is_indexed = false`, `fox` (held), and `santa-cruz` (0 SKUs) are excluded.
- **Structured Data:** `Brand`, `BreadcrumbList`, `ItemList` (genuine products), and `FAQPage` (when FAQs exist) rendered as JSON-LD on `/brands/[slug]`.

---

## 5. Test Results (Observed After Final Edit)
- **TypeScript (`npx tsc --noEmit`):** **PASS** (0 errors).
- **Unit Tests (`tests/unit/brand-architecture-016b.test.mjs` + `tests/unit/ai-assistant.test.mjs`):** **PASS** (**31 / 31 tests passed**, 0 failed, 0 skipped).
- **Production Build (`npx next build --webpack`):** **PASS** (exit code `0`, compiled in `11.5s`, TypeScript in `7.5s`, `108/108` static pages generated; `/brands`, `/brands/[slug]`, `/brands/[slug]/[...sections]`, `/sitemap.xml`, `/robots.txt`, `/admin/brands` all built cleanly).

---

## 6. Security Findings & Outstanding Defects
1. **`public.brands` Unrestricted `SELECT` Policy:** Production still has `"Public read brands" for select using (true)`. Application queries filter `publication_status = 'published'`, but a follow-up owner-approved RLS hardening migration is recommended to apply the 016B `TO authenticated` policy split, `chk_brands_index_requires_published`, and reverse indexes (`idx_brand_featured_products_product_id`, `idx_brand_relations_related_brand_id`).
2. **Placeholder Product Imagery & Null `logo_url`:** All 31 products still use 5 Unsplash stock URLs and `brands.logo_url` is `null` across all 18 rows in production. Real manufacturer logos and product images should be uploaded before indexing Wave 1 pages.
3. **301 Alias Redirects Not Yet Seeded:** `/brands/fox-racing → /brands/fox`, `/brands/hope-technology → /brands/hope`, `/brands/hope-tech → /brands/hope`, `/brands/100 → /brands/100-percent`, `/brands/exposure → /brands/exposure-lights`, `/brands/rapidracerproducts → /brands/rrp` are ready to be inserted into `public.url_redirects` upon approval.

---

## 7. Production Deployment Recommendation & Owner Decisions Required
**Recommendation:** **HOLD PRODUCTION PUBLICATION & INDEXING** until the owner approves the decisions below; local codebase is ready to deploy once approved.

### Explicit Owner Decisions Still Required
1. **Production Code Deployment:** Approve deploying the updated Next.js application (`CD-021`/`CD-022`/`CD-023` local changes) to Vercel.
2. **016B Database Hardening Migration:** Approve applying the delta from `202612220002` (`chk_brands_index_requires_published`, reverse indexes, and `TO authenticated` RLS split) + tightening `public.brands` public-read RLS.
3. **Brand Publication (`publication_status = 'published'`):** Approve publishing the 17 stocked brands (plus `santa-cruz` as `PUBLISHED_NOINDEX` or keep `draft`) to resolve the 10 navigation 404s.
4. **Search Indexing (`is_indexed = true`):** Approve enabling indexing for the 8 `APPROVED FOR INDEXING` brands (`peak-bikes`, `endura`, `peatys`, `shimano`, `sram`, `rockshox`, `maxxis`, `dt-swiss`).
5. **FOX Factory Creation & Fox 38 Reassignment:** Approve creating `FOX Factory` (`fox-factory`) and reassigning `Fox 38 Factory GRIP2 29" Fork` (`cbd36b1d-67d4-45c4-8ebf-28f684a9f6e5`) from `fox` to `fox-factory`, unblocking `Fox Racing` (`fox`) for indexing.
6. **301 Alias Redirects:** Approve seeding the 6 legacy brand alias redirects in `public.url_redirects`.
