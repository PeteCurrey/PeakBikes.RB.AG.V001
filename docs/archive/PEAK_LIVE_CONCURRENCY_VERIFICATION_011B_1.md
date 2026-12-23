# PEAK LIVE CONCURRENCY VERIFICATION 011B-1

**Verification Method:** Live HTTP saves against `cms_pages` on `eppddahwzrfeavsyxobz`.

1. **Create page (`cd011b-conc-*`):** `201` → `row_version: 1`
2. **Session A save (`expectedRowVersion: 1`):** `201` → `row_version: 2`
3. **Session B stale save (`expectedRowVersion: 1`):** **`409 Conflict`** (`code: 'VERSION_CONFLICT'`) — newer Session A content preserved.
4. **Session B fresh save (`expectedRowVersion: 2`):** `201` → `row_version: 3`
