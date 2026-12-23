# PEAK AI PRIVACY IMPACT ASSESSMENT (DPIA)

> **Governance Note:** This assessment documents technical privacy-by-design controls implemented in code. Final legal sign-off requires Peak Bikes' Data Protection Lead (`privacy@peakbikes.co.uk`) prior to enabling optional third-party LLM or search subprocessors in production.

## 1. Processing Overview
- **System:** Peak Bikes AI Shopping Assistant (`TrailAssistantWidget`, `/api/chat`, `VisitorBehaviorContext`).
- **Controller:** Peak Bikes Ltd, 1 Peak Street, Sheffield, S1 1AA.
- **Scope:** Real-time product guidance, optional consent-gated session personalisation, aggregate operational telemetry, and optional human support handover.

## 2. Necessity, Proportionality & Data Minimisation
- Chat history is stored only in the visitor's browser `sessionStorage` (`pb_trail_assistant_messages_v1`), not persisted as identifiable server transcripts.
- Server telemetry (`ai_assistant_events`) records only a daily salted SHA-256 `session_hash`, `event_type`, `intent`, `latency_ms`, and `token_count` — zero names, emails, or IP addresses.
- Identifiable data is collected only when the user voluntarily submits the human handover form (`POST /api/inquiries`).

## 3. Risks & Mitigations
| Risk | Likelihood | Impact | Technical Mitigation |
|---|---|---|---|
| Pre-consent behavioural tracking | Low | High | `VisitorBehaviorContext` is gated on `consent.aiPersonalisation === true`; defaults to `false` until explicit opt-in. |
| Cross-user data leakage | Low | High | Anonymous session state is isolated from authenticated customer records; server queries only published products. |
| Unauthorised subprocessor transfer | Medium | High | Optional `OPENAI_API_KEY` / `TAVILY_API_KEY` disabled by default; requires explicit env configuration and DPA sign-off. |
| Prompt injection exposing secrets | Low | High | Guardrails block injection patterns; secrets never leave server-side env vars. |
