# PEAK AI BUILDER RLS ACCEPTANCE — 013A

## 1. Live Staging RLS & RBAC Verification (`eppddahwzrfeavsyxobz`)
All checks executed directly against live Supabase Auth + PostgREST RLS (ephemeral test users and rows cleaned up after verification):

| Actor | Operation | Expected | Observed Result |
|---|---|---|---|
| `anon` | `SELECT ai_compatibility_rules` | Active rules only | **PASS** (`5` rows) |
| `anon` | `SELECT ai_bike_builds` / `ai_compatibility_events` | `0` rows | **PASS** (`0` rows each) |
| `anon` | `INSERT ai_compatibility_rules` | Blocked by RLS | **PASS** (`new row violates row-level security policy`) |
| Customer 1 (`c1`) | `INSERT` & `SELECT` own `ai_bike_builds` | Permitted | **PASS** (inserted & read `1` row) |
| Customer 2 (`c2`) | `SELECT` / `UPDATE` Customer 1's build | `0` rows | **PASS** (`0` rows read, `0` rows updated) |
| Customer 2 (`c2`) | `INSERT` build spoofing `c1` | Blocked by RLS | **PASS** (`new row violates row-level security policy`) |
| Admin (`read_only`) | `INSERT ai_compatibility_rules` | Blocked by RLS | **PASS** (`new row violates row-level security policy`) |
| Admin (`owner`) | `INSERT` inactive rule (`is_active=false`) & approve (`is_active=true`) | Permitted | **PASS** (`is_active=false` -> `is_active=true`) |
