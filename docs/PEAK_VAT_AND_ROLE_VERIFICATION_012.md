# PEAK VAT AND ROLE VERIFICATION — CD-012

## 1. Server-Controlled VAT Display (`src/app/api/pricing/vat-permission/route.ts`)
- **Public Customers:** `GET /api/pricing/vat-permission` returns `{ role: 'public', canToggleVat: false, defaultMode: 'inc_vat' }`. `VatToggle` is hidden; prices remain VAT-inclusive.
- **Authenticated Staff (`admin_users` active):** Returns `{ role: 'staff', canToggleVat: true, defaultMode: 'inc_vat' }`.
- **Authenticated Trade Customers (`customers.customer_type in ('trade', 'staff')`):** Returns `{ role: 'trade', canToggleVat: true, defaultMode: 'inc_vat' }`.
- **Checkout Integrity:** Changing display mode affects display only (`formatVatDisplayPrice`); underlying gross checkout totals and 20% VAT breakdown (`computeVatBreakdownFromGross`) remain unchanged.
