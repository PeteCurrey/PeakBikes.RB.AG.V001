# Peak Bikes — Customer Dashboard Technical Audit (001)

**Document ID:** `PEAK_CUSTOMER_DASHBOARD_AUDIT_001`  
**Programme:** Peak Bikes Customer Experience Platform — Creative Directive 001  
**Status:** Code-Verified Audit (No Application Code Modified)  
**Target Stack:** Next.js `16.5.1` (App Router, Turbopack) · React `18.3.1` · TypeScript `7.0.2` · Tailwind CSS `3.4.10` · Supabase (`@supabase/ssr`, `@supabase/supabase-js`) · Zod `4.6.7`

---

## 1. Executive Audit Summary

An end-to-end inspection of the Peak Bikes repository, migrations `0001`–`0012`, `supabase/apply_all.sql`, and existing documentation (`PEAK_BIKES_COMMERCE_ADMIN_BLUEPRINT.md`, `PEAK_BIKES_ADMIN_DATA_MODEL.md`, `PEAK_BIKES_ADMIN_IMPLEMENTATION_ROADMAP.md`, `PEAK_BIKES_INTEGRATION_REGISTER.md`) establishes the following baseline:

1. **Storefront & Design System:** The public storefront under `src/app/(storefront)/` is visually polished using the **Avorria Nocturne** palette (`#060A14` abyss, `#0A1020` canvas, `#111A2E` panel, `#17223A` raised, `#F2EEE6` ivory, `#5B8CFF` electric-blue accent, `#3DFFA8` success) and `Work Sans` typography (`tailwind.config.js`). Live catalogue reads (`src/lib/storefront/catalogue.ts`) support Supabase queries with static fallback to `src/data/products.js`.
2. **Admin Platform:** A comprehensive `/admin` platform exists under `src/app/(admin)/admin/` and `src/app/api/admin/*`, backed by migrations `0001`–`0012`, RBAC (`8` roles, `31` permission keys), TOTP MFA (`aal2`) enforcement for 4 privileged roles, and immutable `audit_logs`.
3. **Customer Experience Gap:** **There is currently zero customer-facing authentication, zero customer dashboard (`/account/*`), and zero customer-scoped RLS.** The `customers` table exists purely as a CRM/order-email record (`public.customers`) with no link to `auth.users`. Basket and wishlist (`CartContext.jsx`) remain client-only (`localStorage` `pb_cart`, `pb_wishlist`), pre-seeded with `products[0]`.

---

## 2. Implementation Status Matrix (Code-Verified)

| Domain | Current Implementation | Classification | Evidence & Technical Gaps |
| :--- | :--- | :--- | :--- |
| **Customer Auth & Session** | `src/proxy.ts` only protects `/admin/*` and `/api/admin/*`. No `/account/*` or `/login` customer routes. | **Unimplemented** | `@supabase/ssr` (`src/lib/supabase/server.ts`, `browser.ts`) is installed and working for admin; can be reused for customers, but `customers.auth_user_id` does not exist yet. |
| **Storefront Header / Nav** | `src/components/nav/Header.jsx` has Search, Wishlist icon (links to `/bikes`), Cart button, Explore menu, Shop Bikes CTA. | **Partial / Mocked** | Wishlist badge reads `localStorage` `pb_wishlist` via `CartContext.jsx`. No Account / Sign-In / My Garage entry point. |
| **Basket & Wishlist** | `src/context/CartContext.jsx` + `src/components/cart/CartDrawer.jsx` | **Mocked / Client-Only** | Pre-seeded with `products[0]` from `src/data/products.js`. Not wired to `/api/checkout` or Postgres `saved_items`. |
| **Checkout API** | `src/app/api/checkout/route.ts` | **Partial** | Implements idempotency key, UK VAT & £50 free-shipping math, `reserve_order_stock()` RPC, `reserve_discount_atomic()` RPC, and `order_items` snapshots. **Missing:** Stripe PaymentIntent/Checkout Session creation, customer session binding, and storefront UI wiring. |
| **Payments & Webhooks** | `src/app/api/webhooks/payments/route.ts` | **Partial (Security Gap)** | Handles `payment_succeeded` / `payment_failed`, delayed-payment reconciliation, and `webhook_events` ledger. **Critical gap:** `signatureVerified = Boolean(webhookSecret && sigHeader)` checks header *presence* only, not Stripe HMAC cryptographic verification (`stripe.webhooks.constructEvent`). |
| **Orders & Fulfilment** | `orders`, `order_items`, `order_payments`, `order_fulfilments`, `order_fulfilment_items` (`0005`, `0006`) + `/api/admin/orders` | **Backend Ready (Admin Only)** | No customer-facing read API or RLS (`auth.uid()`). `order_fulfilments` stores `carrier`, `tracking_number`, `dispatched_at`, `notes`, but lacks `tracking_url` and `estimated_delivery_at`. |
| **Returns & Refunds** | `order_returns`, `order_return_items`, `order_refunds` (`0005`, `0006`) + `/api/admin/returns` | **Backend Partial (Admin Only)** | Schema supports `requested` status, but `/api/admin/returns` only implements admin-initiated creation (`POST` sets `received`/`refunded`). No customer return-initiation endpoint, no supporting attachment/notes column on `order_returns`. |
| **My Bikes & My Garage** | None | **Unimplemented** | No `customer_bikes`, `customer_garage_items`, or `bike_maintenance_logs` tables. `products` has `geometry` and `compatibility` JSONB (`0003`), which are currently empty/unstructured for AI compatibility. |
| **My Builds (Saved Configs)** | None | **Unimplemented** | `customer_quotes` (`0006`) stores admin-created JSONB quotes, not customer-owned bike builds. No `customer_builds` or `customer_build_items` tables. |
| **Support & Enquiries** | `inquiries`, `support_tickets` (`0006`), `/api/inquiries`, `/api/admin/support` | **Partial** | `support_tickets` has header fields (`ticket_number`, `customer_id`, `order_id`, `subject`, `status`, `priority`) **but no `support_ticket_messages` table** for conversations/replies! |
| **Documents & Invoices** | `product_documents` (`0003`), Storage buckets `product-media`, `documents`, `brand-assets` (`api/admin/media/upload`) | **Partial** | No order invoice/receipt PDF generation or storage; `documents` bucket is currently treated as public-read in `upload/route.ts` (`getPublicUrl`), unsuitable for private customer invoices. |
| **Account, Addresses & GDPR** | `customers`, `customer_consents`, `customer_privacy_requests` (`0006`, `0007`, `0010`), `/api/admin/customers/privacy` | **Backend Partial (Admin Only)** | `customers` has no `auth_user_id` and no `customer_addresses` table (addresses are only JSONB snapshots on `orders`). |

