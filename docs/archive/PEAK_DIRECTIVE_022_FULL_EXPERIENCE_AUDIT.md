# PEAK DIRECTIVE 022 — FULL EXPERIENCE AUDIT & REMEDIATION REPORT

**Project:** Peak Bikes  
**Production URL:** https://peak-bikes-rb-ag-v001.vercel.app/  
**Production Deployment ID:** `dpl_HrLiXFtuYFctNJfcLv2CHpjgXWYE` (`peak-bikes-rb-ag-v001-mfm87u19a-peter-currey-s-projects.vercel.app`)  
**Git Commit:** `4a641cc` (pushed to `origin/main`)  
**Date:** 2026-12-22

---

## 1. Directive 021 Reconciliation — Root Cause Findings

Live inspection of `https://peak-bikes-rb-ag-v001.vercel.app/` prior to remediation confirmed the reported discrepancies:

1. **Homepage (`src/views/HomePage.jsx`):** Commit `581036c` had re-introduced `ProductSlider` sections titled `"Best Sellers"`, `"New Arrivals"`, `"Components & Riding Essentials"`, and `"Current Deals / Featured Bikes"`, as well as an `"ALKOTA — Project 01"` spotlight and `Project01CinematicExperience` on the homepage. Because `src/lib/admin/__tests__/directive-021-empty-catalogue.test.ts` asserted `!homeSrc.includes('Best Sellers')`, the unit test suite had 1 failing test.
2. **`/bikes` & Category Editorial Data (`src/data/bikes-editorial.ts`, `src/components/editorial/CategoryLandingView.tsx`):** Hardcoded indicative prices (`From £1,399`, `£1,199`, `£699`, `£6,499`) and `"In Stock"` claims remained in editorial cards and youth sizing modules.
3. **Promos & Navigation (`src/data/promos.js`, `src/data/mega-menu.ts`, `src/app/(storefront)/sale/page.tsx`, `src/views/PlpPage.jsx`):** `promos.js` retained legacy fictional product promo cards, and `/sale` / mega-menu used `"Clearance"` terminology.

All root causes were remediated in code, verified locally via unit tests + Playwright + `next build --webpack`, and deployed to Vercel production.

---

## 2. Complete Route Inventory (Public Storefront, Account, Legal, Checkout)

| Route Pattern | Purpose | Template / Component | Key Interactions & Status |
| :--- | :--- | :--- | :--- |
| `/` | Editorial Storefront Home | `HomePage.jsx` | Hero, 5 riding disciplines, 4 MTB categories, empty-catalogue notice (or live builds when published), equipment discovery, BrandBar, AI Bike Builder intro, Chesterfield workshop, Peak Bikes Mobile, technical guides, finance/USP/newsletter. |
| `/bikes` | Bikes Hub | `BikesLandingView.tsx` | Discipline cards, empty-state/live showcase, Ride Your Way, Featured Brands, editorial guides. |
| `/bikes/[subcat]` | Discipline & Category Landing | `CategoryLandingView.tsx` | `mountain`, `road`, `gravel`, `electric`, `kids`, plus PLP subcategories (`full-suspension`, `hardtail`, `downhill`, `dirt-jump`). Fabricated prices & stock claims removed. |
| `/bikes/all` | Full Bikes Catalogue | `PlpPage.jsx` | Live Supabase query; renders `EmptyCatalogueState` when 0 products published. |
| `/components`, `/components/[subcat]` | MTB Components | `PlpPage.jsx` | Live Supabase query; renders `EmptyCatalogueState` when 0 products published. |
| `/clothing`, `/clothing/[subcat]` | Trail Apparel | `PlpPage.jsx` | Live Supabase query; renders `EmptyCatalogueState` when 0 products published. |
| `/helmets`, `/helmets/[subcat]` | Helmets & Protection | `PlpPage.jsx` | Live Supabase query; renders `EmptyCatalogueState` when 0 products published. |
| `/accessories`, `/accessories/[subcat]` | Trail Accessories | `PlpPage.jsx` | Live Supabase query; renders `EmptyCatalogueState` when 0 products published. |
| `/sale` | Seasonal Offers & Outlet | `PlpPage.jsx` (`saleOnly`) | Renamed from "Clearance & Deals"; renders `EmptyCatalogueState` when 0 offers published. |
| `/products/[slug]` | Product Detail Page | `PdpPage.jsx` | Strict slug lookup; renders light-themed `Product Unavailable` state with `/bikes/all` and `/services` CTAs when slug not found. |
| `/brands`, `/brands/[slug]`, `/brands/alkota/*` | Manufacturer Directory & Brand Worlds | `BrandsPage.jsx`, `BrandHubView.tsx`, `ManufacturerBrandView.tsx` | Distinguishes directory presence from published stock; ALKOTA labelled Pre-Production Development. |
| `/builder` | AI Bike Builder | `UnifiedBikeBuilder.tsx` | Zero-Catalogue Planning Mode banner; hides £0 totals and disables basket purchase button when 0 products exist; retains questionnaire, sizing, and Pit Crew guidance. |
| `/services`, `/services/plans`, `/services/repairs`, `/services/workshop-booking` | Chesterfield Workshop | `ServiceBookingFlow.tsx`, `RepairsDirectoryClient.tsx` | Differentiates `Booking Request Received` from `Confirmed Appointment`. |
| `/mobile-bike-shop/*` | Peak Bikes Mobile | `PostcodeChecker.tsx`, `ServiceBookingFlow.tsx` | Postcode coverage check (`S40–S45`, `DE4`, `DE45`), mobile service plans, booking request flow, FAQ. |
| `/info/[slug]` | Advice, Finance, C2W, Delivery, Returns, Sizing, Warranty, About, Contact, Help | `InfoPage.jsx` | Editorial guidance & interactive finance/C2W calculators. |
| `/legal`, `/legal/[slug]` | Legal & Governance Centre | `src/app/legal/*` | 24 static-generated policy pages. |
| `/checkout`, `/checkout/return` | Embedded Stripe Checkout | `EmbeddedCheckoutClient.tsx` | Handles empty basket gracefully; Stripe test-mode gated; server-side variant/price validation. |
| `/login`, `/account/*` | Customer Account Portal | `src/app/(account)/*` | Auth, orders, garage, bikes, service history, returns, support, Peak Club (RLS protected). |

