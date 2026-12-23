# PEAK AI STAGING ACCEPTANCE — CD-009

## Acceptance Decision
**B. STAGING ACCEPTED WITH RESTRICTIONS**

### Verified Controls
- Staging Supabase migrations `0022` and `0023` live on `eppddahwzrfeavsyxobz` with RLS verified across `anon`, `customer`, `read_only`, and `owner`.
- PECR cookie consent gate, immediate withdrawal purge, and AI Transparency disclosure verified.
- Prompt injection, SSRF/redirect/size-cap, commercial integrity, high-risk escalation, and retention purge verified.
- TypeScript (`0` errors), ESLint (`0` errors), 18/18 unit tests, and Playwright desktop/mobile/a11y tests verified.

### Restrictions Before Production
1. Keep `TAVILY_API_KEY`, `SERPER_API_KEY`, and `OPENAI_API_KEY` disabled until DPO/legal sign-off on subprocessor DPAs.
2. Run final production-mode `next build` in CI/Vercel with Google Fonts network access.
