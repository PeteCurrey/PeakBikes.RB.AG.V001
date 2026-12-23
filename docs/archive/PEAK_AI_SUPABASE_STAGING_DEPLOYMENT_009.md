# PEAK AI SUPABASE STAGING DEPLOYMENT — CD-009

## 1. Target Environment Verification
- **Target Project Ref:** `eppddahwzrfeavsyxobz` (`https://eppddahwzrfeavsyxobz.supabase.co`)
- **Environment:** Confirmed **STAGING** (per `PEAK_STAGING_DEPLOYMENT_001B.md`; production was not touched).
- **Migrations Verified Present on Staging:**
  - `202612210022_store_settings_chatbot.sql` (`public.store_settings`)
  - `202612210023_ai_assistant_governance.sql` (`public.ai_assistant_events`, `public.ai_security_events`, `public.ai_research_cache`, `public.ai_prompt_versions`)

## 2. Live Schema & RLS Verification
Verified directly against `https://eppddahwzrfeavsyxobz.supabase.co` via `@supabase/supabase-js`:
- `store_settings`: Exists, RLS enabled, seeded with `chatbot` key.
- `ai_assistant_events`, `ai_security_events`, `ai_research_cache`, `ai_prompt_versions`: All exist with RLS enabled.
