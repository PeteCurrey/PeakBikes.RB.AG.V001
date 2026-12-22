# PEAK SINGLE-PROJECT ARCHITECTURE (014)

**Directive:** 014 — Single-Project Launch & Full Website Productionisation  
**Repository:** `PeteCurrey/PeakBikes.RB.AG.V001`  
**Sole Supabase Project:** `eppddahwzrfeavsyxobz` (`https://eppddahwzrfeavsyxobz.supabase.co`, `eu-west-1`, Postgres `17.12.0.010`)  
**Hosting Platform:** Vercel (`peter-currey-s-projects/peak-bikes-rb-ag-v001`, Node `24.x`, region `iad1`)

---

## 1. Project Owner Architectural Decision

Peak Bikes will operate on **one authoritative Supabase project (`eppddahwzrfeavsyxobz`)** for its initial commercial launch:
- No second Supabase project is created.
- All storefront, customer account, admin, catalogue, inventory, order, payment, CMS/Merchandising Studio, and AI assistant/builder data is served from `eppddahwzrfeavsyxobz`.
- Environment configuration remains abstracted behind standard `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` variables so a dedicated staging project can be introduced later without rewriting application code.

---

## 2. Application Route Group Topology (`LOCALLY VERIFIED`)

1. **Storefront (`src/app/(storefront)/*`):** `/`, `/bikes`, `/bikes/all`, `/bikes/[subcat]`, `/brands`, `/builder`, `/clothing`, `/components`, `/helmets`, `/products/[slug]`, `/info/[slug]`.
2. **Customer Account (`src/app/(account)/account/*`):** `/account/login`, `/account/register`, `/account/forgot-password`, `/account/reset-password`, and protected `/account/*` (profile, addresses, orders, bikes, documents, returns, support, Peak Club Plus).
3. **Admin Operations (`src/app/(admin)/admin/*`):** `/admin/login`, `/admin/mfa/enroll`, `/admin/mfa/verify`, and protected `/admin/*` (Executive Overview, Products, Brands, Categories, Inventory, Suppliers, Purchase Orders, Orders, Returns, Reviews, Customers, Leads, Enquiries, Peak Club, POS, Merchandising Studio, Website/CMS, SEO, Analytics, Configuration/Users/Audit Logs).
4. **Checkout & Legal:** `/checkout`, `/checkout/return`, `/legal`, `/legal/[slug]`, `/robots.txt`, `/sitemap.xml`.
5. **API Surface (`src/app/api/*`):** `/api/account/*`, `/api/admin/*`, `/api/builder/builds`, `/api/chat`, `/api/chat/feedback`, `/api/chatbot/settings`, `/api/checkout`, `/api/checkout/session`, `/api/inquiries`, `/api/pricing/vat-permission`, `/api/webhooks/payments`, `/api/webhooks/subscriptions`, `/api/internal/cron/orchestrator`, `/api/internal/cms/publish-scheduled`, `/api/internal/automations/process`, `/api/internal/reservations/expire`.
