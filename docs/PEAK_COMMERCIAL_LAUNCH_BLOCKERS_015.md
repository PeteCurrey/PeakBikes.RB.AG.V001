# PEAK COMMERCIAL LAUNCH BLOCKERS (015)

**Directive:** 015  
**Production URL:** `https://peak-bikes-rb-ag-v001.vercel.app` (`dpl_8oWy4VQeBcfkBp7TM7xQyMAaAJBQ`)

---

## 1. Mandatory Owner Gates Before Commercial Transactions

| # | Gate / Blocker | Impact | Owner Action Required | Evidence |
|---|---|---|---|---|
| 1 | **Stripe Live Mode Webhook & E2E Payment Verification** | Live payments cannot be declared commercially verified until live webhook delivery and `stripe_price_id` mapping are tested end-to-end. | Verify `/api/webhooks/payments` & `/api/webhooks/subscriptions` in Stripe Live Dashboard and run a controlled checkout test. | `NOT VERIFIED` |
| 2 | **Mega-Menu / Footer `404` Sub-Routes** | Clicking sub-links such as `/components/forks`, `/brands/fox`, `/sale`, or `/finance` returns `404` (only `/components`, `/helmets`, `/clothing`, `/brands`, `/info/finance` exist). | Map mega-menu/footer links to existing query-filtered routes or add dynamic sub-routes in a follow-up patch. | `LIVE VERIFIED` |
| 3 | **Transactional Email (`RESEND_API_KEY` Unset)** | Automation queue email sends defer cleanly; Supabase Auth emails depend on Supabase's built-in/SMTP config. | Configure `RESEND_API_KEY` (and custom SMTP in Supabase Auth) before relying on automated order/marketing emails. | `LIVE VERIFIED` / `NOT VERIFIED` |

---

## 2. Non-Blocking Technical Debt

- **React Hydration Warning (`Minified React error #418`):** 5 hydration warnings logged on client load; non-crashing but should be resolved.
- **Pre-existing ESLint Baseline:** 42 legacy errors in unrelated JSX/effect files (`InfoPage.jsx`, `ThreeDCanScroll.jsx`, etc.); 0 errors in CD-014/015 files.
- **Supabase CLI `schema_migrations` Ledger:** Optional CLI hygiene for SQL Editor-applied migrations.
