# PEAK DIRECTIVE 020A — MOCK DATA & HARDCODED ASSET REGISTER

**Project:** Peak Bikes  
**Directive:** 020A  
**Date:** 2026-12-22  

---

## 1. Static Data Files (`src/data/`)

| File | Lines | Contents | Current Consumers | Disposition |
| :--- | :---: | :--- | :--- | :--- |
| `src/data/products.js` | 1,145 | 31 demo products with Unsplash URLs | `scripts/seed-supabase.mjs` only | **Retire** after genuine catalogue import |
| `src/data/brands.js` | 98 | 17 static brand stubs (`logo: null`) | `scripts/seed-supabase.mjs` only | **Retire**; manage via `brands` table |
| `src/data/promos.js` | 169 | Hardcoded promotional banners & USPs | Legacy / unused in Next.js routes | **Retire**; migrate to `cms_pages` |
| `src/data/navigation.js` | 127 | Hardcoded header/mobile nav & `/images/` | `src/components/nav/MobileDrawer.jsx` | **Replace** with `navigation_menus` |
| `src/data/mega-menu.ts` | 317 | Hardcoded mega menu categories & images | `src/components/nav/ExploreNavigation.tsx` | **Replace** with `navigation_menus` |
| `src/data/bikes-editorial.ts` | 934 | Hardcoded category landing copy, guides, `/images/` | `bikes/[subcat]/page.tsx`, `BikesLandingView.tsx`, `CategoryLandingView.tsx`, `src/lib/admin/merchandising.ts` | **Migrate** to `cms_pages` & `seo_metadata` |

---

## 2. Live Database Record Classification (`products` — 31 Records)

Every record in live `products` (31 rows) was seeded from `src/data/products.js`. All 31 have valid `PB-*` variant SKUs, positive `price_gbp`, `inventory_levels` rows, and `brand_id`/`category_id` foreign keys, **but all 31 are classified as `DEMO / MOCK`** because they were bulk-seeded from static demo data and use 5 recycled `images.unsplash.com` URLs.

| # | Slug | Name | Brand | Category | Variants | Image Source | Classification |
| :---: | :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| 1 | `summit-drive-e-mtb` | Peak Summit Drive e-MTB | Peak Bikes | Electric MTB | 4 | Unsplash `1571068316344` | Demo / Stock Image |
| 2 | `gravity-dh-9-factory` | Peak Gravity DH-9 Factory | Peak Bikes | Full Suspension | 4 | Unsplash `1541625602330` | Demo / Stock Image |
| 3 | `fox-38-factory-grip2` | Fox 38 Factory GRIP2 29" Fork | Fox Racing | Components | 1 | Unsplash `1571068316344` | Demo / Stock Image |
| 4 | `endura-baabaa-merino-base-layer` | Endura BaaBaa Merino Winter Trail Base Layer | Endura | Clothing | 1 | Unsplash `1594736797933` | Demo / Stock Image |
| 5 | `shimano-xt-m8120-4-piston-brakes` | Shimano Deore XT M8120 4-Piston Disc Brakeset | Shimano | Components | 1 | Unsplash `1571068316344` | Demo / Stock Image |
| 6 | `fox-proframe-rs-helmet` | Fox Proframe RS MIPS Full-Face Helmet | Fox Racing | Helmets | 1 | Unsplash `1558618666` | Demo / Stock Image |
| 7 | `endura-mt500-waterproof-jacket-ii` | Endura MT500 Waterproof Jacket II | Endura | Clothing | 1 | Unsplash `1594736797933` | Demo / Stock Image |
| 8 | `fox-launch-pro-d3o-knee-pads` | Fox Launch Pro D3O Knee Guards | Fox Racing | Clothing | 1 | Unsplash `1541625602330` | Demo / Stock Image |
| 9 | `five-ten-freerider-pro-shoes` | Five Ten Freerider Pro Flat Pedal Shoes | Five Ten | Clothing | 1 | Unsplash `1594736797933` | Demo / Stock Image |
| 10 | `peatys-holeshot-tubeless-kit` | Peaty's Holeshot Tubeless Sealant & Valve Kit | Peaty's | Accessories | 1 | Unsplash `1485965120184` | Demo / Stock Image |
| 11 | `dt-swiss-ex-1700-spline-wheelset` | DT Swiss EX 1700 Spline 30 29" Wheelset | DT Swiss | Components | 1 | Unsplash `1485965120184` | Demo / Stock Image |
| 12 | `maxxis-assegai-29-maxx-grip` | Maxxis Assegai 29 x 2.50" WT 3C MaxxGrip | Maxxis | Components | 1 | Unsplash `1485965120184` | Demo / Stock Image |
| 13 | `renthal-fatbar-carbon-35-handlebar` | Renthal Fatbar Carbon 35 Handlebar | Renthal | Components | 1 | Unsplash `1571068316344` | Demo / Stock Image |
| 14 | `hope-f20-flat-pedals` | Hope Tech F20 CNC Flat Pedals | Hope Tech | Components | 1 | Unsplash `1541625602330` | Demo / Stock Image |
| 15 | `fox-speedframe-pro-mips-helmet` | Fox Speedframe Pro MIPS Trail Helmet | Fox Racing | Helmets | 1 | Unsplash `1558618666` | Demo / Stock Image |
| 16 | `rrp-proguard-bolt-on-mudguard` | RRP ProGuard Bolt-On Front Mudguard | RRP | Accessories | 1 | Unsplash `1485965120184` | Demo / Stock Image |
| 17 | `armega-mtb-goggles` | 100% Armega Forecast Tear-Off Goggles | 100% | Accessories | 1 | Unsplash `1558618666` | Demo / Stock Image |
| 18 | `peak-slopestyle-dj-26` | Peak Slopestyle DJ-26 Dirt Jump | Peak Bikes | Hardtail | 1 | Unsplash `1485965120184` | Demo / Stock Image |
| 19 | `peak-junior-trail-24` | Peak Junior Trail 24" Hardtail | Peak Bikes | Hardtail | 1 | Unsplash `1485965120184` | Demo / Stock Image |
| 20 | `fox-defend-mtb-trail-pants` | Fox Defend Kevlar Trail Pants | Fox Racing | Clothing | 1 | Unsplash `1594736797933` | Demo / Stock Image |
| 21 | `fox-ranger-drirelease-jersey` | Fox Ranger Drirelease Long-Sleeve Jersey | Fox Racing | Clothing | 1 | Unsplash `1594736797933` | Demo / Stock Image |
| 22 | `fox-defend-d3o-gloves` | Fox Defend D3O Full-Finger Trail Gloves | Fox Racing | Clothing | 1 | Unsplash `1541625602330` | Demo / Stock Image |
| 23 | `exposure-diablo-mk13-headlight` | Exposure Lights Diablo MK13 2000 Lumen Light | Exposure Lights | Accessories | 1 | Unsplash `1541625602330` | Demo / Stock Image |
| 24 | `enduro-carbon-pro-29` | Peak Enduro Carbon Pro 29 | Peak Bikes | Full Suspension | 4 | Unsplash `1571068316344` | Demo / Stock Image |
| 25 | `trail-scout-hardtail-29` | Peak Trail Scout Hardtail 29 | Peak Bikes | Hardtail | 4 | Unsplash `1485965120184` | Demo / Stock Image |
| 26 | `sram-xx-eagle-axs-transmission` | SRAM XX Eagle AXS Transmission Groupset | SRAM | Components | 1 | Unsplash `1541625602330` | Demo / Stock Image |
| 27 | `evoc-hip-pack-pro-3l` | EVOC Hip Pack Pro 3L with 1.5L Hydration Bladder | EVOC | Accessories | 1 | Unsplash `1485965120184` | Demo / Stock Image |
| 28 | `rockshox-super-deluxe-ultimate-coil` | RockShox Super Deluxe Ultimate Coil RC2T Shock | RockShox | Components | 1 | Unsplash `1541625602330` | Demo / Stock Image |
| 29 | `peatys-loamfoam-cleaning-pack` | Peaty's LoamFoam Bike Cleaner & Degreaser Starter Kit | Peaty's | Accessories | 1 | Unsplash `1485965120184` | Demo / Stock Image |
| 30 | `fox-titan-sport-body-armour` | Fox Titan Sport Full Upper Body Armour Jacket | Fox Racing | Clothing | 1 | Unsplash `1541625602330` | Demo / Stock Image |
| 31 | `crankbrothers-m19-multi-tool` | Crankbrothers M19 Trail Multi-Tool + Case | Crankbrothers | Accessories | 1 | Unsplash `1485965120184` | Demo / Stock Image |