---

## 3. Existing Reusable Infrastructure

1. **Supabase SSR Clients (`src/lib/supabase/server.ts`, `browser.ts`):** Clean separation of `createSupabaseServerClient()` (cookie-based anon client), `createSupabaseServiceClient()` (server-only privileged client), and `createSupabaseBrowserClient()`.
2. **Next.js 16 Proxy (`src/proxy.ts`):** Already handles URL redirects (`resolvePublicRedirect`) and cookie refresh on every request, and gates `/admin/*` & `/api/admin/*`. Can be cleanly extended to gate `/account/*` & `/api/account/*`.
3. **Order & Tax Math (`src/lib/admin/orders.ts`):** Reusable `calculateOrderTotals`, `roundGbp`, `computeOrderStatusAfterFulfilment`, `computePaymentStatusAfterRefund`, and Zod schemas.
4. **CRM Normalisation & Consent (`src/lib/admin/crm.ts`):** `normalizeEmail`, `CONSENT_PURPOSES` (`marketing_email`, `sms_alerts`, `service_reminders`, `analytics`), `consentSchema`, `privacyRequestSchema`.
5. **Database Hardening (`0012`):** `SECURITY DEFINER` functions hardened with `SET search_path = ''`, `link_unverified_enquiry_customer()` vs `upsert_verified_customer()` split, and `webhook_events` reliability table.
6. **Avorria Nocturne Design System (`tailwind.config.js`, `src/index.css`, `src/app/fonts.ts`):** Consistent dark-luxury cycling aesthetic ready for customer dashboard shell reuse.

---

## 4. Verification & Quality Check Findings

Executed on the unmodified repository during Directive 001:

| Check | Command | Outcome | Findings |
| :--- | :--- | :--- | :--- |
| **TypeScript Check** | `npx tsc --noEmit` | **Pass (0 errors)** | `tsconfig.json` has `"strict": false` and excludes `src/**/__tests__/**`, masking potential strict-null issues in `.jsx` and test files. |
| **Unit Tests** | `node --test src/lib/admin/__tests__/*.test.ts` | **47 / 47 Pass** | Pure in-memory unit/schema tests across 9 files. Zero DB integration tests, zero API route tests, zero E2E Playwright tests. |
| **Production Build** | `npm run build` | **Pass (68 static pages)** | Next.js `16.5.1` (Turbopack) emits deprecation warning: `React 18 support is deprecated in Next.js 16 and will be removed in Next.js 17.` |
| **Linting** | `npm run lint` | **Failed** | `next lint` fails with `Invalid project directory provided, no such directory: .../lint` (Next.js 16 removed `next lint`; ESLint is not configured). |
| **Migration Parity** | `supabase/migrations/0001`–`0012` vs `apply_all.sql` | **In Sync** | `apply_all.sql` (2,770 lines) contains all 12 migrations in sequence. Not yet applied to a live Supabase project (no live DB verification possible in sandbox). |

### Legacy Technical Debt Identified
- **Legacy Vite Artifacts:** `index.html`, `vite.config.js`, `src/App.jsx`, `src/main.jsx`, `dist/`, and `react-router-dom` remain in `package.json` alongside Next.js 16.
- **Next.js Image Optimisation:** `next.config.mjs` sets `images: { unoptimized: true }`.
- **Guest-to-Account Claiming Gap:** Orders created via `/api/checkout` or enquiries via `/api/inquiries` link to `customers` by `email`, but there is no verified email-claim flow yet when a customer registers an `auth.users` account.
