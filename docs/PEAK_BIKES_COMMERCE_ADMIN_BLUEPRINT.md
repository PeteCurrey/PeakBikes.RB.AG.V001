# Peak Bikes — Commerce Admin Platform Blueprint

**Document Status:** Audit & Architecture Proposal (PROMPT 000)  
**Target Stack:** Next.js 16 (App Router) · React 18 · TypeScript · Tailwind CSS · Supabase (Postgres, Auth, Storage) · Vercel  

---

## 1. Executive Summary & Audit Findings

An inspection of the Peak Bikes repository reveals a **visually polished Next.js 16 App Router storefront** using the **Avorria Nocturne** design system (`#060A14` abyss, `#0A1020` canvas, `#111A2E` panel, `#5B8CFF` electric-blue accent, `Work Sans` 200/300 typography) and rich cycling-specific product data. However, **all commerce operations, database persistence, authentication, and administration are currently unbuilt or running on static client-side data.**

### 1.1 Current State Matrix (Code-Verified)

| Area | Current Implementation | Status | Gaps & Refactoring Required |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | Next.js `16.5.1` App Router (`src/app/`), React `18.3.1`, Tailwind `3.4.10`, Framer Motion, GSAP, Lenis, Three.js | **Implemented** | Legacy Vite/React Router files (`index.html`, `vite.config.js`, `src/App.jsx`, `src/main.jsx`, `dist/`, `react-router-dom`) remain from migration and should be cleaned up or isolated. |
| **Backend & Database** | `@supabase/supabase-js` (`src/lib/supabase.ts`), `supabase/schema.sql` (4 tables: `brands`, `categories`, `products`, `inquiries`) | **Partial** | Only `POST /api/inquiries` hits Supabase. No `.env.local` present. No server-side SSR Supabase client (`@supabase/ssr`), no variants, inventory, orders, customers, or audit tables. |
| **Auth & Access Control** | None | **Missing** | No Supabase Auth, no admin routes (`/admin/*`), no RBAC, no MFA, no session middleware/proxy. |
| **Catalogue & Inventory** | Static JS arrays (`src/data/products.js`, `brands.js`, `navigation.js`, `promos.js`) | **Static / Mock** | `PlpPage.jsx` and `PdpPage.jsx` read from `src/data/products.js` instead of Postgres. No sellable SKU/variant model or multi-state stock ledger. |
| **Basket & Checkout** | `CartContext.jsx` + `CartDrawer.jsx` (`localStorage` `pb_cart`, `pb_wishlist`) | **Client-Only** | Pre-seeded with `products[0]`. No checkout flow, no transactional stock reservation, no order persistence. |
| **Customers & Enquiries** | `POST /api/inquiries` (`src/app/api/inquiries/route.ts`) inserting into `public.inquiries` | **Partial** | No `customers` table, no lead deduplication/matching by email, no admin inbox or status workflow. |
| **Payments, Email & Analytics** | None wired | **Missing** | Finance & Cycle-to-Work calculators in `InfoPage.jsx` are UI-only. No Stripe/payment gateway, no transactional email (Resend/Postmark), no analytics. |
| **Media & Storage** | Static files in `public/` + external Unsplash URLs; `next.config.mjs` has `images: { unoptimized: true }` | **Static** | No Supabase Storage buckets, no admin media library, no upload/optimisation pipeline. |
| **Public Routes & SEO** | App Router pages (`/`, `/bikes`, `/bikes/[subcat]`, `/components`, `/clothing`, `/helmets`, `/brands`, `/products/[slug]`, `/info/[slug]`), `robots.ts`, `sitemap.ts` | **Partial** | `sitemap.ts` only emits 6 static routes. No dynamic product/category metadata or structured JSON-LD driven by DB. |
| **Deployment & Testing** | `vercel.json` (`{"framework": "nextjs"}`) | **Minimal** | Zero automated unit, integration, or E2E tests exist in the repository. |

---

## 2. Target System Architecture

