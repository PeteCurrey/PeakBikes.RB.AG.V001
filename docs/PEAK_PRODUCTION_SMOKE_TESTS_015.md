# PEAK PRODUCTION SMOKE TESTS (015)

**Directive:** 015  
**Target URL:** `https://peak-bikes-rb-ag-v001.vercel.app` (`dpl_8oWy4VQeBcfkBp7TM7xQyMAaAJBQ`)  
**Execution Date:** 2026-12-22

---

## 1. Live Production Smoke Test Results (`LIVE VERIFIED`)

| # | Test | URL(s) Tested | Result | Evidence |
|---|---|---|---|---|
| 1 | Homepage loads & basket starts empty (`Basket (0 items)`) | `/` | **PASS** | HTTP 200; empty basket verified |
| 2 | Editorial `/bikes`, categories, brands & all 31 live Supabase products | `/bikes`, `/brands`, `/bikes/all` | **PASS** | `Showing ... of 31 Products` visible |
| 3 | PDP loads, no fake `4.9/5` or `Callum R.` reviews, Add to Basket works | `/products/enduro-carbon-pro-29` | **PASS** | `CUSTOMER REVIEWS (0)` visible; `Your Basket (1)` opened after hydration (`TEST_3_PASS_HYDRATED`) |
| 4 | Chatbot opens & responds with live Supabase catalogue data | `/products/enduro-carbon-pro-29` | **PASS** | Dialog answered `"Is this bike in stock?"` with `Peak Enduro Carbon Pro 29` |
| 5 | Bike Builder configures build & enforces explicit basket confirmation | `/builder` | **PASS** | `Configure Build` -> `Review & Add to Basket` -> `Confirm & Add to Basket` |
| 6 | Customer login, register, forgot-password & protected `/account` redirect | `/account/login`, `/account/register`, `/account/forgot-password`, `/account` | **PASS** | Auth pages HTTP 200; `/account` redirected to `/account/login` |
| 7 | Admin `/admin` redirects unauthenticated visitors to `/admin/login` | `/admin` | **PASS** | Redirected to `/admin/login` |
| 8 | Mobile smoke test (`390x844`) zero horizontal overflow | `/`, `/bikes`, `/bikes/all`, `/products/enduro-carbon-pro-29`, `/builder` | **PASS** | `scrollWidth <= innerWidth + 1` on all 5 routes |
| 9 | API security: VAT permission, Cron auth, Admin API auth, Webhook sig | `/api/pricing/vat-permission`, `/api/internal/cron/orchestrator`, `/api/admin/merchandising/pages`, `/api/webhooks/payments` | **PASS** | `canToggleVat: false`; Cron `401`; Admin `401`; Webhook without signature `401` |

---

## 2. Observations Requiring Follow-Up (`LIVE VERIFIED`)

1. **Mega-Menu / Footer Legacy Sub-Routes Returning `404` on Next.js Prefetch:**
   - Playwright network inspection recorded `404` responses when Next.js `<Link>` prefetched mega-menu/footer links such as `/components/forks`, `/components/shocks`, `/components/brakes`, `/components/groupsets`, `/helmets/full-face`, `/clothing/pads`, `/accessories`, `/brands/fox`, `/sale`, and `/finance` (while `/components`, `/helmets`, `/clothing`, `/brands`, and `/info/finance` exist).
2. **React Hydration Warning (`Minified React error #418`):**
   - Observed `5` hydration mismatch errors during initial client load in production. Pages rendered and functioned, but should be cleaned up in a post-launch patch.
