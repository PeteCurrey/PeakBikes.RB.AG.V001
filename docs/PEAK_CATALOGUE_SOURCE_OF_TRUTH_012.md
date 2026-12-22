# PEAK CATALOGUE SOURCE OF TRUTH — CD-012

## 1. Authoritative Retrieval (`src/lib/storefront/catalogue.ts`)
- `getPublishedStorefrontProducts()` queries `public.products` (`status = 'published'`) joined with `brands`, `categories`, `product_variants`, and `product_media`.
- Now that staging `products` holds **31** published records, `source` resolves to `'supabase'` (previously `'static_fallback'`).
- `staticProducts` (`src/data/products.js`) is used **only** when Supabase is unconfigured or returns an empty/error response, never overriding live Supabase records.
- `StorefrontLayout` sets `export const dynamic = 'force-dynamic'`, ensuring catalogue, stock, and price updates propagate immediately on page load and `/api/chat` / `/builder` calls.
