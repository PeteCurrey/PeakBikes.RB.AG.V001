# Peak Bikes — Database Migration 0017

**Document ID:** `PEAK_DATABASE_MIGRATION_0017`  
**Migration File:** `supabase/migrations/202612210017_customer_services_expansion.sql`  
**Status:** **Staged Locally (Appended to `apply_all.sql`); Pending Staging Deployment to `eppddahwzrfeavsyxobz`**

---

## 1. Schema Extensions (Strictly Additive)
1. **Returns & Refunds:**
   - Extended `order_returns` status constraint to support `requested`, `submitted`, `under_review`, `approved`, `rejected`, `awaiting_return`, `return_in_transit`, `received`, `inspection`, `refund_processing`, `refunded`, `closed`.
   - Added `customer_id`, `customer_notes`, `return_instructions`, `return_carrier`, `return_tracking_number`, `initiated_by_type`, `updated_at`.
   - Added `order_return_events` (immutable timeline) and `order_return_attachments` (10MB cap, `customer-documents` private bucket).
2. **Support Centre:**
   - Extended `support_tickets` with `category` (`orders_delivery`, `returns_refunds`, `bike_components`, `warranty`, `technical_support`, `payments`, `general`), `return_id`, `description`, and `in_progress` status.
   - Added `support_ticket_messages` with `is_internal_note` flag.
3. **Documents Centre & Notifications:**
   - Extended `order_documents` (`order_id` nullable, expanded `doc_type` categories, `return_id`, `title`).
   - Added `customer_notifications` with column-level `UPDATE (is_read)` grant for `authenticated`.
4. **Customer RLS:**
   - Enabled RLS and added `current_customer_id()` policies on `order_returns`, `order_return_items`, `order_refunds`, `order_return_events`, `order_return_attachments`, `support_tickets`, `support_ticket_messages` (`is_internal_note = false`), and `customer_notifications`.
