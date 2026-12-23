# PEAK DIRECTIVE 019 — TECHNICAL IMPLEMENTATION

**Date:** 22 December 2026  

---

## 1. 2.5D Photographic Experience & Future 3D Adapter (`Project01CinematicExperience.tsx`)

Because `alkotabikes.ag.v001` does not yet contain a CAD-derived `.glb` file (`docs/3D_ARCHITECTURE.md`), Project 01 uses a 5-stage scroll-driven 2.5D photographic presentation across verified ALKOTA assets (`Glacier White` and `Naked Carbon` finish toggle):

1. `01 · Introduction` (`project01-glacier-white-hero.jpg` / `project01-naked-carbon-hero.jpg`)
2. `02 · Frame & Silhouette` (`standalone-white-bike-presentation.jpg` / `standalone-black-bike-presentation.jpg`)
3. `03 · Suspension Architecture` (`workshop-chassis-assembly.jpg`)
4. `04 · Component Architecture` (`project01-glacier-white.jpg` / `project01-naked-carbon-studio.png`)
5. `05 · Complete System` (Full presentation + links to Engineering & Components)

- **Future GLB Contract:** `Project01PresentationAsset` separates `mode: '2.5d_photographic' | 'glb_3d'`, `glbPath`, and `finish` so a future CAD-derived GLB can replace the 2.5D stage without rebuilding routes.
- **Mobile & Reduced Motion:** Viewports `< 768px` or `prefers-reduced-motion: reduce` render a clean, non-pinned editorial presentation with finish switching and zero WebGL dependency.

## 2. Interest Capture & Existing CRM Integration (`Project01InterestForm.tsx`)

- Project 01 has no retail price, stock, or checkout journey.
- `Project01InterestForm` posts directly to Peak Bikes' existing `/api/inquiries` endpoint (rate-limited, honeypot-protected, `link_unverified_enquiry_customer` RPC + `inquiries` & `leads` inserts).
- Includes explicit UK GDPR privacy consent (required) and separate opt-in marketing updates checkbox (unchecked by default).

## 3. SEO, Structured Data & Analytics

- **Metadata & JSON-LD:** Each route generates unique title, description, canonical URL, Open Graph image, `BreadcrumbList`, and `Brand` / `WebPage` / `Article` schema (never `Product` or `Offer` for pre-production Project 01).
- **Analytics (`src/lib/analytics/brand-events.ts`):** Consent-aware `trackBrandEvent()` emitting `brand_landing_view`, `brand_cta_click`, `project01_cinematic_start`, `project01_stage_view`, `project01_finish_select`, `project01_component_click`, `project01_interest_submit`, and `brand_product_click` with deduplication (`onceKey`) and zero PII.
