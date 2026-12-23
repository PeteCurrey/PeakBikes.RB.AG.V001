# PEAK REVISION RECOVERY RESULTS 011A

## 1. Revision Integrity
- Every save/publish on `cms_pages` appends an immutable snapshot to `cms_page_revisions` (`revision_number`, `title`, `status`, `change_summary`, `content_json`, `saved_by`, `created_at`).
- `PATCH /api/admin/merchandising/pages` (`action: 'restore_revision'`) requires `cms:publish`, restores the snapshot onto `cms_pages` as `status = 'draft'`, **creates a new revision** (`Restored from revision #N`) rather than mutating history, and logs `merchandising.revision_restored` to `admin_audit_logs`.

## 2. Recovery Runbook (Accidental Publication or Content Loss)
1. **Immediate Unpublish / Rollback:** Open `/admin/merchandising/revisions`, locate the last known-good revision, click **Restore** (creates a new `draft` without altering live history), inspect via **Draft Preview**, then click **Publish Live**.
2. **Failed Publication:** Because `cms_pages` updates only after schema validation and optimistic concurrency checks pass, failed saves leave the existing `published` row untouched.
