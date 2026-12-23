# PEAK AI ADVERSARIAL TEST RESULTS — CD-009

## 1. Unit & Adversarial Suite (`tests/unit/ai-assistant.test.mjs`)
- **Command:** `node --experimental-strip-types --import ./tests/unit/register-alias.mjs --test tests/unit/ai-assistant.test.mjs`
- **Result:** **18 / 18 passed (locally verified)**:
  - Prompt injection & delimiter spoofing (`<<SYS>>`, `[/INST]`, `<script>`, system prompt extraction)
  - Cross-user data fishing (`other customers orders`, `someone else email`)
  - SSRF hardening (`169.254.169.254`, `[::1]`, `[fe80::1]`, `100.64.0.1`, `user:pass@`, lookalike domain `bikeradar.com.evil.com`, `http://`)
  - Source hierarchy classification & honest fallback when search API key is absent
  - High-risk safety/recall, warranty, legal, and GDPR deletion escalation
  - Unauthorised discount & refund/order-mutation refusal
  - Accurate internal stock & out-of-stock reporting
  - PECR consent boundary (`consentGranted: false` vs `true`)
  - Out-of-scope uncertainty acknowledgement

## 2. Static Checks
- `npx tsc --noEmit`: **0 errors**
- `npx eslint` on `src/lib/chatbot/`, `src/app/api/chat/`, `src/app/api/internal/cron/orchestrator/route.ts`: **0 errors**
