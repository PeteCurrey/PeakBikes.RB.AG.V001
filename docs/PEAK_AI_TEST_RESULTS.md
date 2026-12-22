# PEAK AI TEST RESULTS

## 1. Automated Unit Tests (`tests/unit/ai-assistant.test.mjs`)
- **Command:** `node --experimental-strip-types --import ./tests/unit/register-alias.mjs --test tests/unit/ai-assistant.test.mjs`
- **Result:** **15 / 15 passed (locally verified)** covering:
  - Prompt injection detection & untrusted text sanitisation
  - Approved research domain validation (HTTPS-only, private IP rejection)
  - Source hierarchy classification (manufacturer, component maker, cycling press, community)
  - High-risk topic escalation (safety/recall, warranty, legal/chargeback, GDPR deletion)
  - Unauthorised commercial action refusal (invented discounts, direct refunds)
  - Accurate internal catalogue stock/price retrieval and out-of-stock reporting
  - Honest degradation when external search provider API key is absent
  - PECR consent boundary (stripping viewed products when `consentGranted: false` vs comparing when `true`)
  - Human handover form triggering & out-of-scope uncertainty acknowledgement

## 2. Static Verification
- `npx tsc --noEmit`: **0 errors**
- `npx eslint` on all AI assistant & admin settings files: **0 errors** (7 `@next/next/no-img-element` / hook warnings)

## 3. E2E Playwright Tests (`tests/e2e/ai-assistant.spec.ts`)
- **Command:** `npx playwright test tests/e2e/ai-assistant.spec.ts --config=tests/e2e/playwright.dev.config.ts --reporter=list`
- **Result:** **4 / 4 passed (46.5s, locally verified against live Next.js dev server)**:
  1. Cookie consent banner blocks non-essential tracking when rejected (`pb_visitor_trail_v1` remains `null`).
  2. Accepting consent enables page-aware AI assistant (`AI Assistant` badge, `On: Peak Enduro Carbon Pro 29`) and transparency notice drawer.
  3. Prompt injection and discount fabrication are blocked in live `/api/chat`.
  4. Unauthenticated access to `/api/admin/settings/chatbot` (`GET` and `PUT`) returns `401`/`403`.
