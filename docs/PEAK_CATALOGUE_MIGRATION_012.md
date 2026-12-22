# PEAK CATALOGUE MIGRATION — CD-012

## 1. Staging Seed Execution (`scripts/seed-supabase.mjs`)
- **Target:** Staging Supabase `eppddahwzrfeavsyxobz` (`https://eppddahwzrfeavsyxobz.supabase.co`).
- **Execution Result (Run Twice for Idempotency):**
  - Run 1: `Seeded 13 brands, 7 categories, and 31 products with variants & inventory.`
  - Run 2: `Seeded 13 brands, 7 categories, and 31 products with variants & inventory.` (0 duplicates created).
- **Verified Live Counts:**
  - `products`: **31** (`status = 'published'`)
  - `brands`: **13**
  - `categories`: **7**
  - `product_variants`: **49**
  - `product_media`: **31**
  - `inventory_levels`: **49**
- **Enhancement Applied:** Updated `scripts/seed-supabase.mjs` to preserve top-level `wheelSize`, `travel`, and `frameMaterial` inside `specs` (`Wheel Size`, `Suspension Travel`, `Frame Material`) so Supabase-backed products retain full compatibility attributes.
