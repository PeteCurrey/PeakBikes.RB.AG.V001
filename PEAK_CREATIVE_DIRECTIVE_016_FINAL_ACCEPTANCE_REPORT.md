# PEAK CREATIVE DIRECTIVE 016 — FINAL ACCEPTANCE REPORT

**Project:** Peak Bikes  
**Production URL:** `https://peak-bikes-rb-ag-v001.vercel.app/`  
**Deployment ID / Alias:** `peak-bikes-rb-ag-v001-d400l1keo-peter-currey-s-projects.vercel.app` (`Ready`)  
**Repository:** `PeteCurrey/PeakBikes.RB.AG.V001`  
**Base Git Commit:** `8c86c5185ddf9653b14b95098ab0a91b343a3286` (`main`)  
**Date:** 22 December 2026  

---

## A. Executive Summary

### What Was Completed
- **Hybrid Retail Design System:** Transitioned Peak Bikes from a predominantly dark AI-SaaS aesthetic (`#060A14` / `#2DD4BF` teal) to a specialist cycling retail hybrid theme (`#F7F7F5` Background, `#FFFFFF` Surface, `#17191B` Graphite, `#373B3E` Slate, `#74787B` Muted Text, `#E5E5E2` Border, `#E65B27` Trail Orange, `#D9E2D4` Muted Sage) while preserving the dark editorial hero on `/` and the dark `/admin` console.
- **Flagship Bike Builder Redesign (`/builder`):** Replaced AI-SaaS framing (`AI Bike Builder`, `Unified AI Experience`) with specialist retail positioning (**Build Your Dream Bike**), three clear starting journeys (*Build a Complete Bike*, *Upgrade My Bike*, *Help Me Choose*), a two-column light configurator, explicit 3-state compatibility badges (*Compatible — Verified*, *Needs Checking*, *Not Compatible*), saved-build restore/save controls, live VAT-aware totals, an unobtrusive mobile sticky total bar, and a Pit Crew handoff button.
- **Peak Bikes Pit Crew (`TrailAssistantWidget.tsx`):** Redesigned the floating assistant into a clean light-surface retail advisor (**Peak Bikes Pit Crew**) with a dark `#17191B` header, preserving live Supabase catalogue lookup, compatibility checks, and workshop handoff.
- **Storefront & Account Light Theme Rollout:** Updated `Header.jsx`, `SiteWideBanner.jsx`, `Footer.jsx`, `HomePage.jsx`, `ProductCard.jsx`, `ProductSlider.jsx`, `BrandBar.jsx`, `UspRibbon.jsx`, `FinanceBanner.jsx`, `NewsletterBanner.jsx`, `PlpPage.jsx`, `PdpPage.jsx`, `BrandsPage.jsx`, `NotFoundPage.jsx`, and `AccountShell.tsx`.
- **Homepage Merchandising Remediation:** Removed the off-brand 3D energy-can scroll section (`ThreeDCanScroll`) from `/` and deduplicated the New Arrivals and Current Deals product sliders so products are not repeated unnecessarily.
- **Catalogue Manufacturer Remediation (Supabase):** Audited all 31 published products and 13 brands; created missing manufacturer records (`100%`, `EVOC`, `Exposure Lights`, `Crankbrothers`, `RRP`) and corrected 5 confirmed product-to-brand mismatches while preserving all product IDs, slugs, pricing, and category links.
- **Legal, Address & Commercial Accuracy:** Removed placeholder `Company No. 12345678`, `VAT No. 123 4567 89`, `1 Peak Street, Sheffield, S1 1AA`, and unverified Novuna/FCA/0% APR claims across `Footer.jsx`, `src/config/legal.ts`, `src/lib/legal/legal-content-registry.ts`, `src/app/legal/page.tsx`, and `FinanceBanner.jsx`. Replaced with verified business address (`Unit 2 Old Brick Works Lane, Chesterfield, S41 7JD, United Kingdom`).

