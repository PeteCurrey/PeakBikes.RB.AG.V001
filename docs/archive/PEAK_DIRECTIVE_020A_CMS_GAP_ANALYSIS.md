# PEAK DIRECTIVE 020A — CMS GAP ANALYSIS

**Project:** Peak Bikes  
**Directive:** 020A  
**Date:** 2026-12-22  

---

## 1. Current Admin CMS Capabilities vs. Gaps

| Admin Area | Route | Current State | Persistence | Critical Gaps |
| :--- | :--- | :--- | :--- | :--- |
| **Products** | `/admin/products`, `/admin/products/[id]` | Functional `ProductsManager` + `ProductEditor` | Persists to `products`, `product_variants`, `product_media`, `product_categories`, `product_documents`, `product_relations` | No inline Media Library picker; `/api/admin/media/upload` bypasses `storefront_media_assets`; `ProductEditor` does not edit `seo_metadata` for products; variant deletion/re-insertion in `PATCH` regenerates variant UUIDs on every save (breaks active cart/order references!). |
| **Brands** | `/admin/brands` | Functional `AdminBrandsManager` | Persists to `brands` & `seo_metadata` | All 18 live brands are `draft` with `logo_url = NULL`; `logo_url` & `hero_image_url` are raw text inputs (no Media Picker); flagship `alkota` is hardcoded in `ecosystem.ts` and missing from DB. |
| **Categories** | `/admin/categories` | Basic list/create via `/api/admin/categories` | Persists to `categories` | No image picker (`image_url` is NULL on all 7 rows), no SEO metadata editor, no merchandising/featured toggle. |
| **Homepage Management** | `/admin/website/homepage` | **59-line read-only stub** | Queries `cms_pages` (`homepage_section`) -> 0 rows | Zero UI to edit hero, featured categories, featured products, deals, brands, banners, or newsletter block. |
| **Navigation Management** | `/admin/website/navigation` | **55-line read-only stub** | Queries `navigation_menus` -> 0 rows | Zero UI to edit header/mega-menu/footer links; storefront ignores `navigation_menus`. |
| **Merchandising Studio** | `/admin/merchandising/*` | Rich 9-tab UI (`MerchandisingStudioClient`) | Persists to `cms_pages`, `storefront_media_assets`, `storefront_collections`, `storefront_merchandising_config`, `seo_metadata` | **0 rows** in all 5 tables in live DB; `HomePage.jsx` does not read `storefront_merchandising_config` or `cms_pages` (`home`); `merchandising-loader.ts` falls back to hardcoded `defaultConfig` and `MANAGED_STOREFRONT_PAGES`. |
| **Inventory & Stock** | `/admin/inventory` | Functional `InventoryDashboard` | Persists to `inventory_levels` & `inventory_movements` | `inventory_levels.available_to_sell` is not synced back to `product_variants.stock_count` which `getPublishedStorefrontProducts()` reads. |

---

## 2. Critical Bug in Product Variant Persistence

In [`src/app/api/admin/products/[id]/route.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/app/api/admin/products/%5Bid%5D/route.ts#L171-L195):
```ts
await db.from('product_variants').delete().eq('product_id', id)
if (input.variants.length > 0) {
  const { error: varErr } = await db.from('product_variants').insert(...)
}
```
**Impact:** Every time an admin edits and saves a product, **all `product_variants` rows are deleted and re-inserted with new UUIDs**.
- Because `inventory_levels.variant_id` references `product_variants(id) ON DELETE CASCADE`, saving a product **wipes its `inventory_levels` history/levels** or breaks `order_items.variant_id` / active customer carts!
- **Fix Required:** Upsert variants by `id` (or `sku`), soft-deactivate (`is_active = false`) removed variants instead of deleting them, and preserve `inventory_levels` rows.

---

## 3. Target CMS Architecture

1. **Product CMS:**
   - Fix variant upsert by `id`/`sku` (never delete-and-reinsert).
   - Add **SEO tab** in `ProductEditor` backed by `seo_metadata` (`entity_type = 'product'`).
   - Replace raw image URL inputs with the **Centralised Media Picker** (`storefront_media_assets`) + drag/button gallery reordering and primary flag.
   - Sync `inventory_levels` automatically when creating new variants.
2. **Homepage & Merchandising CMS:**
   - Wire `/admin/website/homepage` directly to the `cms_pages` (`slug = 'home'`) + `storefront_merchandising_config` editor (or unify with Merchandising Studio's `home` page & `products` tab) with:
     - Hero banner (desktop/mobile image, focal point, eyebrow, headline, subheading, CTAs, visibility toggle).
     - Featured Categories selector & ordering (`categories` from DB).
     - Featured Products / New Arrivals / Current Deals selectors (`products` from DB).
     - Featured Brands selector & ordering (`brands` from DB).
     - Editorial banners & promotional lockups (visibility, scheduling `starts_at`/`ends_at`, draft/publish/revisions).
3. **Navigation & Category CMS:**
   - Build CRUD editor at `/admin/website/navigation` backed by `navigation_menus` (`header`, `mega_menu`, `footer`) and wire `Header.jsx`, `ExploreNavigation.tsx`, and `MobileDrawer.jsx` to read from it.
   - Enhance `/admin/categories` with Media Picker (`image_asset_id`), `display_order`, `is_featured`, and `seo_metadata`.
