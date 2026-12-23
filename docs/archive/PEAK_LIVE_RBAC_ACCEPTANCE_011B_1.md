# PEAK LIVE RBAC ACCEPTANCE 011B-1

**Verification Method:** Live synthetic Supabase Auth users & HTTP requests against `next start` connected to `eppddahwzrfeavsyxobz` (all test users deleted after run).

| Role / Context | Operation Attempted | Expected | Actual Result |
| :--- | :--- | :---: | :--- |
| Unauthenticated (`anon`) | `POST /api/admin/merchandising/pages` | `401` | **401** |
| Unauthenticated (`anon`) | Direct DB `SELECT` draft `storefront_collections` | `0` rows | **0 rows** |
| Authenticated Customer | Direct DB `INSERT` `storefront_collections` | Denied (RLS) | **Denied** (`new row violates row-level security policy`) |
| Authenticated Customer | `POST /api/admin/merchandising/pages` | `403` | **403** |
| `owner` (`aal1` without MFA) | Direct DB `INSERT` `storefront_collections` | Denied (MFA RLS) | **Denied** (`new row violates row-level security policy`) |
| `catalogue_manager` | Direct DB `INSERT` draft `storefront_collections` | Allowed | **Allowed** |
| `catalogue_manager` | `POST /api/admin/merchandising/pages` (`status: 'published'`) | `403` | **403** (lacks `cms:publish`) |
| `marketing_seo_manager` | `GET /api/admin/merchandising/config` | `200` | **200** |
| `marketing_seo_manager` | `POST /api/admin/merchandising/pages` (`draft` & `published`) | `201` | **201** |
