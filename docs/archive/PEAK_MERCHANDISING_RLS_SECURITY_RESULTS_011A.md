# PEAK MERCHANDISING RLS & SECURITY RESULTS 011A

## 1. Server-Side RBAC Matrix
| Scenario | Expected | Verified Mechanism |
| :--- | :--- | :--- |
| Unauthenticated visitor | HTTP `401` on all `/api/admin/merchandising/*` & `/api/internal/*`; redirect to `/admin/login` on `/admin/merchandising/*` | Verified live in `merchandising-studio-011.spec.ts` (13 API endpoints + 10 admin routes) |
| Authenticated customer | Cannot access admin routes (`getAdminSessionContext` rejects non-`admin_users`); cannot read unpublished `cms_pages` or `storefront_collections` | Enforced by `requireAdminSession` + RLS (`status = 'published' or admin_has_permission('cms:read')`) |
| Staff without permission | Cannot bypass hidden UI via direct API call | `cms:write`, `cms:publish`, `media:manage`, `merchandising:manage`, `seo:write` checked server-side |
| Content editor (`cms:write`) | Can save `draft` / `in_review`, cannot `published` / `scheduled` | `POST /api/admin/merchandising/pages` returns `403` without `cms:publish` |
| Publisher (`cms:publish`) | Can publish, schedule, and restore revisions | Enforced on `POST` (`published`/`scheduled`) and `PATCH` (`restore_revision`) |
