# PEAK DIRECTIVE 020B-R4 — CATALOG UNIQUE-INDEX VALIDATION

**Project:** Peak Bikes  
**Migration:** [`supabase/migrations/202612220020b_media_merchandising_relationships.sql`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/supabase/migrations/202612220020b_media_merchandising_relationships.sql)  

---

## 1. Catalog Precondition Implementation

Replaced `pg_indexes.indexdef` text matching with PostgreSQL catalog queries against `pg_index`, `pg_class`, `pg_namespace`, and `pg_attribute` (using 0-based `int2vector` indexing `i.indkey[0]` / `i.indkey[1]` verified on PostgreSQL 17.12):

1. **`public.navigation_menus`:** Requires `i.indisunique = true`, `i.indisvalid = true`, `i.indisready = true`, `i.indpred is null`, `i.indnkeyatts = 1`, `i.indnatts = 1`, and `a.attname = 'location'`.
2. **`public.storefront_collection_products`:** Requires `i.indisunique = true`, `i.indisvalid = true`, `i.indisready = true`, `i.indpred is null`, `i.indnkeyatts = 2`, `i.indnatts = 2`, `a1.attname = 'collection_id'`, and `a2.attname = 'product_slug'` in that exact order.

---

## 2. Negative Validation Results (PostgreSQL 17.12)

| Negative Test Case | Expected Outcome | Observed PostgreSQL 17.12 Result |
| :--- | :--- | :--- |
| Partial unique index `ON navigation_menus (location) WHERE location = 'header'` | Abort with precondition exception | **PASS** (`Precondition failed: navigation_menus lacks a valid, non-partial unique index on exactly (location).`) |
| Reversed composite index `ON storefront_collection_products (product_slug, collection_id)` | Abort with precondition exception | **PASS** (`Precondition failed: storefront_collection_products lacks a valid, non-partial composite unique index on (collection_id, product_slug).`) |
