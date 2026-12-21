# Peak Bikes — Staging Environment Configuration 001B

**Document ID:** `PEAK_ENVIRONMENT_CONFIGURATION_001B`  
**Audit Scope:** `.env.local` and `.env.example` (no secret values exposed)

---

## 1. Environment Variable Audit

| Variable | `.env.example` | `.env.local` (Staging) | Exposure Scope | Purpose & Notes |
| :--- | :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Present (placeholder) | **Set** (`eppddahwzrfeavsyxobz`) | Public / Client + Server | Staging Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Present (placeholder) | **Set** | Public / Client + Server | Anon key; safe for browser, gated by RLS & column grants |
| `SUPABASE_SERVICE_ROLE_KEY` | Present (placeholder) | **Set** | **Server-Only** | Never imported in client components (`createSupabaseServiceClient` throws if `window !== undefined`) |
| `NEXT_PUBLIC_SITE_URL` | Present | **Set** | Public / Server | Canonical site URL for metadata & redirects |
| `STRIPE_SECRET_KEY` | Present (blank) | **Missing** | **Server-Only** | Use Stripe **Test Mode** (`sk_test_...`) for staging |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Present (blank) | **Missing** | Public / Client | Use Stripe **Test Mode** (`pk_test_...`) for staging |
| `STRIPE_WEBHOOK_SECRET` | Present (blank) | **Missing** | **Server-Only** | Required by `/api/webhooks/payments` (`whsec_...`); endpoint fails closed (`500`) when unset |
| `CRON_SECRET` | Present (placeholder) | **Missing** | **Server-Only** | Required for `/api/internal/reservations/expire` & scheduled cron endpoints |
| `SUPABASE_DB_URL` | Not present | **Missing** | **CLI / Local Ops Only** | Needed only if running `psql` / `supabase db push` outside Dashboard SQL Editor |

---

## 2. Staging Security Rules
- **Never** prefix `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, or `CRON_SECRET` with `NEXT_PUBLIC_`.
- Use **Stripe Test Mode** credentials exclusively on staging; never perform live payment transactions.
- Keep `.env.local` gitignored and never commit real credentials.
