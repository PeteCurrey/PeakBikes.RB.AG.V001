# PEAK DIRECTIVE 020 — DIRECTIVE 019 ACCEPTANCE AUDIT

**Baseline Commit:** `180530ca9da206035ca9425e0f1a376428cbe80f`  
**Audit Date:** 22 December 2026

## 1. Independent Route & Asset Verification

All six Directive 019 routes were audited against the live codebase and Playwright production server (`next start`):

| Route | HTTP Status | Overflow (`1440×900`) | Local Assets | Status |
|---|---|---|---|---|
| `/brands` | 200 | `false` | Verified | **PASS** |
| `/brands/alkota` | 200 | `false` | Verified (`/images/brands/alkota/project-01/*`) | **PASS** |
| `/brands/alkota/project-01` | 200 | `false` | Verified | **PASS** |
| `/brands/alkota/project-01/engineering` | 200 | `false` | Verified | **PASS** |
| `/brands/alkota/project-01/components` | 200 | `false` | Verified | **PASS** |
| `/brands/alkota/journal` | 200 | `false` | Verified | **PASS** |

## 2. Discrepancies Found & Remediated in Directive 020

1. **Critical Storefront Catalogue Query Bug (`PGRST201`):**
   - **Finding:** During Playwright QA on `/brands/alkota/project-01/components`, `getPublishedStorefrontProducts()` in `src/lib/storefront/catalogue.ts` failed with PostgREST error `PGRST201` (`Could not embed because more than one relationship was found for 'products' and 'brands'`), returning `products: []` instead of the 31 published Supabase products.
   - **Remediation:** Disambiguated the foreign key embed in `src/lib/storefront/catalogue.ts` from `brands ( name )` to `brands!products_brand_id_fkey ( name )`. All 31 published products now load cleanly.
2. **Component Association Granularity:**
   - **Finding:** Directive 019 only supported a 2-state component link (`Exact match` or `Not stocked`).
   - **Remediation:** Upgraded to the 3-state model (`exact`, `alternative`, `not_stocked`) in `src/lib/brands/ecosystem.ts` and `src/components/brands/Project01ComponentsView.tsx`.
3. **CMS Page Override Wiring:**
   - **Finding:** `src/app/(storefront)/brands/[slug]/page.tsx` and `[...sections]/page.tsx` did not read published overrides from `cms_pages`.
   - **Remediation:** Wired `getPublishedMerchandisingPage` into both route handlers so published Merchandising Studio edits override baseline SEO/hero/intro content.
