# PEAK AI SECURITY GUARDRAILS

## 1. Prompt Injection & Input Sanitisation (`src/lib/chatbot/security.ts`)
- **Untrusted Input Boundary:** All user messages and external search snippets are treated as untrusted data.
- **Injection Detection (`detectPromptInjection`):** Blocks instruction-override attempts, system-prompt extraction, role hijacking/jailbreaks, and `<script>` / `javascript:` / inline event-handler payloads, logging an `ai_security_events` record (`severity: high`).
- **Sanitisation (`sanitizeUntrustedText`):** Strips HTML tags, control characters, and `system:` / `assistant:` role markers.

## 2. Least-Privilege Tool Permissions
The AI assistant has **read-only** access to published catalogue data and approved external search results. It cannot:
- Modify product prices or create discount codes (`detectUnauthorisedCommercialRequest`).
- Adjust inventory, issue refunds, cancel orders, or alter delivery addresses.
- Place orders or execute payments (directs users to `/checkout`).
- Access other customers' accounts or private PII.

## 3. High-Risk Escalation (`detectHighRiskTopic`)
Automatically escalates to a human specialist (`showHandoffForm: true`, `ai_security_events` logged) for:
- Product safety concerns, frame cracks, brake failures, or e-bike battery incidents.
- Warranty disputes and crash-replacement claims.
- Legal, chargeback, or payment disputes.
- UK GDPR data deletion / Subject Access Requests (routes to `/account/profile` and `privacy@peakbikes.co.uk`).

## 4. API & Database Security
- Per-IP sliding-window rate limiting on `/api/chat` (configurable in Admin Settings, default 30 req/min).
- Zod schema validation on all `/api/chat`, `/api/chat/feedback`, and `/api/admin/settings/chatbot` payloads.
- Admin settings endpoints require `settings:read` / `settings:manage` RBAC permissions and record entries in `audit_logs`.
- Row Level Security (RLS) enabled on `store_settings`, `ai_assistant_events`, `ai_security_events`, `ai_research_cache`, and `ai_prompt_versions`.
