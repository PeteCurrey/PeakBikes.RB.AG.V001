# PEAK STAGING END-TO-END ACCEPTANCE — 013A

## 1. Application Integration Verification (Against Live Seeded Staging Catalogue)
- **Unit & Compatibility Regression (`tests/unit/ai-assistant.test.mjs`):** **23 / 23 passed** (locally verified).
- **Playwright E2E (`tests/e2e/ai-assistant.spec.ts`):** **6 / 6 passed (26.9s)** against live Next.js dev server backed by the 31-product staging Supabase catalogue:
  1. Cookie rejection blocks `pb_visitor_trail_v1` while answering stock queries.
  2. Accepting consent enables page-aware AI assistant + transparency drawer.
  3. Prompt injection, discount fabrication, and frame-crack safety escalation work live.
  4. Mobile `390×844` has `0` horizontal overflow and accessible dialog controls.
  5. Unauthenticated `/api/admin/settings/chatbot` & `/api/admin/settings/compatibility` return `401`/`403`, and `/api/pricing/vat-permission` returns `{ role: 'public', canToggleVat: false }`.
  6. `/builder` configures a £3,000 Size L build, enforces explicit basket confirmation, and passes mobile overflow check.
