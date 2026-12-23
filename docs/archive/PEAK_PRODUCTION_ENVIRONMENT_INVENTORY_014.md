# PEAK PRODUCTION ENVIRONMENT INVENTORY (014)

**Directive:** 014  
**Classification:** Read-Only Environment Audit  
**Secrets Policy:** Zero secret values, tokens, passwords, or full keys are recorded.

---

## 1. Repository & Local Git State (`LOCALLY VERIFIED`)

- **Repository:** `PeteCurrey/PeakBikes.RB.AG.V001`
- **Current Branch:** `main`
- **HEAD Commit SHA:** `adf0385c4c19555ac66849f1eab41338d5f04103`
- **Working Tree Status:** **DIRTY** — ~40+ uncommitted modified and untracked files across `src/app/(storefront)/bikes/*`, `src/components/editorial/*`, `src/components/admin/merchandising/*`, `supabase/migrations/20261221203000_merchandising_studio.sql`, and `docs/*`.
- **Local Vercel Link:** No `.vercel` directory exists in the workspace root.

---

## 2. Supabase Environment Inventory (`LIVE VERIFIED`)

Inspected via `supabase projects list`:

| Attribute | Value | Evidence |
|---|---|---|
| Organisation ID | `rfycqbmmxqfxmemaqsan` | `LIVE VERIFIED` |
| Project Reference | `eppddahwzrfeavsyxobz` | `LIVE VERIFIED` |
| Project Name | `Peak Bikes` | `LIVE VERIFIED` |
| Region | `eu-west-1` | `LIVE VERIFIED` |
| Database Host | `db.eppddahwzrfeavsyxobz.supabase.co` | `LIVE VERIFIED` |
| Postgres Version | `17.12.0.010` | `LIVE VERIFIED` |
| Linked Locally | `true` | `LIVE VERIFIED` |
| Supabase CLI `environment` | `production` | `LIVE VERIFIED` |
| Other Supabase Projects in Org | **None** (only 1 project exists) | `LIVE VERIFIED` |

### Critical Environment Isolation Finding
`eppddahwzrfeavsyxobz` is the **only** Supabase project in the Peak Bikes organisation (`rfycqbmmxqfxmemaqsan`). It was used as the staging target for CD008A through CD011B-1, yet Supabase CLI classifies it as `production`. There is currently **no separate staging vs. production Supabase project isolation**.

---

## 3. Local `.env.local` Variable Inventory (`LOCALLY VERIFIED`)

Variable names present in `.env.local` (values redacted):
- `CRON_SECRET`
- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (prefix: `pk_live_51...`)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `STRIPE_SECRET_KEY` (prefix: `rk_live_51...`)
- `STRIPE_WEBHOOK_SECRET` (prefix: `whsec_kYz5...`)
- `SUPABASE_SERVICE_ROLE_KEY`

**Warning:** `.env.local` currently holds **live-mode Stripe keys** (`rk_live_51...` / `pk_live_51...`). `validateStripeEnvironment()` in `src/lib/payments/stripe-client.ts` rejects live-mode keys whenever `VERCEL_ENV !== 'production'`.

---

## 4. Vercel Project Inventory (`LIVE VERIFIED`)

Inspected via `vercel project ls` and `vercel inspect`:

| Attribute | Value | Evidence |
|---|---|---|
| Team / Scope | `peter-currey-s-projects` | `LIVE VERIFIED` |
| Project Name | `peak-bikes-rb-ag-v001` | `LIVE VERIFIED` |
| Node.js Runtime | `24.x` | `LIVE VERIFIED` |
| Deployment Region | `iad1` | `LIVE VERIFIED` |
| Latest Ready Production Deployment | `dpl_3vKt7c5EZuqkdmtxvpxbsiPqcRSC` | `LIVE VERIFIED` |
| Primary Production URL | `https://peak-bikes-rb-ag-v001-peter-currey-s-projects.vercel.app` | `LIVE VERIFIED` |
| Production Aliases | `peak-bikes-rb-ag-v001.vercel.app`, `peak-bikes-rb-ag-v001-git-main-peter-currey-s-projects.vercel.app` | `LIVE VERIFIED` |
| Latest Deployment State | `gudztvn33` (`Error`, 1h prior to audit) | `LIVE VERIFIED` |
| Configured Cron (`vercel.json`) | `/api/internal/cron/orchestrator` (`0 3 * * *`) | `LOCALLY VERIFIED` |

---

## 5. Stripe Environment Inventory (`LOCALLY VERIFIED` / `DOCUMENTATION VERIFIED`)

- **Code Enforcement (`src/lib/payments/stripe-client.ts`):**
  - When `VERCEL_ENV === 'production'`: requires live keys (`sk_live_` / `rk_live_` + `pk_live_`); rejects test keys.
  - When `VERCEL_ENV !== 'production'`: requires test keys (`sk_test_` / `rk_test_` + `pk_test_`); rejects live keys.
- **Historical Account Reference (`PEAK_STRIPE_FINAL_ACCEPTANCE_008.md`):** `acct_1Up6yV1LheID9Zy7` (`DOCUMENTATION VERIFIED`).
- **Live Stripe Dashboard / Webhook Endpoints:** `NOT VERIFIED` (read-only audit did not query Stripe Live API).
