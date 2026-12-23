# PEAK SECURITY AND PRIVACY ACCEPTANCE (014)

**Directive:** 014

---

## 1. Security & Privacy Controls (`LOCALLY VERIFIED` / `LIVE VERIFIED`)

| Control | Status | Evidence |
|---|---|---|
| Admin RBAC & MFA (`aal2`) | 8 roles, 31 permissions, server-side checks, TOTP MFA for 4 privileged roles | `LOCALLY VERIFIED` / `DOCUMENTATION VERIFIED` |
| Supabase RLS | Verified on `ai_bike_builds`, `ai_compatibility_rules`, `ai_compatibility_events`, `ai_security_events`, and Merchandising Studio tables | `LIVE VERIFIED` |
| Service-Role Key Isolation | `SUPABASE_SERVICE_ROLE_KEY` is server-only; never in `NEXT_PUBLIC_*` bundles | `LOCALLY VERIFIED` |
| VAT Display Isolation | Public visitors locked to `canToggleVat: false` via `/api/pricing/vat-permission` | `LOCALLY VERIFIED` |
| Stripe Webhook Fail-Closed | Rejects missing/forged/expired `stripe-signature` headers with `401` | `LOCALLY VERIFIED` (`security-001a.test.ts`) |
| Chatbot Prompt-Injection & Consent | Sanitises untrusted input, blocks unauthorised price/order overrides, gates behavioural personalisation on consent | `LOCALLY VERIFIED` |
| Scheduled Cron Authentication | **Blocker:** `CRON_SECRET` is missing in Vercel `Production` (`vercel env ls`) | `LIVE VERIFIED` |