### What Remains Outstanding
- Business-owner verification of official UK Company Registration Number, VAT Registration Number (if VAT-registered), and any formal FCA/finance provider agreements before re-enabling finance calculators.
- Pre-existing ESLint warnings/errors in legacy admin/JSX files (42 errors / 37 warnings recorded in baseline `npm run lint`, primarily `react/no-unescaped-entities` and `react-hooks/set-state-in-effect`).
- End-to-end live Stripe payment completion test (requires live/test checkout session completion by owner).
- Updating `chatbot_settings.launcher_label` in Supabase admin settings if `"Ask Sam"` should be changed to `"Ask Pit Crew"` in the DB row.

### Overall Acceptance Recommendation
**B — DEPLOYED, CONDITIONALLY READY**

---

## B. Production Baseline

| Item | Value / Status |
|---|---|
| Original Git Commit | `8c86c5185ddf9653b14b95098ab0a91b343a3286` (`main`) |
| Working Tree | Modified & untracked Directive 016 files ready to commit |
| Production URL | `https://peak-bikes-rb-ag-v001.vercel.app/` |
| Production Deployment | `peak-bikes-rb-ag-v001-d400l1keo-peter-currey-s-projects.vercel.app` (`Ready`, 50s build) |
| Framework & Key Deps | Next.js `16.5.1`, React `18.3.1`, TypeScript `~6.0.3`, Tailwind CSS `3.4.10`, Supabase JS `2.120.0`, Stripe `23.4.0` |
| Database Changes | **No schema or migration changes.** Data-only `brands` inserts (5) and `products.brand_id` updates (5) in Supabase `eppddahwzrfeavsyxobz`. |

---

## C. Route-by-Route Implementation Report

| Route Path | Previous Theme | New Theme | Key Components Modified | Desktop (1440×900) | Mobile (390×844) |
|---|---|---|---|---|---|
| `/` | Dark | Hybrid (Dark Hero + Light Commerce) | `HomePage.jsx`, `CinematicHero.jsx`, `Header.jsx`, `Footer.jsx`, `BrandBar.jsx`, `ProductSlider.jsx`, `UspRibbon.jsx`, `FinanceBanner.jsx`, `NewsletterBanner.jsx` | PASS (200, no overflow) | PASS (200, no overflow) |
| `/bikes`, `/bikes/[subcat]`, `/bikes/all` | Dark | Light | `PlpPage.jsx`, `ProductCard.jsx`, `Badge.jsx` | PASS (200, no overflow) | PASS (200, no overflow) |
| `/components`, `/clothing`, `/helmets` | Dark | Light | `PlpPage.jsx`, `ProductCard.jsx` | PASS (200, no overflow) | — |
| `/brands` | Dark | Light | `BrandsPage.jsx` | PASS (200, no overflow) | — |
| `/products/[slug]` | Dark | Light | `PdpPage.jsx` | PASS (200, no overflow) | PASS (200, no overflow) |
| `/builder` | Dark | Light | `UnifiedBikeBuilder.tsx`, `builder/page.tsx` | PASS (200, no overflow) | PASS (200, no overflow) |
| `/services`, `/services/*` | Dark | Preserved (Hybrid/Service) | `Header.jsx`, `Footer.jsx` | PASS (200, no overflow) | PASS (200, no overflow) |
| `/mobile-bike-shop`, `/mobile-bike-shop/*` | Dark | Preserved (Service) | `Header.jsx`, `Footer.jsx` | PASS (200, no overflow) | — |
| `/account`, `/account/*` | Dark | Light | `AccountShell.tsx` | Auth redirect verified | — |
| `/legal`, `/legal/[slug]` | Dark | Preserved + Legal Copy Fixed | `legal.ts`, `legal-content-registry.ts`, `legal/page.tsx` | PASS (200, no overflow) | — |
| `/admin`, `/admin/*` | Dark | Dark (Retained) | Untouched (`AdminRootLayout`) | PASS (200, no overflow) | — |

Screenshot evidence captured locally in `scratch/cd016-screenshots/` (`desktop-home.png`, `desktop-bikes-all.png`, `desktop-pdp.png`, `desktop-builder.png`, `builder-confirm-modal.png`, `builder-basket-drawer.png`, `mobile-builder.png`, `desktop-admin-login.png`).

