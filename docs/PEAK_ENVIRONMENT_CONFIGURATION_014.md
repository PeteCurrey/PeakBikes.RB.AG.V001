# PEAK ENVIRONMENT CONFIGURATION (014)

**Directive:** 014  
**Secrets Policy:** No secret values, tokens, or passwords are included.

---

## 1. Environment Variable Register (`LIVE VERIFIED` / `LOCALLY VERIFIED`)

| Variable | Local `.env.local` | Vercel `Production` | Classification | Notes |
|---|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Set (`eppddahwzrfeavsyxobz`) | Set (`Preview, Production`) | **Required & Configured** | Sole operational Supabase project |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Set | Set (`Preview, Production`) | **Required & Configured** | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Set | Set (`Production, Preview`) | **Required & Configured** | Server-only |
| `NEXT_PUBLIC_SITE_URL` | Set | Set (`Preview, Production`) | **Required & Configured** | Canonical site URL |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Set (`pk_live_51...`) | Set (`Production`) | **Required & Configured (Prod)** | Replace local `.env.local` with `pk_test_...` for local dev/test |
| `STRIPE_SECRET_KEY` | Set (`rk_live_51...`) | Set (`Production`) | **Required & Configured (Prod)** | Replace local `.env.local` with `rk_test_...` for local dev/test |
| `STRIPE_WEBHOOK_SECRET` | Set (`whsec_kYz5...`) | Set (`Production`) | **Required & Configured (Prod)** | Confirm matches live Stripe webhook endpoint |
| `CRON_SECRET` | Set | **MISSING** | **Required & Missing (Vercel Prod)** | **Must add** to Vercel `Production` for `/api/internal/cron/orchestrator` |
| `RESEND_API_KEY` | Unset | Unset | **Optional / Missing** | Transactional email & automation queue fail closed until set |
| `OPENAI_API_KEY` | Unset | Unset | **Deliberately Disabled** | Chatbot uses first-party deterministic catalogue assistant |
| `TAVILY_API_KEY` / `SERPER_API_KEY` | Unset | Unset | **Deliberately Disabled** | External research disabled pending DPO/DPA approval |
