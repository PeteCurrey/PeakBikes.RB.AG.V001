# PEAK AI SECURITY REGRESSION — CD-011

## 1. Security & Privacy Regression Results
- **Unit & Adversarial Tests (`tests/unit/ai-assistant.test.mjs`):** **23 / 23 passed** (prompt injection, delimiter spoofing, cross-user data fishing, SSRF/redirect/256 KB cap, commercial integrity, high-risk escalation, PECR consent stripping, ±20mm removal, VAT math).
- **Playwright Security Checks (`tests/e2e/ai-assistant.spec.ts`):** Confirmed `401/403` on unauthenticated `/api/admin/settings/chatbot` and `/api/admin/settings/compatibility`.
- **External Providers:** `TAVILY_API_KEY`, `SERPER_API_KEY`, and `OPENAI_API_KEY` remain disabled.
- **Admin Rule Approval:** `POST /api/admin/settings/compatibility` creates new rules with `is_active: false` until explicitly approved by a `settings:manage` admin, logged to `audit_logs`.
