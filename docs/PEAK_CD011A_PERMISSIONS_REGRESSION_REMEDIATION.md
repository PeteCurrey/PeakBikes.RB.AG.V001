# PEAK CD011A — Permissions Regression Remediation
**File:** `src/lib/admin/__tests__/permissions.test.ts`  
**Status:** **Resolved (`112/112` unit tests passing)**

## 1. Root Cause
- `ADMIN_NAVIGATION` in `src/lib/admin/navigation.ts` legitimately includes the 8th section `'MERCHANDISING STUDIO'` (added in commit `b03d4af`, using `cms:read`, `merchandising:manage`, and `seo:read` permissions).
- `src/lib/admin/__tests__/permissions.test.ts:56` still asserted the older 7-section list without `'MERCHANDISING STUDIO'`.

## 2. Remediation
- Updated `permissions.test.ts` to assert all 8 sections (`OVERVIEW`, `COMMERCE`, `CUSTOMERS`, `MERCHANDISING STUDIO`, `WEBSITE`, `GROWTH`, `INTELLIGENCE`, `CONFIGURATION`) without weakening any RBAC or merchandising permissions.
