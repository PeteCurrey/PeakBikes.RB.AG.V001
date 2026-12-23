# Peak Bikes — Staging Bootstrap 002C

**Document ID:** `PEAK_STAGING_BOOTSTRAP_002C`  
**Target Staging Project Ref:** `eppddahwzrfeavsyxobz` (`eu-west-1`, Postgres `17.12.0.010`)  
**Deployment Status:** **DEPLOYED & EXTERNALLY VERIFIED**

---

## 1. Deployment Execution Summary
- **Access Method:** Authorised `supabase_mcp` (`get_project`, `list_tables`, `list_migrations`, `apply_migration`, `execute_sql`).
- **Pre-Deployment State:** `0` public tables, `0` applied migrations, `3` public buckets (`product-media`, `documents`, `brand-assets`).
- **Deployed Sequence:** Applied `0000_base_schema` (`schema.sql`) + `202612210001` through `202612210016` sequentially to staging `eppddahwzrfeavsyxobz` (17 recorded migrations in `supabase_migrations.schema_migrations`).
- **Repository Reconciliation:** Fixed a live-discovered RLS grant issue in `202612210016` & `apply_all.sql` where `anon` needed `EXECUTE` on `admin_has_permission`, `is_verified_admin`, and `admin_requires_mfa` because public storefront RLS policies (`products`, `product_variants`, `collections`, `cms_pages`, `url_redirects`, `product_reviews`) evaluate `admin_has_permission(...)`. Applied the `GRANT EXECUTE` directly to staging as well.
- **No Production Changes:** Production was never touched.
