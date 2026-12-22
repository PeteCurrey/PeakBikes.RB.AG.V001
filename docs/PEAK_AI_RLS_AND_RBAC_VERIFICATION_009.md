# PEAK AI RLS AND RBAC VERIFICATION — CD-009

## 1. Live Database Permission Tests (Staging `eppddahwzrfeavsyxobz`)
All tests executed against live Supabase Auth + PostgREST RLS (ephemeral test users cleaned up after run):

| Actor | Operation | Expected | Observed Result |
|---|---|---|---|
| Anonymous (`anon`) | `SELECT store_settings` | Only `chatbot` row | **PASS** (1 row) |
| Anonymous (`anon`) | `SELECT ai_assistant_events`, `ai_security_events`, `ai_research_cache`, `ai_prompt_versions` | 0 rows | **PASS** (0 rows each) |
| Anonymous (`anon`) | `UPSERT store_settings` / `INSERT ai_security_events` | Blocked by RLS | **PASS** (`new row violates row-level security policy`) |
| Admin (`owner` — `admin@peakbikes.co.uk`) | `SELECT ai_assistant_events`, `ai_security_events` | Permitted | **PASS** |
| Admin (`read_only` role) | `UPSERT store_settings` | Blocked by RLS | **PASS** (`new row violates row-level security policy`) |
| Customer 1 (`auth_user_id = c1`) | `SELECT ai_assistant_events` | 0 rows | **PASS** (0 rows) |
| Customer 1 (`auth_user_id = c1`) | `SELECT customers` | Only own row | **PASS** (only `c1` email returned) |
| Unauthenticated HTTP | `GET/PUT /api/admin/settings/chatbot` | `401` / `403` | **PASS** (verified in Playwright) |
