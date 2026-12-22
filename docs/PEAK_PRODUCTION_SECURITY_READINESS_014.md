# PEAK PRODUCTION SECURITY READINESS (014)

**Directive:** 014  
**Classification:** Read-Only Security Assessment

---

## 1. Security Controls Verified (`DOCUMENTATION VERIFIED` / `LOCALLY VERIFIED`)

| Control | Status | Evidence |
|---|---|---|
| Role-Based Access Control (RBAC) | `cms:publish`, `media:manage`, `merchandising:manage` enforced server-side across Merchandising Studio APIs | `DOCUMENTATION VERIFIED` (`PEAK_LIVE_RBAC_ACCEPTANCE_011B_1.md`) |
| Unauthenticated API Rejection | All `/api/admin/merchandising/*`, `/api/admin/*`, and `/api/account/*` endpoints return HTTP `401` when unauthenticated | `LOCALLY VERIFIED` (Playwright E2E tests 3, 4, 14) |
| Admin Route Protection | Unauthenticated `/admin/merchandising/*` and `/admin/*` redirect to `/admin/login` | `LOCALLY VERIFIED` (Playwright E2E tests 7, 17) |
| Row Level Security (RLS) | Enabled on `storefront_media_assets`, `storefront_collections`, `storefront_collection_products`, `storefront_merchandising_config`, `cms_pages`, `cms_page_revisions` | `DOCUMENTATION VERIFIED` (`PEAK_LIVE_SCHEMA_VERIFICATION_011B_1.md`) |
| `SECURITY DEFINER` Hardening | `process_scheduled_cms_publications()` uses explicit `search_path` and restricted execute grants | `DOCUMENTATION VERIFIED` (`PEAK_LIVE_SCHEMA_VERIFICATION_011B_1.md`) |
| Optimistic Concurrency | `cms_pages.row_version` atomic increment and `409 VERSION_CONFLICT` protection | `DOCUMENTATION VERIFIED` (`PEAK_LIVE_CONCURRENCY_VERIFICATION_011B_1.md`) |
| Service-Role Key Isolation | `SUPABASE_SERVICE_ROLE_KEY` is server-only; never exposed in `NEXT_PUBLIC_*` browser bundles | `LOCALLY VERIFIED` / `LIVE VERIFIED` |

---

## 2. Outstanding Security Configuration Blocker (`LIVE VERIFIED`)

- **`CRON_SECRET` Missing in Vercel:** `vercel env ls --project peak-bikes-rb-ag-v001` shows `CRON_SECRET` is **not** set in Vercel `Production` or `Preview` environments.
- **Impact:** Scheduled CMS publication (`/api/internal/cron/orchestrator` at `0 3 * * *`) requires `CRON_SECRET` for fail-closed bearer authentication. Production deployment must **not** proceed until `CRON_SECRET` is configured in Vercel Production.
