# PEAK CREATIVE DIRECTIVE 018 — FINAL REPORT

**Project:** Peak Bikes  
**Production URL:** `https://peak-bikes-rb-ag-v001.vercel.app/`  
**Repository:** `PeteCurrey/PeakBikes.RB.AG.V001` (`main`)  
**Date:** 22 December 2026  

---

## 1. Executive Summary of Creative Changes

- **Restored Scroll-Driven 3D Experience (`CinematicBikeScroll`):** Replaced the removed Red Bull can animation (`ThreeDCanScroll`) with a cycling-led procedural 3D full-suspension enduro mountain bike (`src/components/CinematicBikeScroll.tsx`) driven by scroll progress across 5 narrative stages (*01 · Silhouette*, *02 · Geometry*, *03 · Suspension & Drive*, *04 · Trail Ready*, *05 · Ride Peak*) with drag-to-rotate 360° inspection, `IntersectionObserver` lazy initialisation, `prefers-reduced-motion` static fallback, WebGL capability check, and a simplified mobile layout.
- **Full-Width Editorial Homepage Photography:** Generated three bespoke, unbranded, watermark-free 16:9 cycling photographs (`public/images/editorial/hero-trail-line.jpg`, `riding-experience.jpg`, `components-detail.jpg`) and paired them with our verified workshop photography (`05-technician-servicing-mtb.webp`) across full-width edge-to-edge editorial sections.
- **Homepage Editorial Sequence (`src/views/HomePage.jsx`):** Reworked the homepage into an alternating editorial + commerce rhythm:
  1. Announcement bar & main navigation
  2. **Section A — Opening Campaign Hero:** **FIND YOUR NEXT LINE.** (`CinematicHero.jsx`)
  3. **Key Shopping Categories:** 5-column visual discipline grid (`#categories`)
  4. **Section B — Cinematic 3D Bike Scroll:** **BUILT FOR THE RIDE.** (`CinematicBikeScroll.tsx`)
  5. **Featured Bikes:** Light-theme `ProductSlider`
  6. **Section C — Riding Experience:** **MORE THAN THE BIKE.** (`EditorialBannerSection.tsx`)
  7. **Featured Brands:** `BrandBar`
  8. **Section D — Performance & Technology:** **EVERY DETAIL MATTERS.** (`EditorialBannerSection.tsx`)
  9. **Components & Riding Essentials:** Light-theme `ProductSlider`
  10. **Section E — Workshop & Expertise:** **EXPERTISE BEHIND EVERY RIDE.** (`EditorialBannerSection.tsx`)
  11. **Workshop / Service Trust, USP Ribbon, Newsletter & Footer**
- **Sticky Scroll Fix:** Updated `body` in `src/index.css` from `overflow-x: hidden` to `overflow-x: clip` so `position: sticky` in `CinematicBikeScroll` and `UnifiedBikeBuilder` pins reliably across Chromium and WebKit.

---

## 2. `ThreeDCanScroll` Investigation & Reuse Decisions

- **Reused Mechanics:** Retained `ThreeDCanScroll`'s lightweight direct `three` (`THREE.WebGLRenderer`, `PerspectiveCamera`, `ACESFilmicToneMapping`), sticky viewport inside a scroll container, normalised `0..1` scroll progress math, mouse-move tilt lerp, and drag-to-rotate interaction.
- **Improvements Made:**
  - Shortened scroll container from `380vh` to `280vh` to avoid excessive pinning.
  - Added `IntersectionObserver` lazy initialisation and off-screen RAF pausing so WebGL is not loaded or rendering when outside the viewport.
  - Added `prefers-reduced-motion`, `< 768px` mobile, and WebGL availability checks with a clean static photographic fallback.

---

## 3. 3D Model & Photography Asset Sourcing / Licensing

