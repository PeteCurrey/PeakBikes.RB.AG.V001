# PEAK ADMIN AND RBAC ACCEPTANCE (014)

**Directive:** 014

---

## 1. Admin Operations & RBAC Verification (`LOCALLY VERIFIED` / `DOCUMENTATION VERIFIED`)

- **Admin Shell Separation:** Dedicated `(admin)` route group at `/admin/*` separated from `(storefront)`. Unauthenticated requests to `/admin` and `/admin/merchandising/*` redirect to `/admin/login`.
- **Server-Side RBAC & MFA:**
  - `8` system roles (`roles` table verified live on `eppddahwzrfeavsyxobz`) with `31` granular permissions enforced server-side.
  - Mandatory TOTP MFA (`aal2`) enforced for the 4 privileged roles.
  - Unauthenticated requests to `/api/admin/*` and `/api/admin/merchandising/*` return HTTP `401`.
- **Operational Modules:**
  - **Catalogue & Merchandising:** Products, Brands, Categories, Product Editor, Bulk Import/Export, Merchandising Studio (Pages, Collections, Media Library, Revisions, Publishing).
  - **Inventory & Purchasing:** Stock levels, movements, stocktakes, suppliers, purchase orders.
  - **Orders, Fulfilment & CRM:** Orders, refunds, returns, reviews moderation, leads, enquiries, support tickets.
  - **Analytics & Audit:** Live SQL-backed executive overview (`src/app/(admin)/admin/(protected)/page.tsx`) and sales financials (`src/app/(admin)/admin/(protected)/analytics/sales/page.tsx`) with zero synthetic metrics.
