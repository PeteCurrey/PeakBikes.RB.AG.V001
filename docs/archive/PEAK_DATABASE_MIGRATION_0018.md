# Peak Bikes — Database Migration 0018: Bike Ownership & Lifecycle

**Document ID:** `PEAK_DATABASE_MIGRATION_0018`  
**File:** `supabase/migrations/202612210018_bike_ownership_lifecycle.sql`  
**Staging Status:** **Applied & Verified Live** on `eppddahwzrfeavsyxobz`

## 1. Objects Introduced
- `public.customer_bikes` (with unique partial index `idx_customer_bikes_unique_serial` on `lower(trim(frame_serial_number))` where not rejected)
- `public.bike_ownership_history` (immutable ownership & verification audit trail)
- `public.bike_components` (preserves replacement history via `status` + `replaced_by_component_id`)
- `public.bike_warranties` (distinct status lifecycle separating customer-recorded from verified/manufacturer-confirmed)
- `public.bike_service_records` (customer-submitted vs documentation-provided vs admin/provider-verified)
- `public.maintenance_recommendations` (seeded with 5 `general_recommendation` baseline tasks)
- `public.bike_maintenance_tasks` (per-bike task scheduling and completion tracking)
- Extended `public.order_documents` (`bike_id`, `warranty_id`, `service_record_id`, `component_id`) and `public.support_tickets` (`bike_id`) without duplicating storage or support tables.

## 2. Security & RLS
- RLS enabled on all 7 new tables; `current_customer_id()` and `admin_has_permission('customers:read')` enforce strict customer isolation and admin RBAC.
