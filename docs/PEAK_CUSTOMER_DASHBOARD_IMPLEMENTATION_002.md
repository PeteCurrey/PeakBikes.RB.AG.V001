# Peak Bikes — Customer Dashboard Implementation 002

**Document ID:** `PEAK_CUSTOMER_DASHBOARD_IMPLEMENTATION_002`  
**Programme:** Peak Bikes Customer Experience Platform — Creative Directive 002  
**Design System:** Avorria Nocturne (`#060A14` / `#0A1020` / `#111A2E` / `#17223A`, `#F2EEE6` ivory, `#5B8CFF` electric blue, `#3DFFA8` success, `Work Sans`)

---

## 1. Routes & Components Implemented

### 1.1 Customer Authentication Routes (`src/app/(account)/account/`)
- `/account/login` (`login/page.tsx`) — Rider sign-in with email + password, `verify_email` / `conflict` / `auth_callback_failed` handling.
- `/account/register` (`register/page.tsx`) — Rider registration with `first_name` / `last_name` metadata and email verification redirect to `/account/auth/callback`.
- `/account/forgot-password` (`forgot-password/page.tsx`) — Password recovery with generic anti-enumeration confirmation.
- `/account/reset-password` (`reset-password/page.tsx`) — Password update via Supabase Auth.
- `/account/auth/callback` (`auth/callback/route.ts`) — Exchanges auth `code` for HTTP-only session cookies and validates `next` against `/account*` to prevent open redirects.

### 1.2 Protected Customer Dashboard Routes (`src/app/(account)/account/(protected)/`)
- **Shell & Guarding:** `layout.tsx` enforces `getCustomerSessionContext()` server-side and renders `src/components/account/AccountShell.tsx` (responsive desktop sidebar + mobile drawer, Peak Bikes branding, customer identity, sign-out, and storefront link). `loading.tsx` provides skeleton loading states.
- **Dashboard Overview (`/account` — `page.tsx`):** Personalised welcome, real order & address counts, active deliveries summary, recent orders list, account completion prompts, and cycling-authentic empty states. Zero fabricated stats.
- **My Orders (`/account/orders` — `orders/page.tsx`):** Paginated order history (`10` per page), product thumbnails, item summaries, payment & fulfilment status indicators, and totals.
- **Order Detail & Tracking (`/account/orders/[id]` — `orders/[id]/page.tsx`):** Full itemised breakdown (quantities, unit prices, subtotal, shipping, VAT, discount, total), delivery address, real `order_fulfilments` tracking (`carrier`, `trackingNumber`, `trackingUrl`, `estimatedDeliveryAt`, or explicit *"Tracking has not yet been provided"*), and `InvoiceDownloadButton.tsx` for private `order_documents` signed URLs.
- **Profile & Privacy (`/account/profile` — `profile/page.tsx` + `ProfileManager.tsx`):** First/last name, phone, preferred units (`metric`/`imperial`), verified email-change flow, password update, granular `customer_consents` toggles, and UK GDPR `customer_privacy_requests`.
- **Address Book (`/account/addresses` — `addresses/page.tsx` + `AddressBookManager.tsx`):** Full CRUD for delivery & billing addresses with UK postcode validation (`SW1A 1AA` normalisation) and default shipping/billing switching.

### 1.3 Storefront Integration & Proxy
- `src/proxy.ts` extended to protect `/account/*` and `/api/account/*` while keeping public auth routes and `/admin/*` isolated.
- `src/components/nav/Header.jsx` updated with a subtle `User` icon entry point (`/account/login` when signed out, `/account` with active indicator when signed in) without altering storefront layout or conversion CTAs.