---

## D. Bike Builder Evidence

- **Positioning & Entry Journeys:** `UnifiedBikeBuilder.tsx` now presents *Build Your Dream Bike* with three starting journeys (*Build a Complete Bike*, *Upgrade My Bike*, *Help Me Choose*) and removes internal AI-SaaS terminology.
- **Two-Column Light Layout:** Left column houses *1. Frame & Bike Platform* and *2. Component Compatibility & Upgrades* across all `BUILDER_SLOTS`; right column houses *Your Build* summary, base bike preview, compatibility overview, live VAT-aware pricing, *Add Build to Basket*, *Save Build*, and *Ask Pit Crew*.
- **Compatibility States:** Preserved `evaluateComponentCompatibility()` and rendered three distinct labelled states: **Compatible — Verified**, **Needs Checking**, and **Not Compatible** (with icons and text, never colour alone).
- **Verified Flows:** Tested clicking *Add Build to Basket (3)* → *Confirm Build Addition to Basket* modal → *Confirm & Add to Basket* adding the base bike + compatible in-stock components to the basket drawer.
- **Mobile Experience:** Added category selector pills on mobile and a fixed unobtrusive bottom total bar with quick jump to *Summary* and *Add* action.

---

## E. Data Integrity Report

Audited all **31 published products** and **13 initial brands** in Supabase (`eppddahwzrfeavsyxobz`):

| Product ID | Product Name | Previous Brand | Corrected Brand | Verification |
|---|---|---|---|---|
| `6e721f7b-6c1e-47de-a89e-c47eaded2341` | 100% Armega MTB Goggles with Ultra HD Lens | Fox Racing | **100%** (`4a152c21-5623-4b47-955d-d5657d3f9c02`) | Confirmed from product title |
| `621b8a64-42c7-4a46-a180-520f85dbc031` | EVOC Hip Pack Pro 3L with 1.5L Hydration Bladder | Endura | **EVOC** (`538eda8f-bce0-4fbb-9bc0-987a7c25dcda`) | Confirmed from product title |
| `9b07d0b3-9e60-43c6-bdf3-cb6b215a498d` | Exposure Lights Diablo MK13 2000 Lumen Light | Hope Tech | **Exposure Lights** (`e9f343a1-0d9b-4500-b533-55e43743e1ca`) | Confirmed from product title |
| `b7466289-27c3-4bf0-ba67-c51a8cda3c8f` | Crankbrothers M19 Trail Multi-Tool + Case | Peaty's | **Crankbrothers** (`11d55314-9f2a-4337-9ba0-85586b064afb`) | Confirmed from product title |
| `c30661c1-af09-4892-a079-00c2d104b34c` | RRP ProGuard Bolt-On MTB Mudguard | Peaty's | **RRP** (`5f4589e9-0b39-4e1c-b00b-d97572081437`) | Confirmed from product title |

All product IDs, slugs, prices, stock counts, and category relationships were preserved.

---

## F. Legal and Commercial Report

- **Company No. & VAT No.:** Removed `12345678` and `GB 123 4567 89` from `Footer.jsx`, `src/config/legal.ts`, `src/lib/legal/legal-content-registry.ts`, and `src/app/legal/page.tsx`. Marked as `Pending owner verification` in config and omitted from public footer.
- **Business Address:** Replaced `1 Peak Street, Sheffield, S1 1AA` with `Unit 2 Old Brick Works Lane, Chesterfield, S41 7JD, United Kingdom` across footer and legal configuration.
- **Finance & Trust Claims:** Removed unsupported `Novuna Personal Finance`, `FCA Credit Broking`, `0% APR on orders over £99 with instant online decision`, `Cytech-accredited`, and `42-point PDI` claims from `Footer.jsx`, `FinanceBanner.jsx`, `PdpPage.jsx`, `BrandsPage.jsx`, `UspRibbon.jsx`, and `legal-content-registry.ts` until owner verification is provided.

---

## G. Functional QA Results

