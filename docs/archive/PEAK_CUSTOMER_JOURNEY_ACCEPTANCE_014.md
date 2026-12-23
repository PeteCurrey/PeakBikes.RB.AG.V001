# PEAK CUSTOMER JOURNEY ACCEPTANCE (014)

**Directive:** 014

---

## 1. Customer Storefront & Account Verification (`LOCALLY VERIFIED`)

- **Editorial & Catalogue Discovery:** `/`, `/bikes`, `/bikes/mountain`, `/bikes/road`, `/bikes/gravel`, `/bikes/electric`, `/bikes/kids`, `/bikes/all`, `/bikes/[subcat]`, `/brands`, `/builder`, `/products/[slug]`.
- **Basket & Wishlist:** `CartContext.jsx` now initializes to empty `[]` for new visitors (no pre-seeded demo product). Add, quantity update, remove, and free-delivery threshold calculations operate on live selected products.
- **VAT Pricing Rules:**
  - Public visitors always see VAT-inclusive pricing (`canToggleVat: false` enforced by `/api/pricing/vat-permission`).
  - Only authenticated active staff or `trade` customers receive `canToggleVat: true`.
  - Authoritative checkout totals are calculated strictly server-side in `/api/checkout`.
- **Customer Accounts & Isolation:**
  - `/account/login`, `/account/register`, `/account/forgot-password`, `/account/reset-password` render cleanly.
  - Protected `/account/*` routes redirect unauthenticated visitors to `/account/login`.
  - Protected `/api/account/*` and `/api/builder/builds` enforce `requireCustomerSession()` and `auth.uid() = customer_auth_user_id` RLS.
