# PEAK DIRECTIVE 020 — DATABASE ACCEPTANCE REPORT

**Project:** Peak Bikes — Brand Authority & SEO Expansion  
**Target Supabase Project:** `eppddahwzrfeavsyxobz` (`Peak Bikes · production`)  
**Migration Reviewed:** `supabase/migrations/202612220002_brand_architecture_expansion.sql`  
**Execution Status:** **Already Applied (016A Schema State) — Not Re-Run**

---

## 1. Preflight & Migration Ledger Evidence

Inspected via `supabase migration list --remote` and `supabase db query --remote --read-only`:

- **Ledger State:** `supabase_migrations.schema_migrations` records timestamps `20261221132127` through `20261221154828` (applied outside `supabase db push`). `202612220002` is not in `schema_migrations`, **however live schema inspection confirms the 016A version of `202612220002_brand_architecture_expansion.sql` has already been applied to `eppddahwzrfeavsyxobz`**.
- **Action Taken:** Per Directive 020 preflight rules, the migration was **not** executed again. No DDL or DML was run against production.
- **Backup Note:** `supabase db dump --linked --data-only` could not run locally because Docker/Podman is not installed on the host; no production mutations were performed.

---

## 2. Schema Inspection Results (`information_schema.columns`)

Verified on `eppddahwzrfeavsyxobz`:

- **`public.brands`:** All 10 original columns preserved (`id`, `slug`, `name`, `description`, `logo_url`, `website_url`, `sort_order`, `is_active`, `created_at`, `updated_at`), plus all 12 expansion columns:
  - `brand_kind` (`text`, default `'manufacturer'`)
  - `tagline` (`text`, nullable)
  - `hero_image_url` (`text`, nullable)
  - `hero_alt` (`text`, nullable)
  - `brand_palette` (`jsonb`, default `'{}'::jsonb`)
  - `visual_theme` (`text`, default `'light'`)
  - `priority_tier` (`text`, default `'P3'`)
  - `disciplines` (`text[]`, default `'{}'::text[]`)
  - `editorial_content` (`jsonb`, default `'{}'::jsonb`)
  - `faqs` (`jsonb`, default `'[]'::jsonb`)
  - `publication_status` (`text`, default `'draft'`)
  - `is_indexed` (`boolean`, default `false`)
- **`public.collections`:** `brand_id` (`uuid`, nullable, FK → `brands(id) ON DELETE SET NULL`).
- **`public.brand_featured_products`:** `brand_id (uuid)`, `product_id (uuid)`, `sort_order (int)`, `merchandising_note (text)`, `created_at (timestamptz)`.
- **`public.brand_relations`:** `brand_id (uuid)`, `related_brand_id (uuid)`, `relation_type (text)`, `sort_order (int)`, `created_at (timestamptz)`.
- **`public.seo_metadata`:** Unchanged (`id`, `entity_type`, `entity_id`, `meta_title`, `meta_description`, `canonical_url`, `og_image_url`, `robots_index`, `robots_follow`, `schema_json`, `updated_by`, `updated_at`).

---

## 3. Constraint & Index Verification (`pg_constraint` & `pg_indexes`)

### Verified Present in Production
- **Primary Keys & Unique:** `brands_pkey`, `brands_slug_key (UNIQUE (slug))`, `collections_pkey`, `collections_slug_key`, `brand_featured_products_pkey (brand_id, product_id)`, `brand_relations_pkey (brand_id, related_brand_id, relation_type)`.
- **Foreign Keys:** `collections_brand_id_fkey (ON DELETE SET NULL)`, `brand_featured_products_brand_id_fkey (ON DELETE CASCADE)`, `brand_featured_products_product_id_fkey (ON DELETE CASCADE)`, `brand_relations_brand_id_fkey (ON DELETE CASCADE)`, `brand_relations_related_brand_id_fkey (ON DELETE CASCADE)`.
- **CHECK Constraints:** `brands_brand_kind_check`, `brands_priority_tier_check`, `brands_publication_status_check`, `brands_visual_theme_check`, `brand_relations_relation_type_check`, `chk_brand_relations_no_self (brand_id <> related_brand_id)`.
- **Indexes:** `idx_brands_pub_index`, `idx_brands_priority_tier`, `idx_brand_featured_products_sort`, `idx_brand_relations_sort`, `idx_collections_brand_id`.

### Delta vs. 016B Hardened Local Migration (Pending Future Owner-Approved Hardening Migration)
The live database reflects the **016A** migration rather than the **016B** hardened file. The following 016B additions are **not yet in production** and should be applied in a small follow-up hardening migration when approved:
1. `chk_brands_index_requires_published` (`CHECK (not is_indexed or publication_status = 'published')`).
2. `idx_brand_featured_products_product_id` and `idx_brand_relations_related_brand_id` (reverse-lookup indexes).
3. Splitting `"Public read ..."` (`TO anon, authenticated`, checking both `related_brand_id` and `products.status = 'published'`) from `"Admin read ..."` (`TO authenticated`), avoiding `admin_has_permission()` calls in `anon` policy evaluation.

---

## 4. RLS & Access Test Results

### Live Policy Inspection (`pg_policies`)
- `public.brands`: `"Public read brands"` (`SELECT`, `roles: {public}`, `qual: true`) — **untouched**.
  - **Security Documentation:** This policy does **not** protect `draft` brand records from direct Supabase REST queries by `anon`. No confidential draft editorial data should be placed in `brands` while this policy remains `true`; application queries must filter `publication_status = 'published'`, and a future owner-approved migration should tighten this policy.
- `public.collections`: `"Public read collections"` (`SELECT`, `is_active = true OR admin_has_permission('products:read')`).
- `public.seo_metadata`: `"Public read seo_metadata"` (`SELECT`, `qual: true`).
- `public.brand_featured_products` & `public.brand_relations`: `"Public read ..."` (`SELECT`) and `"Admin manage ..."` (`ALL`, `admin_has_permission('categories:write') OR admin_has_permission('merchandising:manage')`).

### Live Access Verification (`test-cd020-rls.mjs`)
- `anon SELECT brand_featured_products`: `[]` (`error: null`).
- `anon SELECT brand_relations`: `[]` (`error: null`).
- `anon INSERT brand_featured_products`: **Blocked** (`42501: new row violates row-level security policy for table "brand_featured_products"`).
- `anon INSERT brand_relations`: **Blocked** (`42501: new row violates row-level security policy for table "brand_relations"`).
- `service_role SELECT brand_featured_products` / `brand_relations`: `count: 0`, `error: null`.

---

## 5. Production Record Counts & State Confirmation

| Metric | Production Count | Notes |
| :--- | :---: | :--- |
| `public.brands` | **18** | All 18 rows have `publication_status = 'draft'`, `is_indexed = false`, `priority_tier = 'P3'`, `brand_kind = 'manufacturer'`. |
| `public.products` | **31** | Unchanged. Fox 38 Factory Fork (`cbd36b1d-67d4-45c4-8ebf-28f684a9f6e5`) remains under `fox` (`8` SKUs). |
| `public.product_variants` | **49** | Unchanged. |
| `public.collections` | **0** | Unchanged. |
| `public.seo_metadata` | **0** | Unchanged. |
| `public.orders` | **0** | Unchanged. |

**Confirmed:** No brand or product data was reassigned, no FOX Factory record was inserted, no brand was published or made indexable, no SEO metadata was seeded, and no storefront deployment occurred.
