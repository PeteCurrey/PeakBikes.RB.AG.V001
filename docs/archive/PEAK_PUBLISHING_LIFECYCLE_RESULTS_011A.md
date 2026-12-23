# PEAK PUBLISHING LIFECYCLE RESULTS 011A

## 1. Lifecycle & Concurrency Controls
- **Workflow States:** `draft` → `in_review` → `scheduled` → `published` → `archived`.
- **Optimistic Concurrency (`VERSION_CONFLICT`):**
  - `POST /api/admin/merchandising/pages` accepts `expectedRowVersion` (tracked by `MerchandisingStudioClient` from `currentPage.row_version`).
  - If another administrator has incremented `row_version` in the database, the API rejects the stale save with **HTTP `409 Conflict`** (`code: 'VERSION_CONFLICT'`) rather than silently overwriting newer changes.
- **Cache Invalidation:** Publishing or updating a published page triggers `revalidatePath()` for `/`, `/bikes`, `/bikes/[subcat]`, `/info/[slug]`, and `/sitemap.xml`.
- **Draft Isolation:** `getPublishedMerchandisingPage(slug)` queries `.eq('status', 'published')`; `/admin/merchandising/preview/[slug]` enforces `cms:read`, `dynamic = 'force-dynamic'`, and `revalidate = 0`.
