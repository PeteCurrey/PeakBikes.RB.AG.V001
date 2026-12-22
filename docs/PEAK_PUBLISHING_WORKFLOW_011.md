# PEAK PUBLISHING WORKFLOW 011

- **Lifecycle Statuses:** `draft` → `in_review` → `scheduled` → `published` → `archived`.
- **Draft & Preview Isolation:**
  - Public storefront helper `getPublishedMerchandisingPage(slug)` queries `.eq('status', 'published')` exclusively. Draft, `in_review`, `scheduled`, and `archived` records never leak to public routes.
  - Authorised admins (`cms:read`) inspect unpublished states at `/admin/merchandising/preview/[slug]`.
- **Atomic Server-Side Scheduling:**
  - `process_scheduled_cms_publications()` in `202612210024_merchandising_studio.sql` atomically transitions due `scheduled` pages and collections (`scheduled_publish_at <= now()`) to `published` and increments `published_version`.
  - Invoked server-side by `/api/internal/cron/orchestrator` and `/api/internal/cms/publish-scheduled` with Next.js `revalidatePath()` invalidating `/`, `/bikes`, `/bikes/[subcat]`, and `/sitemap.xml`.
- **Revision History & Non-Destructive Restore:**
  - Every save appends a row to `cms_page_revisions`.
  - `PATCH /api/admin/merchandising/pages` (`action: 'restore_revision'`) restores the snapshot as a new `draft` and appends a new revision entry rather than rewriting history.