The Peak Bikes Commerce Admin Platform will live **inside the existing Next.js 16 application** under `/admin` (using Next.js Route Groups `(storefront)` and `(admin)` so the public site shell and admin shell remain cleanly separated without duplicating the app, database, or auth system).

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        VERCEL EDGE & NEXT.JS 16                         │
│                                                                         │
│  ┌──────────────────────────────┐   ┌────────────────────────────────┐  │
│  │   Storefront Route Group     │   │      Admin Route Group         │  │
│  │   (storefront)/*             │   │      /admin/*                  │  │
│  │   - SSR/ISR from Supabase    │   │      - RBAC + MFA Guarded      │  │
│  │   - Cart, Checkout, Enquiries│   │      - 7 Operational Domains   │  │
│  └──────────────┬───────────────┘   └───────────────┬────────────────┘  │
│                 │                                   │                   │
│                 └──────────────┬────────────────────┘                   │
│                                ▼                                        │
│                  Server Actions & Route Handlers                        │
│         (Zod Validation · RBAC Checks · Audit Logging · RPCs)           │
└────────────────────────────────┬────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         SUPABASE PLATFORM                               │
│                                                                         │
│  ┌──────────────────┐  ┌───────────────────┐  ┌──────────────────────┐  │
│  │  Postgres + RLS  │  │   Supabase Auth   │  │   Supabase Storage   │  │
│  │  - Unified Model │  │   - Staff Users   │  │   - product-media    │  │
│  │  - Stock Ledger  │  │   - MFA (TOTP)    │  │   - documents (PDF)  │  │
│  │  - Audit Trail   │  │   - Custom Claims │  │   - brand-assets     │  │
│  └──────────────────┘  └───────────────────┘  └──────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

### 2.1 Core Architectural Principles

1. **Single Source of Truth:** Products, variants, inventory, orders, customers, enquiries, CMS pages, and SEO metadata live in one Postgres schema. Storefront pages transition from `src/data/products.js` to Supabase queries (with `src/data/products.js` used only as a one-time seed source).
2. **Variant-Level Stock & Multi-Location Readiness:** Every sellable item is a `product_variant` with its own SKU, price, cost, and `inventory_levels` row keyed by `(variant_id, location_id)`. Even with one initial warehouse/storefront location (`main-warehouse`), all queries and RPCs are location-aware.
3. **Ledger-Driven Inventory:** `inventory_levels` (`on_hand`, `reserved`, `incoming`, `damaged`, `quarantined`) are **never** mutated directly by UI forms. Every change flows through a transactional Postgres function that inserts an immutable `inventory_movements` row and updates `inventory_levels` atomically. `available_to_sell = on_hand - reserved - damaged - quarantined`.
4. **Immutable Order Snapshots:** `order_items` store `product_name`, `variant_title`, `sku`, `unit_price_gbp`, `unit_cost_gbp`, and `tax_rate` at purchase time so subsequent catalogue edits never alter historical orders or margin reporting.
5. **Customer & Lead Unification:** Enquiries (`inquiries`) and newsletter signups link to `customers` via normalised lowercase `email` lookup/upsert, preventing duplicate customer profiles.
6. **Mandatory Server-Side RBAC & Auditability:** Every `/admin` page, Server Action, and `/api/admin/*` route verifies the authenticated `admin_users` session and checks granular `permission` keys before executing. All state-changing admin operations write an append-only `audit_logs` entry (`actor_id`, `action`, `entity_type`, `entity_id`, `before_data`, `after_data`).

---

## 3. Functional Modules & Admin Navigation

The admin interface uses the **Avorria Nocturne** palette (`#060A14` / `#0A1020` / `#111A2E` / `#17223A`, `#F2EEE6` ivory text, `#5B8CFF` electric blue accent, `#3DFFA8` success) with compact operational density, collapsible left sidebar, persistent top bar with global search (`⌘K`), quick-create menu, notifications, breadcrumbs, and user/MFA controls.

### 3.1 Navigation Structure

- **OVERVIEW:** Dashboard · Activity · Notifications
- **COMMERCE:** Products · Categories · Brands · Inventory · Purchase Orders · Suppliers · Orders · Returns & Refunds
- **CUSTOMERS:** Customers · Leads · Enquiries · Customer Support · Reviews
- **WEBSITE:** Website Overview · Pages · Navigation · Homepage Management · Landing Pages · Blog & Guides · Media Library
- **GROWTH:** SEO Centre · Marketing · Discounts · Promotions · Campaigns
- **INTELLIGENCE:** Sales Analytics · Product Performance · Stock Intelligence · Customer Analytics · Website Performance · SEO Performance · Reports
- **CONFIGURATION:** Users & Permissions · Integrations · Store Settings · Shipping · Tax · Audit Logs

### 3.2 Module Dependency Graph

```
[PROMPT 001: Admin Shell, Auth, RBAC, Audit Logs, Global Search]
        │
        ├──► [PROMPT 002: Catalogue, Cycling Attributes, Variants, Media, Merchandising]
        │           │
        │           ├──► [PROMPT 003: Inventory Ledger, Locations, Stocktakes, Suppliers, POs]
        │           │           │
        │           │           └──► [Orders, Transactional Reservation, Fulfilment, Returns]
        │           │
        │           └──► [SEO Centre, Storefront SSR Sync, Discounts & Promotions]
        │
        └──► [Customers CRM, Enquiries/Leads Unification, Reviews, CMS, BI Analytics]
```

---

## 4. Administrator Roles & Permissions (RBAC)

Permissions follow a `resource:action` convention (e.g., `products:read`, `products:write`, `products:cost_read`, `orders:refund`, `inventory:adjust`, `audit:read`).

| Role | Scope Summary | Key Restrictions |
| :--- | :--- | :--- |
| **Owner / Super Administrator** | Full access across all modules, user/role management, store settings, integrations, audit logs | Cannot edit/delete `audit_logs` (immutable) |
| **Store Manager** | All commerce, orders, refunds, inventory, customers, CMS, and reporting | Cannot manage Owner role or billing/API keys |
| **Product Catalogue Manager** | Products, variants, cycling specs, categories, brands, media, merchandising | Cannot view/edit `cost_price`, adjust stock, or refund orders |
| **Inventory Manager** | Inventory dashboard, stock movements, stocktakes, suppliers, purchase orders | Cannot refund orders, edit CMS, or manage users |
| **Order Fulfilment Staff** | View orders, pack/ship/fulfil, print dispatch, process approved returns | Cannot edit product pricing, purchase costs, or store settings |
| **Marketing & SEO Manager** | SEO Centre, CMS pages, homepage promos, blog/guides, discounts, campaigns, product copy | Cannot view purchase costs, adjust stock, or refund orders |
| **Customer Service Manager** | Customers, leads, enquiries, support tickets, reviews, order notes, initiate returns | Cannot alter catalogue costs, POs, or system settings |
| **Reporting / Read Only** | Read-only access to Intelligence dashboards and exportable reports | Zero write/mutation permissions anywhere |

---

## 5. Security, Audit & Testing Strategy

### 5.1 Security Controls
- **Authentication:** Supabase Auth via `@supabase/ssr` HTTP-only cookies + Next.js `proxy.ts` (Next.js 16 convention) protecting all `/admin/*` and `/api/admin/*` paths.
- **MFA:** Enforce TOTP MFA (`aal2`) for Owner, Store Manager, Inventory Manager, and Order Fulfilment roles.
- **RLS + Service Role Isolation:** Public storefront uses anon key with strict `SELECT` RLS (`status = 'published'`). Admin mutations run exclusively in Next.js Server Actions / Route Handlers that verify `admin_users` + RBAC permissions before using the Supabase `service_role` client.
- **Audit Log Immutability:** `audit_logs` table has `INSERT` only via server/triggers; `UPDATE` and `DELETE` are revoked at Postgres role level.

### 5.2 Testing Strategy
Because the repo currently has **no automated tests**, Phase 1 will introduce:
- **Unit & Domain Tests (Vitest):** Stock calculation formulas, CSV import row/field validators, RBAC permission matrix checks, cycling attribute schema validation.
- **Database / Integration Tests:** Transactional stock reservation concurrency tests (preventing overselling the final unit), purchase order partial-receive ledger updates, order snapshot immutability.
- **E2E Smoke Tests (Playwright):** Admin login + MFA gate, role-restricted action denial (e.g., Marketing user blocked from cost/refund endpoints), product publish → immediate storefront availability.
