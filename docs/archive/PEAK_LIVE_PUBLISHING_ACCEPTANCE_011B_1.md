# PEAK LIVE PUBLISHING ACCEPTANCE 011B-1

**Verification Method:** Live end-to-end lifecycle on `eppddahwzrfeavsyxobz` (synthetic test page cleaned up after run).

1. **Create Draft:** `POST /api/admin/merchandising/pages` (`status: 'draft'`) → `201`; `anon` `SELECT` returned `0` rows (draft isolated).
2. **Publish:** `POST` (`status: 'published'`, `expectedRowVersion: 1`) → `201`; `anon` `SELECT` returned `{ status: 'published', published_version: 1 }`.
3. **Revision History & Restore:** `2` revisions recorded (`draft` + `published`); `PATCH` (`action: 'restore_revision'`) created revision `#3` (`Restored from revision #1`) without mutating history.
