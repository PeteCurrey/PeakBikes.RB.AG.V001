# PEAK LIVE PUBLISHING VERIFICATION 011B

## 1. Status
- **Application / API Layer:** Verified via `npx next build`, `npx tsc --noEmit`, `merchandising-011.test.ts`, and `merchandising-studio-011.spec.ts` (including `expectedRowVersion` optimistic concurrency schema, `409 VERSION_CONFLICT` handler, `status = 'published'` storefront isolation, and `revalidatePath()` invalidation).
- **Live Staging Database Lifecycle (`cms_pages` `row_version` / `storefront_collections`):** **Blocked** until `202612210024_merchandising_studio.sql` is applied to `eppddahwzrfeavsyxobz` by an authorised Supabase project owner.
- **Storefront Public Rendering:** Verified live on `next start` connected to `eppddahwzrfeavsyxobz` across `/bikes`, `/bikes/mountain`, `/bikes/road`, `/bikes/gravel`, `/bikes/electric`, `/bikes/kids`, and `/bikes/all`.
