# Peak Bikes — Bike Ownership Architecture 004

**Document ID:** `PEAK_BIKE_OWNERSHIP_ARCHITECTURE_004`

## 1. Navigation & Routes
- **Customer Dashboard (`My Ownership`):** `/account/bikes` (`BikesHubClient.tsx`), `/account/bikes/[id]` (`BikeDossierClient.tsx`).
- **Customer APIs:** `/api/account/bikes`, `/api/account/bikes/[id]`, `/api/account/bikes/[id]/components`, `/api/account/bikes/[id]/warranties`, `/api/account/bikes/[id]/services`, `/api/account/bikes/[id]/maintenance`.
- **Admin Platform (`Customers`):** `/admin/bikes` (`BikeOwnershipManager.tsx`) and `/api/admin/bikes`.

## 2. Reuse of Existing Infrastructure
- Reuses `customer-documents` private storage bucket and `order_documents` table for proof of purchase and service receipts.
- Reuses `customer_notifications` and `audit_logs`.
- Reuses `support_tickets` for warranty claim escalation.
