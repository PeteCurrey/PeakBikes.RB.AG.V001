# Peak Bikes — Service & Maintenance Implementation 004

**Document ID:** `PEAK_SERVICE_MAINTENANCE_IMPLEMENTATION_004`

- **Service History:** `bike_service_records` + `POST /api/account/bikes/[id]/services` supports optional receipt upload into private `customer-documents` storage (`documentation_provided` vs `customer_submitted`), while administrative verification uses `admin_verified` / `approved_provider_verified`.
- **Maintenance Tracker:** `maintenance_recommendations` + `bike_maintenance_tasks` + `/api/account/bikes/[id]/maintenance` clearly distinguish `general_recommendation` from `manufacturer_guidance`, calculate `overdue`/`due_soon`/`upcoming` states, and reschedule `next_due_at` upon completion.
