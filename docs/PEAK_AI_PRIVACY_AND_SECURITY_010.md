# PEAK AI PRIVACY AND SECURITY — CD-010

## 1. Preserved CD-009 Controls
- **PECR Consent Gate:** `CookieConsentContext` blocks non-essential tracking (`pb_visitor_trail_v1`) until explicit `aiPersonalisation` consent.
- **Security Guardrails:** Prompt injection, delimiter spoofing, cross-user data fishing, SSRF (`169.254.*`, CGNAT, IPv6, `redirect: 'error'`, 256 KB cap), and high-risk safety escalation apply uniformly across all three specialists.
- **Database Isolation (`202612210024_ai_unified_builder_pitcrew.sql`):**
  - `ai_bike_builds`: RLS restricts access strictly to `auth.uid() = customer_auth_user_id` (anonymous users and other customers have zero access).
  - `ai_compatibility_rules`: Managed solely by `settings:manage` admins via `/api/admin/settings/compatibility` with `audit_logs`; the AI cannot modify rules.
