# PEAK SECURITY & RLS AUDIT 011

1. **Row-Level Security (`202612210024_merchandising_studio.sql`):**
   - `storefront_media_assets`: Public `SELECT`; writes gated by `public.admin_has_permission('media:manage')`.
   - `storefront_collections`: Public `SELECT` restricted to `status = 'published'` (or `cms:read` admin); writes gated by `public.admin_has_permission('merchandising:manage')`.
   - `storefront_collection_products`: Public `SELECT` restricted to products belonging to `published` collections; writes gated by `merchandising:manage`.
   - `storefront_merchandising_config`: Public `SELECT`; writes gated by `merchandising:manage`.
2. **API Authorisation:** Every route under `/api/admin/merchandising/*` calls `requireAdminSession(...)` and checks `cms:publish` for `published`/`scheduled` transitions.
3. **Price & Stock Integrity:** `collectionInputSchema`, `merchandisingConfigSchema`, and `merchandisingPageInputSchema` store only product slugs/IDs and editorial layout metadata — pricing, stock, VAT, entitlements, and Stripe checkout remain 100% governed by `products` and the pricing/checkout engines.
4. **Unauthenticated Verification:** Playwright suite `merchandising-studio-011.spec.ts` verified HTTP `401` on all 9 Merchandising Studio & cron endpoints and `/admin/login` redirect on all 10 admin routes.
