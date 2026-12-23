# PEAK DIRECTIVE 020B-R3 — COLLECTION TRIGGER TEST RESULTS

**Project:** Peak Bikes  
**Triggers Tested:**
- `trg_sync_storefront_collection_product_ref` (`public.sync_storefront_collection_product_ref()`)
- `trg_sync_collection_slug_on_product_rename` (`public.sync_collection_slug_on_product_rename()`)

---

## Actual PostgreSQL Test Results (`14 / 14 Passed`)

| Category | Test Case | Expected Behaviour | Actual PostgreSQL Result |
| :--- | :--- | :--- | :--- |
| **INSERT** | `product_id` only (`product_slug = ''`) | Resolves `product_slug` from `public.products` | **PASS** (`enduro-carbon-pro-29`) |
| **INSERT** | `product_slug` only (`product_id = NULL`) | Resolves `product_id` from `public.products` | **PASS** (`11111111-1111-4111-8111-111111111102`) |
| **INSERT** | Both matching | Inserts cleanly | **PASS** |
| **INSERT** | Both conflicting | Raises exception | **PASS** (`Conflicting product_id (...) and product_slug (...) on INSERT`) |
| **INSERT** | Invalid `product_id` | Raises exception | **PASS** (`Referenced product_id (...) does not exist in public.products.`) |
| **INSERT** | Unknown `product_slug` | Raises exception | **PASS** (`Referenced product_slug (unknown-bike) does not exist in public.products.`) |
| **UPDATE** | Change `product_id` only | Updates `product_slug` to match new `product_id` | **PASS** (`summit-drive-e-mtb`) |
| **UPDATE** | Change `product_slug` only | Updates `product_id` to match new `product_slug` | **PASS** (`11111111-1111-4111-8111-111111111101`) |
| **UPDATE** | Change both consistently | Updates both | **PASS** |
| **UPDATE** | Change both inconsistently | Raises exception | **PASS** (Rejected with conflicting error) |
| **UPDATE** | Leave both unchanged (`display_order = 9`) | Preserves relationship | **PASS** |
| **UPDATE** | Set `product_id = NULL` | Raises exception | **PASS** (`product_id cannot be set to NULL on UPDATE`) |
| **RENAME** | Rename `products.slug` | Propagates new slug to `storefront_collection_products` without recursion or duplicates | **PASS** (`summit-drive-e-mtb-v2`) |
| **RENAME** | Rename `products.slug` to existing slug | Fails unique constraint and rolls back cleanly | **PASS** (`products_slug_key` violation; original slug preserved) |