**Summary:** `0` genuine commercial products verified; `31` demonstration/mock product records identified. *(Per Directive 020A rules, do not delete these records until genuine commercial records replace them or are curated in-place.)*

---

## 3. Hardcoded Commercial Image & Content References (`145` Total in `src/`)

| File | Occurrences | Type of Hardcoding |
| :--- | :---: | :--- |
| `src/data/products.js` | 31 | `images.unsplash.com` product images |
| `src/data/bikes-editorial.ts` | 33 | `/images/` category heroes, editorial cards |
| `src/lib/services/mobile-media.ts` | 21 | `/images/mobile-workshop/` static paths |
| `src/data/promos.js` | 13 | `/images/` promo banners |
| `src/data/mega-menu.ts` | 7 | `/images/` mega menu category images |
| `src/data/navigation.js` | 7 | `/images/` nav category images |
| `src/views/HomePage.jsx` | 7 | Hardcoded `SHOPPING_CATEGORIES` + `EditorialBannerSection` images + `/peak-bikes-hero.png` |
| `src/app/(storefront)/services/page.tsx` | 6 | `/images/mobile-workshop/` & `/images/editorial/` |
| `src/views/PdpPage.jsx` | 3 | Hardcoded 3 Unsplash gallery URLs overriding `product.gallery` |
| `src/components/auth/LoginGatewayClient.tsx` | 3 | `/images/login/` backgrounds |
| `src/app/(storefront)/brands/[slug]/[...sections]/page.tsx` | 3 | `/images/brands/alkota/project-01/` OG image fallbacks |
| `src/components/brands/Project01CinematicExperience.tsx` | 2 | `/images/brands/alkota/project-01/` |
| `src/components/brands/Project01EngineeringView.tsx` | 2 | `/images/brands/alkota/project-01/` |
| `src/components/hero/CinematicHero.jsx` | 1 | `/images/editorial/hero-trail-line.jpg` + hardcoded headline/CTAs |
| `src/components/sections/NewsletterBanner.jsx` | 1 | `https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=1600&q=80` |
| `src/components/brands/BrandHubView.tsx` | 1 | `/images/brands/alkota/` |
| `src/lib/brands/ecosystem.ts` | 1 (+base) | `ALKOTA_ASSET_BASE = '/images/brands/alkota/project-01'` |
| `src/app/(storefront)/services/{plans,repairs,workshop-booking}/page.tsx` | 3 | `/images/` hero backgrounds |
