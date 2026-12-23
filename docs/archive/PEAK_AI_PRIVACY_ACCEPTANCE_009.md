# PEAK AI PRIVACY ACCEPTANCE — CD-009

## 1. Data Flow & Lawful Basis Separation
| Flow | Storage / Processor | Lawful Basis & PECR | Retention |
|---|---|---|---|
| Essential Chat Q&A | Browser `sessionStorage` + stateless `/api/chat` | Art. 6(1)(b)/(f); PECR Reg 6(4) strictly necessary | Browser session |
| Behavioural Personalisation (`pb_visitor_trail_v1`) | Browser `sessionStorage` | Art. 6(1)(a) Consent + PECR Reg 6 | Session; purged immediately on withdrawal |
| Aggregate Telemetry (`ai_assistant_events`) | Supabase (`createKeyedSessionHash`) | Art. 6(1)(f) security & reliability | `retentionDays` (default 30d), enforced by `enforceAiDataRetention` |
| Human Handover (`inquiries`) | Supabase CRM | Art. 6(1)(b)/(f) | Per CRM retention schedule |

## 2. Hashed Telemetry Assessment
`session_hash` uses a daily server-side keyed HMAC-SHA256 (`CRON_SECRET` / `SUPABASE_SERVICE_ROLE_KEY`), preventing IPv4 rainbow-table reversal. Because a daily hash is still linkable within a single UTC day if combined with external logs, it is treated as **pseudonymised operational telemetry** subject to automated `retentionDays` deletion rather than unrestricted anonymous data.

## 3. Retention Enforcement Verification
Tested live against staging `ai_assistant_events`: a 40-day-old synthetic row was deleted (`count: 1`) using the `30`-day retention cutoff, and `enforceAiDataRetention` is wired into `/api/internal/cron/orchestrator`.