---

## 3. Design System & Typography Standardisation

- **Primary Typeface:** `Work Sans` loaded via `next/font/google` (`src/app/fonts.ts`, weights `200–700`, `display: 'swap'`, CSS variable `--font-work`) applied to `<html>` and `<body>` in `src/app/layout.tsx`.
- **Legacy Font Removal:** Replaced lingering `'Barlow Condensed'` declarations on `.pb-tag`, `.rb-tag`, `.rb-btn-primary`, and `.rb-btn-outline` in `src/index.css` with `var(--font-work), 'Work Sans', sans-serif`.
- **Centralised CSS Tokens (`src/index.css`):** Added standardised tokens for `--pb-container-max` (`1440px`), `--pb-content-max` (`1280px`), gutters, section spacing, radii (`--pb-radius-sm: 2px`, `--pb-radius-md: 4px`), button/input heights (`44px`), and fluid type scale (`--pb-text-display` through `--pb-text-caption`).
- **Accessibility & Motion:** Added global `:focus-visible` outline (`2px solid #739376`) and global `@media (prefers-reduced-motion: reduce)` rule.

---

## 4. Photography & Media System (`src/data/media.ts`)

Created centralised `MEDIA_REGISTRY` in `src/data/media.ts` organised into the four required categories:
1. **Riding & Lifestyle:** `heroMain`, `heroTrailLine`, `ridingExperience`, `riderTrail`, `lifestyleEnvironment` (labelled `isConceptVisualisation: true`).
2. **Technical:** `componentsDetail`.
3. **Workshop:** `workshopHero`, `supplierWorkshop`, `staffOperations`, `mobileVanProfile`, `mobileRearDoors`, `mobileInteriorTools`, `mobileTechnicianServicing`, `mobileTechnicianHome`, `mobileWorkplace` (mobile van renders labelled as concept visualisations).
4. **Brand & Editorial:** `peakLogo`, `alkotaHero`.

Zero Unsplash URLs remain in `src/`.

---

## 5. Verification & Test Results

- **Unit Tests (`node --test src/lib/admin/__tests__/*.test.ts`):** **123 / 123 passed** (0 failed).
- **Production Build (`npx next build --webpack`):** Exited 0 cleanly across all storefront, account, admin, legal, and API routes.
- **Playwright QA (`tests/e2e/directive-022-full-qa.spec.ts`):**
  - Local production server (`http://127.0.0.1:3100`): **9 / 9 passed**.
  - Live Vercel production (`https://peak-bikes-rb-ag-v001.vercel.app/`): verified in browser (see live run results).
- **Security & Data Integrity:** Supabase RLS, admin RBAC, MFA (`aal2`), and live Stripe environment gates preserved untouched. Zero fabricated products or demo fixtures in production.
