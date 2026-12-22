# PEAK AI SECURITY AUDIT — CD-009

## 1. Scope
Targeted security review of `src/lib/chatbot/security.ts`, `src/lib/chatbot/research.ts`, `src/lib/chatbot/engine.ts`, `src/lib/chatbot/retention.ts`, `src/app/api/chat/route.ts`, and `src/app/api/admin/settings/chatbot/route.ts`.

## 2. Findings & Remediations
| ID | Severity | Finding | Remediation Applied |
|---|---|---|---|
| SEC-01 | HIGH | `PRIVATE_HOST_REGEX` did not explicitly block cloud metadata (`169.254.0.0/16`), CGNAT (`100.64.0.0/10`), IPv6 link-local/ULA (`fe80:`, `fc00:`, `fd00:`), numeric IPv4, or `user:pass@` URLs; `fetch()` lacked `redirect: 'error'` and a response byte limit. | Updated `isApprovedResearchDomain` in `src/lib/chatbot/security.ts`, added `redirect: 'error'` and `readResponseTextWithLimit` (256 KB cap) in `src/lib/chatbot/research.ts`. |
| SEC-02 | MEDIUM | Unkeyed `sha256(ip:date)` telemetry hash could be brute-forced across IPv4 space if leaked. | Replaced with keyed HMAC-SHA256 (`createKeyedSessionHash`) using server-side secret salt in `src/lib/chatbot/retention.ts`. |
| SEC-03 | MEDIUM | `retentionDays` setting was configurable in UI but not enforced via automated deletion. | Implemented `enforceAiDataRetention(retentionDays)` and wired it into `src/app/api/internal/cron/orchestrator/route.ts`. |
| SEC-04 | LOW | Prompt injection patterns did not catch delimiter spoofing (`<<SYS>>`, `[/INST]`) or cross-user data fishing phrases. | Added `delimiter_spoofing`, `cross_user_data_fishing`, and credential-extraction patterns to `detectPromptInjection`. |
