# Peak Bikes — Admin Implementation Roadmap

**Approach:** Phased delivery on the unified Next.js 16 + Supabase architecture. Each phase ships with clear acceptance criteria and automated verification before advancing.

---

## Phase 0: Pre-Flight Decisions & Environment Setup (Completed / Ready)
- **Approved Architecture Decisions:**
  - `.env.local` (gitignored placeholders) & `.env.example` created; `SUPABASE_SERVICE_ROLE_KEY` strictly server-side.
  - Migrations staged locally in `supabase/migrations/` (never applied to live DB without explicit approval).
  - Route group refactor `(storefront)` vs `(admin)` approved with baseline & regression verification.
  - Mandatory TOTP MFA (`aal2`) enforced server-side for `Owner`, `Store Manager`, `Inventory Manager`, and `Order Fulfilment Staff`; configurable for other roles.
  - Legacy Vite files (`index.html`, `vite.config.js`, `src/App.jsx`, `dist/`) preserved untouched during Phase 1.
- **Status Tracking Convention:** Every module tracks 4 distinct states: (1) Completed & tested, (2) Implemented awaiting Supabase configuration, (3) Requiring external integrations/credentials, (4) Outstanding.

---

## Phase 1: Admin Foundation, Interface, RBAC & Audit Logs (PROMPT 001)
**Dependencies:** Phase 0  
**Scope:**
1. **Route Group Separation:** Move public storefront shell (`Providers`) into `src/app/(storefront)/layout.tsx` and create `src/app/(admin)/admin/layout.tsx` with the **Avorria Nocturne** operational shell (collapsible sidebar, persistent top bar, breadcrumbs, quick-create menu, notifications, user/MFA controls).
2. **Authentication & RBAC:** Implement `@supabase/ssr` cookie auth, `src/proxy.ts` route protection for `/admin/*` and `/api/admin/*`, TOTP MFA enrollment/verification, and the 8 system roles with granular `resource:action` permission checks in every Server Action and Route Handler.
3. **Audit Log Engine:** Create `audit_logs` table (append-only) + `recordAuditLog()` helper wired into auth, user/role management, and settings mutations.
4. **Global Search (`⌘K`):** Permission-filtered server search across products/SKUs, orders, customers, leads, suppliers, and pages.
5. **Navigation Scaffolding:** Wire all 7 navigation groups (Overview, Commerce, Customers, Website, Growth, Intelligence, Configuration) with clean operational placeholders for later phases.

**Acceptance Criteria:**
- Unauthenticated requests to `/admin` redirect to `/admin/login`.
- Role-restricted actions (e.g., Marketing user attempting cost/refund/user mutations) fail server-side with `403 Forbidden`.
- Every admin mutation writes an immutable `audit_logs` record.
- No fake/demo metrics are shown in production views.

---

## Phase 2: Product Catalogue, Variants & Merchandising Engine (PROMPT 002)
**Dependencies:** Phase 1  
**Scope:**
1. **Schema Migration & Seed:** Deploy `products` extensions, `product_categories`, `collections`, `product_variants`, `product_media`, `product_documents`, `product_relations`. Seed existing `src/data/products.js` & `src/data/brands.js` into Supabase as real initial records.
2. **Product & Variant CRUD:** Full editor supporting Bicycles, Components, and Accessories with structured cycling specs, geometry tables, compatibility attributes, multi-variant SKU/barcode/price/cost/weight inheritance & overrides.
3. **Media Manager:** Supabase Storage (`product-media`, `documents`) upload, ordering, primary image, alt text, captions, variant-specific imagery, video links.
4. **Catalogue Operations:** High-density table with multi-facet filters, customisable columns, bulk publish/archive/edit, validated CSV import (row+field error reporting, no silent overwrites) and CSV export.
5. **Merchandising & Storefront Sync:** Featured/best-seller/new-arrival/sale flags, scheduled promo placement, category/brand ordering. Wire storefront `PlpPage`, `PdpPage`, and `SearchModal` to read live published data from Supabase.

**Acceptance Criteria:**
- Publishing or updating a product/variant in `/admin/products` immediately reflects on the public storefront (`/products/[slug]`, `/bikes/[subcat]`).
- Cost price fields are hidden and server-redacted for roles without `products:cost_read`.
- CSV import rejects malformed rows with line-level diagnostics without corrupting existing records.

---

