# Peak Bikes — Admin Ownership Management 004

**Document ID:** `PEAK_ADMIN_OWNERSHIP_MANAGEMENT_004`

- Added `/admin/bikes` (`BikeOwnershipManager.tsx`), `/api/admin/bikes`, and navigation entry under `CUSTOMERS` (`customers:read` / `customers:write`).
- Supports searching by ownership reference, serial number, model, or customer email; verifying/rejecting/requesting info on bike registrations; updating warranty statuses; and verifying service records with immutable `audit_logs` and `customer_notifications`.
