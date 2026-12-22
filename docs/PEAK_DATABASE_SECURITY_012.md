# PEAK DATABASE SECURITY — CD-012

## 1. Live Staging RLS Verification (`eppddahwzrfeavsyxobz`)
- `anon` `SELECT` on `products`: returns **31** published rows only.
- `anon` `UPDATE` on `products` (`price_gbp = 1`): blocked by RLS (`0` rows updated; `price_gbp` remained `3999`).
- `ai_assistant_events`, `ai_security_events`, `ai_research_cache`, `ai_prompt_versions`: `anon` reads return `0` rows; `anon` writes fail RLS.
- `SUPABASE_SERVICE_ROLE_KEY` remains strictly server-side.
