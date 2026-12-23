# PEAK CATEGORY LANDING PAGE AUDIT 009

## 1. Catalogue Coverage Audit

Source inspected: `src/data/products.js` and `src/lib/storefront/catalogue.ts` (31 total storefront products; 6 complete bicycle SKUs).

| Category Landing Page | Route | Real Catalogue Bikes Matched | Status |
| :--- | :--- | :--- | :--- |
| **Mountain Bikes** | `/bikes/mountain` | `enduro-carbon-pro-29` (£3,999), `gravity-dh-9-factory` (£5,299), `trail-scout-hardtail-29` (£1,399), `summit-drive-e-mtb` (£6,499) | Live stock featured |
| **Electric Bikes** | `/bikes/electric` | `summit-drive-e-mtb` (£6,499) | Live stock featured |
| **Kids' Bikes** | `/bikes/kids` | `peak-junior-trail-24` (£699), `peak-slopestyle-dj-26` (£1,199) | Live stock featured |
| **Road Bikes** | `/bikes/road` | 0 SKUs in current catalogue | Honest workshop allocation notice + live dynamic matcher |
| **Gravel Bikes** | `/bikes/gravel` | 0 SKUs in current catalogue | Honest workshop allocation notice + Trail Hardtail & Tubeless links |

## 2. SEO & Structured Data Audit

| Route | Unique `<title>` | Unique Meta Description | Canonical | BreadcrumbList JSON-LD |
| :--- | :---: | :---: | :---: | :---: |
| `/bikes` | Yes | Yes | `/bikes` | Yes |
| `/bikes/mountain` | Yes | Yes | `/bikes/mountain` | Yes |
| `/bikes/road` | Yes | Yes | `/bikes/road` | Yes |
| `/bikes/gravel` | Yes | Yes | `/bikes/gravel` | Yes |
| `/bikes/electric` | Yes | Yes | `/bikes/electric` | Yes |
| `/bikes/kids` | Yes | Yes | `/bikes/kids` | Yes |
| `/bikes/all` | Yes | Yes | `/bikes/all` | UI Breadcrumb |
| `/bikes/full-suspension` | Yes | Yes | `/bikes/full-suspension` | UI Breadcrumb |
| `/bikes/hardtail` | Yes | Yes | `/bikes/hardtail` | UI Breadcrumb |
| `/bikes/downhill` | Yes | Yes | `/bikes/downhill` | UI Breadcrumb |
| `/bikes/dirt-jump` | Yes | Yes | `/bikes/dirt-jump` | UI Breadcrumb |

## 3. Known Gaps & Dependencies

1. **Road & Gravel Inventory:** Adding published Road or Gravel bicycle SKUs in Supabase Admin (`product_type = 'bicycle'`, `subtype = 'road'` or `'gravel'`) will automatically populate the Featured Bikes section on `/bikes/road` and `/bikes/gravel` without code changes.
2. **Static Subcategory Pages:** `/bikes/electric` and `/bikes/kids` were previously direct PLP views; they are now editorial category landing pages that link directly to `/bikes/all?category=Electric+MTB` and `/bikes/all?subcat=kids` for filtered catalogue browsing.
