# Peak Bikes — Customer Dashboard Implementation Roadmap (001)

**Document ID:** `PEAK_CUSTOMER_DASHBOARD_ROADMAP_001`  
**Programme:** Peak Bikes Customer Experience Platform  
**Principle:** Phased, security-first delivery. No mock data presented as live state.

---

## 1. Prerequisite Security & Platform Hardening (Pre-CD002)

Before opening customer-facing accounts in production:
1. **Fix Stripe Webhook Verification:** Implement cryptographic `stripe.webhooks.constructEvent()` in `src/app/api/webhooks/payments/route.ts` and configure `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET`.
2. **Column-Level Cost Protection:** Revoke `anon`/`authenticated` `SELECT` on `product_variants.cost_price_gbp` and `order_items.unit_cost_gbp`.
3. **Private Storage Bucket:** Provision `customer-documents` (`public: false`) for invoices/receipts.
4. **Apply Staged Migrations:** Review and apply `0001`–`0012` to the target Supabase project before adding `0013` (Customer Dashboard schema).

---

## 2. Phased Implementation Sequence

### Phase A (Creative Directive 002): Customer Auth, Shell, Overview & Orders
**Dependencies:** Prerequisite hardening + Migration `0013` (Part 1: `customers.auth_user_id`, `customer_addresses`, `order_fulfilments` tracking fields, `order_documents`, customer RLS policies).  
**Scope:**
1. **Customer Authentication:** `/account/login`, `/account/register`, `/account/forgot-password`, `/account/reset-password` via `@supabase/ssr`. Verified-email linking to existing `customers` row by normalised email.
2. **Proxy & Guarding:** Extend `src/proxy.ts` for `/account/*` and `/api/account/*` + `requireCustomerSession()` in `src/lib/customer/auth.ts`.
3. **Dashboard Shell:** Avorria Nocturne `(account)` layout with desktop sidebar, mobile drawer/bottom nav, and storefront header account link (`src/components/nav/Header.jsx`).
4. **Dashboard Overview (`/account`):** Personalised welcome, active order & delivery status summary, shortcuts, counts.
5. **My Orders & Tracking (`/account/orders`, `/account/orders/[id]`):** Paginated order list, immutable item snapshots, VAT/totals, payment & fulfilment status, carrier & tracking links (strictly from real `order_fulfilments` rows).
6. **Account Management (`/account/settings`):** Profile editing, password change, `customer_addresses` CRUD, `customer_consents` toggles, `customer_privacy_requests` initiation.

**Acceptance Criteria:**
- Customer A cannot read or mutate Customer B's orders, addresses, or profile (verified at both API and RLS levels).
- Unauthenticated `/account` requests redirect to `/account/login`.
- Admin routes (`/admin/*`) remain inaccessible to customer accounts.

---

### Phase B (Creative Directive 003): Returns, Support Centre & Documents
**Dependencies:** Phase A + Migration `0013` (Part 2: `order_returns` customer fields, `support_ticket_messages`).  
**Scope:**
1. **Returns & Refunds (`/account/returns`):** Customer return request initiation (`status = 'requested'`) for eligible fulfilled order items, reason & notes, historical return & `order_refunds` status tracking.
2. **Support Centre (`/account/support`, `/account/support/[id]`):** Create general or order-linked tickets, view ticket status, two-way `support_ticket_messages` thread (filtering out `is_internal_note = true`).
3. **Documents (`/account/documents`):** Signed-URL downloads for `order_documents` (invoices/receipts) and `product_documents` (manuals/geometry charts for purchased items).

**Acceptance Criteria:**
- Customers cannot initiate returns for unfulfilled/cancelled orders or exceed `qty_ordered - qty_returned`.
- Internal staff notes on support tickets are never returned to customer queries.
- Invoice URLs expire and are strictly scoped to the owning customer.

---

### Phase C (Creative Directive 004): My Bikes, My Garage, Saved Items & My Builds
**Dependencies:** Phase A + Migration `0013` (Part 3: `customer_bikes`, `customer_garage_items`, `bike_maintenance_logs`, `saved_items`, `customer_builds`, `customer_build_items`).  
**Scope:**
1. **Saved Items (`/account/saved`):** Sync `CartContext.jsx` wishlist with `saved_items` when authenticated; show live pricing and `available_to_sell` stock status.
2. **My Bikes (`/account/bikes`, `/account/bikes/[id]`):** Register bikes (auto-suggest from Peak Bikes bike orders or manual entry), serial number, specs, notes, images.
3. **My Garage (`/account/garage`):** Components/accessories owned, bike assignment, upgrade history, maintenance/service logs.
4. **My Builds (`/account/builds`, `/account/builds/[id]`):** Create, edit, and price saved bike configurations using live `products` & `product_variants` (manual builder UI, ready for AI Bike Builder integration).

**Acceptance Criteria:**
- Saved items reflect live DB stock and prices without exposing `cost_price_gbp`.
- Build pricing rolls up server-side from authoritative `product_variants.price_gbp`.

---

### Phase D (Creative Directive 005): Checkout Integration & AI Foundation Readiness
**Dependencies:** Phase C + Stripe credentials + Catalogue structured specs (`compatibility` / `geometry` enrichment).  
**Scope:**
- Wire `CartDrawer.jsx` and storefront checkout to `/api/checkout` + Stripe PaymentIntent, pre-filling authenticated customer profile & `customer_addresses`.
- Enrich `products.compatibility` & `products.specs` schemas in preparation for **AI Bike Builder** and **AI Pit Crew** (see `PEAK_AI_CYCLING_FOUNDATION_001.md`).
