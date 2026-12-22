# PEAK CREATIVE DIRECTIVE 009
## Peak Bikes — Editorial Commerce & Category Landing Pages

**Status:** Implemented  
**Target Surface:** Public Storefront (`/bikes`, `/bikes/[subcat]`, `/bikes/all`, Navigation & SEO)

---

### 1. Executive Summary

Creative Directive 009 transforms `/bikes` from a conventional filter-sidebar + product-grid listing page into a specialist, editorial-led cycling retail destination aligned with the Peak Bikes **Avorria Nocturne** design system (`#060A14` abyss, `#0A1020` canvas, `#111A2E` panel, `#2DD4BF` turquoise accent, `Work Sans` 200/300 typography).

### 2. Key Deliverables

1. **Main Shop Bikes Editorial Hub (`/bikes`)**
   - Full-width cinematic hero (`FIND YOUR NEXT RIDE.`) with `EXPLORE BIKES` primary CTA and direct `/bikes/all` catalogue access.
   - Asymmetric large-format category compositions for all five primary bike categories: **Mountain Bikes**, **Road Bikes**, **Gravel Bikes**, **Electric Bikes**, and **Kids' Bikes**.
   - Editorial Featured Bikes showcase sourced dynamically from the live Peak Bikes catalogue (`StorefrontCatalogueContext` / Supabase `products`).
   - *Ride Your Way* discipline discovery mapped strictly to riding styles supported by live catalogue inventory.
   - Featured Brands directory backed by live catalogue brands.
   - Real published guides and workshop resources (Sizing & Geometry, 42-Point Cytech PDI, 0% APR Finance & Cycle to Work, E-MTB Battery Safety).
   - Concluding shopping destination CTA routing into the full filterable catalogue (`/bikes/all`).

2. **Purpose-Designed Individual Category Landing Pages (`/bikes/[subcat]`)**
   - `/bikes/mountain` — *BUILT FOR THE TRAILS.* + interactive **Shop by Suspension Type** module (Full Suspension 160mm, Hardtail 140mm, Downhill 200mm).
   - `/bikes/road` — *ENGINEERED FOR SPEED.* + **Tarmac Setup Matrix** (Endurance, Aero Race, Alpine Climbing).
   - `/bikes/gravel` — *BEYOND THE TARMAC.* + **Mixed-Surface Setup Matrix** (Fast All-Road, UK Bridleway, Trail Hardtail crossover).
   - `/bikes/electric` — *AMPLIFY EVERY CLIMB.* + **e-MTB Drive Architecture** telemetry (85Nm Shimano EP801, 720Wh, 170mm RockShox ZEB, Mullet).
   - `/bikes/kids` — *BUILT FOR FUTURE RIDERS.* + **Youth Sizing & Progression** stage matrix (24" Trail, 26" Dirt Jump, Protection).

3. **Preserved & Refined Product Discovery (`/bikes/all` & Subcategory PLPs)**
   - Full `PlpPage` filtering (category, wheel size, suspension travel, frame material, brand, availability, max price, sorting) moved to `/bikes/all` and subcategory routes (`/bikes/full-suspension`, `/bikes/hardtail`, `/bikes/downhill`, `/bikes/dirt-jump`).
   - All existing basket, quick-view, wishlist, checkout, and account flows remain intact.

4. **Header, Mega-Menu, Footer & SEO**
   - Header `Shop Bikes` CTA and `ExploreNavigation` mega-menu updated to surface `Shop Bikes` (`/bikes`), all 5 category editorial hubs, MTB disciplines, and `All Bikes Catalogue` (`/bikes/all`).
   - Unique `<title>`, `<meta name="description">`, canonical URLs, OpenGraph metadata, and `BreadcrumbList` JSON-LD structured data on every landing page.