## Phase 3: Inventory, Stock Control & Supplier Procurement (PROMPT 003)
**Dependencies:** Phase 2  
**Scope:**
1. **Multi-Location & Ledger Core:** Deploy `stock_locations` (seeded with `main-warehouse`), `inventory_levels`, and immutable `inventory_movements` + Postgres transactional RPCs (`adjust_stock`, `reserve_stock`, `release_stock`, `receive_po_items`).
2. **Inventory Dashboard:** Real-time totals (on hand, available, reserved, incoming, damaged, quarantined, valuation) with filters by location, supplier, brand, category, SKU.
3. **Stocktakes:** Session-based physical count workflow, discrepancy review, barcode/camera scan support, and auditable adjustment submission.
4. **Suppliers & Purchase Orders:** Supplier directory, supplier SKUs & historical costs, PO lifecycle (`draft` → `submitted` → `partially_received` → `received` / `cancelled`) with partial deliveries & backorders.
5. **Stock Intelligence:** Reorder thresholds, low-stock alerts, suggested reorder quantities, ageing/slow-moving reports, stock turnover, and clearly labelled demand forecast estimates.

**Acceptance Criteria:**
- Direct edits to stock quantities without generating an `inventory_movements` row are impossible.
- Concurrent order reservations cannot oversell the last available unit (`SELECT ... FOR UPDATE` in Postgres RPC).
- Receiving a partial PO increments `on_hand`, decrements `incoming`, and logs `goods_received`.

**Outstanding Operational UI Work (Required before Final System Acceptance Tests):**
- Interactive Create / Edit modals on `/admin/suppliers`.
- Interactive Create / Edit / Submit / Partial-Receive / Cancel modals on `/admin/purchase-orders` (APIs are implemented; UI currently renders read tables).

---

## Phase 4: Orders, Checkout, Fulfilment & Returns *(Implemented Locally — Not Yet Production-Ready)*
**Dependencies:** Phase 3  
**5-State Acceptance Register:**
1. **Implemented & Unit-Tested:** UK VAT/discount/configurable shipping rule math, partial/full fulfilment state transitions, refund ceiling validation, RBAC separation (`orders:fulfil` vs `orders:refund`), checkout payload validation.
2. **Implemented — Awaiting Live Database Verification:** Single-transaction `reserve_order_stock()` RPC, `release_expired_order_reservations()` RPC, `order_refunds` table, `shipping_methods` & `tax_classes` config tables, `/api/checkout`, `/api/webhooks/payments`, `/api/internal/reservations/expire`, `/api/admin/orders`, `/api/admin/returns`.
3. **Awaiting External Integration Credentials:** Stripe PaymentIntent / Checkout Session creation, Stripe API idempotency keys, Stripe webhook signature verification (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`), provider-confirmed refund webhooks, and carrier APIs.
4. **Outstanding Interface Functionality:** Interactive order search/filter, full order history timeline, partial fulfilment & carrier/tracking modal, printable picking/packing slip, cancellation/refund initiation modals, return registration/inspection/disposition UI on `/admin/orders` & `/admin/returns`, and shipping/tax settings UI.
5. **Outstanding Production Acceptance Testing:** End-to-end checkout → Stripe webhook → delayed payment reconciliation → partial fulfilment → return disposition → provider-confirmed refund against live Supabase & Stripe test mode.

---

## Phase 5: Customers, CRM, Leads, Enquiries & Reviews *(Implemented Locally — Awaiting Live DB)*
**Dependencies:** Phase 1, Phase 4  
**Scope Implemented:**
- `customers`, `customer_quotes`, `support_tickets`, `product_reviews` tables + `inquiries`/`orders` `customer_id` foreign keys in migration `0006`.
- `POST /api/inquiries` deduplicates/links `customers` by normalised lowercase email.
- `/api/admin/customers`, `/api/admin/leads`, `/api/admin/reviews`, and `/admin/customers` + `/admin/enquiries` views.
- **Outstanding UI:** Interactive quote builder, lead assignment/status modal, support ticket workflow, and review moderation UI.

---

## Phase 6: Website CMS, SEO Centre & Growth Promotions
**Dependencies:** Phase 2  
**Scope:**
- Dynamic `sitemap.ts`, `seo_metadata` editor, JSON-LD structured data, CMS pages/navigation/homepage promo lockups (`promos.js` → DB), blog/guides, discount codes, and campaigns.

---

## Phase 7: Business Intelligence & Settings
**Dependencies:** Phases 2–6  
**Scope:**
- Sales, product, stock, customer, website, and SEO analytics; scheduled/exportable CSV reports; store, shipping, tax, and integration settings.
