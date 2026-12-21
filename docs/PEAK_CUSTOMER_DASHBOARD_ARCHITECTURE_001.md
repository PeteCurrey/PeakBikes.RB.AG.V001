# Peak Bikes — Customer Dashboard Architecture & Information Hierarchy (001)

**Document ID:** `PEAK_CUSTOMER_DASHBOARD_ARCHITECTURE_001`  
**Programme:** Peak Bikes Customer Experience Platform — Creative Directive 001  
**Design System:** Avorria Nocturne (`#060A14` / `#0A1020` / `#111A2E` / `#17223A`, `#F2EEE6` ivory, `#5B8CFF` electric blue, `#3DFFA8` success, `Work Sans` 200/300)

---

## 1. Route Group & Shell Architecture

The customer dashboard lives inside the existing Next.js 16 App Router using a dedicated authenticated route group under `(storefront)` or a sibling `(account)` route group:

- **Recommended Route Prefix:** `/account` (`src/app/(account)/account/*`)
- **Public Auth Routes:** `/account/login`, `/account/register`, `/account/forgot-password`, `/account/reset-password`
- **API Namespace:** `/api/account/*` (strictly separated from `/api/admin/*`)

### Why a Dedicated `(account)` Route Group
1. **Zero Interference:** Preserves `(storefront)` public pages and `(admin)` staff operational shell untouched.
2. **Tailored Navigation Shell:** Provides a refined, customer-centric cycling dashboard shell (left navigation rail on desktop, bottom/drawer navigation on mobile, persistent top bar with quick return to storefront, basket, and search) without admin operational density.
3. **Server-Side Guarding:** `src/app/(account)/account/(protected)/layout.tsx` enforces `requireCustomerSession()` on every protected page, mirroring the proven `(admin)/admin/(protected)/layout.tsx` pattern.

---

## 2. Information Architecture (11 Core Modules)

| # | Module | Route | Primary Data Sources | Key Capabilities & Constraints |
| :--- | :--- | :--- | :--- | :--- |
| **A** | **Dashboard Overview** | `/account` | `customers`, `orders`, `order_fulfilments`, `customer_bikes`, `customer_builds`, `saved_items`, `support_tickets` | Personalised welcome, active order/delivery progress card, registered bikes summary, saved builds count, open support tickets, quick shortcuts. |
| **B** | **My Orders** | `/account/orders` & `/account/orders/[id]` | `orders`, `order_items`, `order_payments`, `order_fulfilments`, `order_refunds` | Paginated order history (`limit/offset`), order ref, date, line items, quantities, VAT/totals, payment & fulfilment status, link to receipts/documents. |
| **C** | **Order Tracking** | `/account/orders/[id]/tracking` (and embedded in Order Detail) | `orders`, `order_fulfilments`, `order_fulfilment_items` | Real fulfilment states only (`pending_payment`, `confirmed`, `partially_fulfilled`, `fulfilled`, `cancelled`, `refunded`), carrier, tracking number, tracking link (when present), dispatch timestamp. **Never invent tracking data.** |
| **D** | **Returns & Refunds** | `/account/returns` | `order_returns`, `order_return_items`, `order_refunds`, `orders` | View historical returns & refund statuses (`pending_provider`, `succeeded`, `failed`). Initiate return request (`status = 'requested'`) for eligible `fulfilled` / `partially_fulfilled` items with reason & notes. |
| **E** | **My Bikes** | `/account/bikes` & `/account/bikes/[id]` | `customer_bikes`, `products`, `product_variants` | Registered bicycles: manufacturer, model, purchase date, purchase source (`peak_bikes` vs `external`), frame/serial number, geometry/specs snapshot, bike images, ownership notes. |
| **F** | **My Garage** | `/account/garage` | `customer_garage_items`, `bike_maintenance_logs`, `order_items` | Components & accessories owned (auto-populated or manually added), bike association (`bike_id`), upgrade history, maintenance/service logs. |
| **G** | **Saved Items** | `/account/saved` | `saved_items`, `products`, `product_variants`, `inventory_levels` | Persistent wishlist synced with Supabase (replacing `localStorage`-only `pb_wishlist` for signed-in users), live pricing & stock availability (`available_to_sell > 0`). |
| **H** | **My Builds** | `/account/builds` & `/account/builds/[id]` | `customer_builds`, `customer_build_items`, `products`, `product_variants` | Saved bike configurations, descriptions, component selections, live pricing rollups. Designed as the direct persistence target for future **AI Bike Builder**. |
| **I** | **Support Centre** | `/account/support` & `/account/support/[id]` | `support_tickets`, `support_ticket_messages`, `orders` | View ticket history & statuses (`open`, `pending_customer`, `resolved`, `closed`), create new general or order-linked enquiries, threaded two-way conversation with staff. |
| **J** | **Documents** | `/account/documents` | `customer_documents`, `order_documents`, `product_documents` | Private invoices/receipts (signed URLs from private Storage bucket) and product manuals/geometry charts/warranty PDFs for owned/ordered products. |
| **K** | **Account Management** | `/account/settings` | `customers`, `customer_addresses`, `customer_consents`, `customer_privacy_requests`, `auth.users` | Profile details, email/password management (Supabase Auth), saved shipping/billing address book, granular consent toggles (`marketing_email`, `sms_alerts`, `service_reminders`, `analytics`), UK GDPR export/erasure request initiation. |

---

## 3. UX, Performance & Accessibility Architecture

- **Server Components First:** Dashboard pages fetch customer-scoped data in Server Components using `@supabase/ssr` (enforcing RLS via `auth.uid()`), passing serialised props to interactive Client Components only where needed (forms, filters, modals).
- **Pagination & Query Discipline:** Orders, returns, tickets, and garage items use cursor or `range(from, to)` pagination (default page size `15–20`). Overview queries fetch `count: 'exact', head: true` for summary badges and `limit(3)` for recent items.
- **Zero Private Caching Leakage:** All `/account/*` and `/api/account/*` routes opt out of static/shared CDN caching (`export const dynamic = 'force-dynamic'` and `Cache-Control: private, no-store`).
- **Empty, Loading & Error States:** Every module includes `loading.tsx` skeletons matching Avorria Nocturne panels, `error.tsx` boundaries with retry actions, and cycling-authentic empty states (e.g., *"No bikes registered in your garage yet — register your frame to track service intervals and compatible upgrades"*).
- **Accessibility:** Keyboard-navigable tabs/drawers, semantic landmarks (`<nav aria-label="Account navigation">`), `44px` minimum touch targets on mobile, `aria-live` regions for form submissions and return/support updates.
