# Peak Bikes — Integration Register

**Purpose:** Tracks all existing, planned, and optional third-party integrations, their environment requirements, security posture, and phase assignment.

---

## 1. Active & Core Platform Integrations

| Integration | Purpose | Current State | Required Env / Config | Target Phase |
| :--- | :--- | :--- | :--- | :--- |
| **Supabase Postgres** | Primary relational database, RLS, transactional RPCs | `src/lib/supabase.ts` + `supabase/schema.sql` (partially wired) | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Phase 0 / 1 |
| **Supabase Auth** | Staff authentication, session cookies (`@supabase/ssr`), TOTP MFA | Not configured | Same Supabase project + Auth MFA enabled | Phase 1 |
| **Supabase Storage** | Product images, variant media, spec/geometry PDFs, brand logos | Not configured (using `public/` + Unsplash URLs) | Buckets: `product-media` (public), `documents` (public), `brand-assets` (public) | Phase 2 |
| **Vercel Hosting** | App hosting, edge routing (`proxy.ts`), ISR/revalidation | `vercel.json` (`framework: nextjs`) | Project env vars + `NEXT_PUBLIC_SITE_URL` | Phase 0 |

---

## 2. Planned Commerce & Operational Integrations

| Integration | Purpose | Current State | Required Env / Config | Target Phase |
| :--- | :--- | :--- | :--- | :--- |
| **Stripe** | Card payments, Apple/Google Pay, refunds, webhook order confirmation | Not installed | `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` | Phase 4 |
| **Transactional Email (Resend / Postmark)** | Order confirmations, dispatch tracking, password/MFA alerts, enquiry replies | Not installed | `RESEND_API_KEY` (or Postmark token), verified sending domain | Phase 4 / 5 |
| **Shipping / Courier API (Royal Mail / DPD / ShipStation)** | Dispatch labels, tracking numbers, rate calculation | Not installed | Carrier API credentials in Store Settings / encrypted env | Phase 4 / 7 |
| **Finance & Cycle-to-Work (V12 / Klarna / Cyclescheme)** | 0% APR finance applications & Cycle-to-Work voucher validation | UI calculators only in `src/views/InfoPage.jsx` | Partner merchant IDs & callback webhooks | Phase 4 |
| **Analytics & Web Vitals (Vercel Analytics / GA4 / Search Console)** | Traffic, conversion funnel, SEO performance | Not installed | `NEXT_PUBLIC_GA_MEASUREMENT_ID`, Search Console API (optional) | Phase 6 / 7 |

---

## 3. Repository Cleanup & Technical Debt Notes

- **Legacy Vite Artifacts:** `index.html`, `vite.config.js`, `src/App.jsx`, `src/main.jsx`, `dist/`, and `react-router-dom` in `package.json` are unused by Next.js (`next dev` / `next build`). Recommend archiving/removing after verifying no external scripts depend on them.
- **Next.js Image Optimisation:** `next.config.mjs` currently sets `images: { unoptimized: true }`. Once media moves to Supabase Storage, configure `images.remotePatterns` for the Supabase Storage hostname to enable automatic WebP/AVIF optimisation.
- **TypeScript Strictness:** `tsconfig.json` currently has `"strict": false`. New `/admin` TypeScript modules and server actions should use explicit types and `zod` runtime schemas even while legacy `.jsx` storefront views remain `allowJs: true`.
