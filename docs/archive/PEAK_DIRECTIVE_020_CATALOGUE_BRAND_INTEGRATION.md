# PEAK DIRECTIVE 020 — CATALOGUE & BRAND INTEGRATION

## 1. Project 01 Component-to-Catalogue Mapping (31 Live Products Audited)

| Project 01 Component | Match State | Peak Bikes Live Product (`slug`) | Live Price / Stock |
|---|---|---|---|
| ALKOTA Project 01 Chassis | **Not Stocked** | — | Pre-production development chassis |
| FOX 38 Factory | **Exact Match** | `fox-38-factory-grip2` | £1,249 · `in_stock: true` |
| FOX FLOAT X2 Factory | **Related Alternative** | `rockshox-super-deluxe-ultimate-coil` | £549 · `in_stock: true` (labelled not fitted to Project 01) |
| Hope Technology EVO V6Ti | **Related Alternative** | `shimano-xt-m8120-4-piston-brakes` | £369 · `in_stock: true` (labelled not fitted to Project 01) |
| Hope Technology TR4 | **Related Alternative** | `shimano-xt-m8120-4-piston-brakes` | £369 · `in_stock: true` (labelled not fitted to Project 01) |
| DT Swiss EXC 1200 Spline | **Related Alternative** | `dt-swiss-ex-1700-spline-wheelset` | £749 · `in_stock: true` (labelled not fitted to Project 01) |
| Maxxis Assegai 29×2.50" | **Exact Match** | `maxxis-assegai-29-maxx-grip` | £79 · `in_stock: true` |
| Maxxis Minion DHR II | **Not Stocked** | — | Not currently stocked |
| SRAM XX Eagle AXS Transmission | **Exact Match** | `sram-xx-eagle-axs-transmission` | £1,899 · `in_stock: true` |
| Renthal Fatbar Carbon 35 | **Exact Match** | `renthal-fatbar-carbon-35-handlebar` | £149 · `in_stock: true` |
| Ergon GE1 Evo | **Not Stocked** | — | Not currently stocked |

## 2. Brand-to-Retail Storefront Integration

- **Product Detail Pages (`src/views/PdpPage.jsx`):** Uses `getBrandDiscoveryLinksForProduct(product.slug, product.brand)` to render a contextual discovery link back to `/brands/alkota/project-01/components` (for exact/alternative matches) or `/brands/alkota` (for partner brands such as FOX, SRAM, Maxxis, DT Swiss, Hope, Renthal).
- **Brand Directory (`src/views/BrandsPage.jsx`):** Features published Brand Ecosystem hubs above the existing stockist brand grid.
- **Reusable Brand Onboarding:** New brands can be onboarded by adding a `BrandEcosystemEntry` in `src/lib/brands/ecosystem.ts` (with `status: 'draft'` until ready) and registering its managed slugs in `MANAGED_STOREFRONT_PAGES` (`src/lib/admin/merchandising.ts`) without creating bespoke route files.