| ID | Test Description | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| QA-01 | TypeScript check (`npx tsc --noEmit`) | 0 errors | 0 errors | **PASS** |
| QA-02 | Unit test suite (142 tests across admin, services, AI assistant, Stripe, VAT) | All pass | 142/142 passed | **PASS** |
| QA-03 | Production Next.js build (`npx next build --webpack`) | Clean build | Compiled & generated 109 static pages | **PASS** |
| QA-04 | Live production route rendering (13 desktop + 5 mobile routes) | HTTP 200, zero horizontal overflow | All 18 checks HTTP 200, `overflow: false` | **PASS** |
| QA-05 | Bike Builder basket confirmation & drawer handoff | Explicit modal confirmation adds eligible items | Modal opened and added 3 eligible items to basket | **PASS** |
| QA-06 | Live Stripe Checkout payment completion | End-to-end live payment & webhook settlement | Not executed on live production | **BLOCKED (Owner sign-off)** |

---

## H. Performance and Accessibility

- **Responsive & Overflow:** Verified `document.documentElement.scrollWidth <= window.innerWidth + 1` on desktop (`1440×900`) and mobile (`390×844`) across all tested routes.
- **Accessibility Improvements:** Compatibility states on `/builder` use icon + explicit text labels (*Compatible — Verified*, *Needs Checking*, *Not Compatible*); form inputs have explicit `<label>` or `aria-label` attributes; high-contrast `#17191B` text on `#F7F7F5` / `#FFFFFF` surfaces.
- **Core Web Vitals:** Lighthouse/CWV telemetry was not run in this CLI session; flagged for post-deploy monitoring.

---

## I. Security and Database Assurance

- **RLS, Auth, MFA, Stripe & Webhooks:** No changes were made to Supabase RLS policies, auth middleware (`src/proxy.ts`), admin MFA/TOTP flows, Stripe checkout API routes, or webhook signature verification.
- **Secrets:** No service-role keys or Stripe secrets were exposed in client-side code or reports.
- **Schema:** Zero schema migrations were modified or executed.

---

## J. Deployment and Rollback

- **Final Deployment URL:** `https://peak-bikes-rb-ag-v001.vercel.app/`
- **Deployment Reference:** `peak-bikes-rb-ag-v001-d400l1keo-peter-currey-s-projects.vercel.app`
- **Build Result:** `Ready` in `50s` via `vercel deploy --prod --yes --scope peter-currey-s-projects`.
- **Rollback Reference:** Previous production deployment `dpl_8oWy4VQeBcfkBp7TM7xQyMAaAJBQ` (commit `8c86c5185ddf9653b14b95098ab0a91b343a3286`) can be re-promoted via Vercel Dashboard or `vercel redeploy`.

---

## K. Outstanding Snagging Register

| Priority | Description | Affected Route / System | Business Impact | Recommended Remediation | Status |
|---|---|---|---|---|---|
| **P1** | Company Registration & VAT numbers awaiting owner confirmation | Footer / Legal | Legal disclosure completeness | Provide verified Companies House & VAT numbers for `src/config/legal.ts` and `Footer.jsx` | Open (Owner action) |
| **P1** | Live Stripe Checkout end-to-end transaction verification | `/checkout`, `/api/webhooks/payments` | Commercial payment readiness | Execute 1 controlled live/test transaction and verify webhook `200` | Open (Owner action) |
| **P2** | `chatbot_settings.launcher_label` in DB still shows `"Ask Sam"` | Floating Pit Crew launcher | Minor branding inconsistency | Update `launcher_label` to `"Ask Pit Crew"` in `/admin/configuration/settings` or DB | Open |
| **P2** | Pre-existing ESLint errors in legacy files (42 errors) | Legacy JSX / Admin components | CI lint hygiene | Resolve `react/no-unescaped-entities` and `react-hooks/set-state-in-effect` in follow-up | Open |
| **P3** | Core Web Vitals (LCP/INP/CLS) measurement | Storefront routes | Performance benchmarking | Run Lighthouse / Vercel Speed Insights on live URL | Open |
