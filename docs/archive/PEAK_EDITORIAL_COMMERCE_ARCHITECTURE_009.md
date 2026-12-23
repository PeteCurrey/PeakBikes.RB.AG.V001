# PEAK EDITORIAL COMMERCE ARCHITECTURE 009

## 1. Route & Information Architecture

| Route | Component / View | Purpose |
| :--- | :--- | :--- |
| `/bikes` | `BikesLandingView` | Main editorial Shop Bikes destination (7 sections) |
| `/bikes/mountain` | `CategoryLandingView` (`slug="mountain"`) | Mountain Bikes editorial hub + interactive suspension switcher |
| `/bikes/road` | `CategoryLandingView` (`slug="road"`) | Road Bikes editorial hub + tarmac discipline matrix |
| `/bikes/gravel` | `CategoryLandingView` (`slug="gravel"`) | Gravel Bikes editorial hub + mixed-surface setup matrix |
| `/bikes/electric` | `CategoryLandingView` (`slug="electric"`) | Electric Bikes editorial hub + e-MTB drive telemetry |
| `/bikes/kids` | `CategoryLandingView` (`slug="kids"`) | Kids' Bikes editorial hub + youth progression & fit matrix |
| `/bikes/all` | `PlpPage` (`bikesOnly={true}`) | Full filterable bicycle catalogue |
| `/bikes/full-suspension` | `PlpPage` | Subcategory PLP (Full Suspension) |
| `/bikes/hardtail` | `PlpPage` | Subcategory PLP (Hardtail) |
| `/bikes/downhill` | `PlpPage` | Subcategory PLP (Downhill & Gravity) |
| `/bikes/dirt-jump` | `PlpPage` | Subcategory PLP (Dirt Jump & Pumptrack) |

## 2. Reusable Editorial Architecture

### Configuration Registry (`src/data/bikes-editorial.ts`)
- Centralises `BIKE_CATEGORIES` (`Record<BikeCategorySlug, BikeCategoryConfig>`), `BIKE_CATEGORY_ORDER`, `RIDE_YOUR_WAY_STYLES`, and `MAIN_BIKES_EDITORIAL_ARTICLES`.
- Adding a future bike category requires adding a new key to `BikeCategorySlug` and `BIKE_CATEGORIES`, without duplicating Next.js page files or editorial view templates.
- `isBikeCategorySlug(value)` type-guards dynamic `[subcat]` params so category slugs route to `CategoryLandingView` while subcategory slugs (`full-suspension`, `hardtail`, `downhill`, `dirt-jump`) route to `PlpPage`.

### Shared Editorial Components (`src/components/editorial/`)
- `EditorialBreadcrumbs.tsx`: Accessible `nav[aria-label="Breadcrumb"]` matching Nocturne hairline styling.
- `EditorialProductShowcase.tsx`: Lead flagship 12-column asymmetric feature card + 2-column secondary spread, wired directly to `useCart()` (`addToCart`, `openQuickView`) and live `StorefrontProduct` fields (`price`, `rrp`, `travel`, `wheelSize`, `frameMaterial`, `inStock`).
- `BikesLandingView.tsx`: Implements the 7-section `/bikes` editorial landing page.
- `CategoryLandingView.tsx`: Implements the 9-section category landing page with `CategoryDisciplineModule` rendering category-specific interactive/architectural modules per `slug`.

## 3. Data Integrity & Catalogue Honesty

- All featured products and brand cards read from `useStorefrontCatalogue()` (`StorefrontCatalogueContext`), hydrated by `getPublishedStorefrontProducts()` and `getPublishedStorefrontBrands()` in `src/app/(storefront)/layout.tsx`.
- **No fabricated inventory:** Road (`road`) and Gravel (`gravel`) currently have 0 published bicycle SKUs in the Peak Bikes catalogue (`src/data/products.js` and Supabase `products`). `CategoryLandingView` renders a transparent `emptyCatalogueNotice` ("Workshop Allocation Update") instead of inventing placeholder products, prices, or stock levels, while dynamically matching real products if Road or Gravel SKUs are published in Admin/Supabase in the future.
- **No invented editorial credentials:** All editorial links point exclusively to existing published routes (`/info/advice`, `/info/help`, `/info/finance`, `/info/cycle-to-work`, `/legal/ebike-battery-safety`).
