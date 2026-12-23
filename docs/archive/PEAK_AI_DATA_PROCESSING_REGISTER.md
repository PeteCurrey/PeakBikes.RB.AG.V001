# PEAK AI DATA PROCESSING REGISTER

| Processing Activity | Purpose | Data Categories | Lawful Basis (UK GDPR) | Retention | Subprocessors |
|---|---|---|---|---|---|
| Essential AI Chat Q&A | Answer user-initiated product, stock, sizing, and policy queries | User prompt text, active page URL/product slug | Legitimate Interests (Art. 6(1)(f)) / Pre-contractual steps (Art. 6(1)(b)) | Browser session only (`sessionStorage`) | Hosting (Vercel), DB (Supabase) |
| Consent-Gated Behavioural Personalisation | Track viewed bikes, dwell, and scroll to offer contextual comparisons & nudges | `pb_visitor_trail_v1` (`sessionStorage` only) | Consent (Art. 6(1)(a) & PECR Reg 6) | Current browser tab session; purged immediately on withdrawal | None (browser-local) |
| Aggregate AI Telemetry & Security Logging | Measure latency, helpfulness, and block prompt injections | Daily hashed session ID, intent, latency, security event type | Legitimate Interests (Art. 6(1)(f) — service security & reliability) | Configurable (`retentionDays`, default 30 days) | Supabase |
| Human Specialist Handover | Route escalated customer questions to workshop/support staff | Name, email, message, current page context | Pre-contractual / Legitimate Interests (Art. 6(1)(b)/(f)) | Per CRM / `inquiries` retention schedule | Supabase |
| Optional External Research / LLM Polish | Retrieve external reviews or polish natural-language replies | Sanitized product query (zero PII) | Legitimate Interests (Art. 6(1)(f)) | 1-hour query cache (`ai_research_cache`) | Optional (Tavily/Serper/OpenAI if configured & DPA signed) |