| Asset | Source / Type | Licence / Notes |
|---|---|---|
| 3D Enduro Mountain Bike (`CinematicBikeScroll.tsx`) | Original procedural Three.js geometry (carbon triangles, Kashima-gold fork/shock/dropper, 29" spoked wheels, 200mm disc rotors, drivetrain, cockpit) | Original Peak Bikes code; zero external unlicensed 3D models. Not presented as a specific stocked SKU. |
| `public/images/editorial/hero-trail-line.jpg` | Original generated Peak District ridge riding photography (1344×768) | Original bespoke asset; unbranded, no watermarks. |
| `public/images/editorial/riding-experience.jpg` | Original generated forest singletrack lifestyle photography (1344×768) | Original bespoke asset; unbranded, no watermarks. |
| `public/images/editorial/components-detail.jpg` | Original generated suspension/brake/drivetrain macro photography (1344×768) | Original bespoke asset; unbranded, no watermarks. |
| `public/images/mobile-workshop/webp/05-technician-servicing-mtb.webp` | Existing Peak Bikes workshop photography (1600w) | Existing verified Peak Bikes asset. |

---

## 4. Verification, Multi-Viewport & Accessibility Results

### Automated Checks
- **TypeScript (`npx tsc --noEmit`):** `0` errors.
- **Unit Tests:** `142/142` passed (`ai-assistant.test.mjs`, `services-016.test.ts`, `src/lib/admin/__tests__/*.test.ts`).
- **Production Build (`npx next build --webpack`):** Compiled and generated 109 static pages cleanly.

### Playwright Multi-Viewport & Functional Verification
Tested on production build (`next start`) across all 5 required viewports:

| Viewport | HTTP Status | Horizontal Overflow | Hero Visible | 3D / Fallback Treatment |
|---|---|---|---|---|
| `1440 × 900` (Desktop) | `200` | `false` | `true` | Interactive WebGL 3D bike + sticky 5-stage scroll |
| `1366 × 768` (Laptop) | `200` | `false` | `true` | Interactive WebGL 3D bike + sticky 5-stage scroll |
| `768 × 1024` (Tablet) | `200` | `false` | `true` | Interactive WebGL 3D bike + sticky 5-stage scroll |
| `390 × 844` (Mobile) | `200` | `false` | `true` | Simplified static editorial fallback (no touch blocking) |
| `360 × 800` (Mobile) | `200` | `false` | `true` | Simplified static editorial fallback (no touch blocking) |

- **Reduced Motion (`prefers-reduced-motion: reduce`):** `staticFallbackRendered: true`, `webglCanvasCount: 0`.
- **Scroll Progression:** Verified 3D stage transitions advance on scroll (`progressedToLaterStage: true`, `canvasPresent: true`).
- **Screenshots Captured:** Saved in `scratch/cd018-screenshots/` (`home-desktop-1440x900.png`, `bike3d-desktop-1440x900.png`, `home-mobile-390x844.png`, `bike3d-mobile-390x844.png`, `section-c-riding.png`, `section-d-components.png`, `section-e-workshop.png`).

---

## 5. Production Preservation Confirmation

- **Database & Schema:** Zero Supabase schema, RLS, or data modifications.
- **Routes & Commerce:** All `/bikes`, `/components`, `/clothing`, `/helmets`, `/brands`, `/products/[slug]`, `/builder`, `/services`, `/mobile-bike-shop`, `/account`, `/checkout`, and `/admin` routes and APIs preserved intact.
- **Theme:** Light retail palette (`#F7F7F5` / `#FFFFFF` / `#17191B` / `#E65B27`) preserved across storefront; `/admin` dark theme untouched.

---

## 6. Final Acceptance Classification

### **A — APPROVED**

The restored scroll-driven 3D mountain bike experience (`CinematicBikeScroll`), bespoke full-width editorial photography, updated homepage rhythm, responsive mobile/tablet/desktop treatments, reduced-motion/WebGL fallbacks, TypeScript checks, 142/142 unit tests, production build, and Playwright multi-viewport verification all passed and are deployed to production.
