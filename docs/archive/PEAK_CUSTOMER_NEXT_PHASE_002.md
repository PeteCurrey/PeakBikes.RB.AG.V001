# Peak Bikes — Next Phase Recommendation 002 (Scope of Creative Directive 003)

**Document ID:** `PEAK_CUSTOMER_NEXT_PHASE_002`  
**Programme:** Peak Bikes Customer Experience Platform

---

## 1. Recommended Scope of Creative Directive 003
With Customer Auth, Account Linking, Dashboard Overview, My Orders, Order Tracking, Profile & Privacy, and Address Book implemented in CD002, **Creative Directive 003** should deliver:

1. **Migration `0017` (Support Messaging, Customer Returns & Documents):**
   - `support_ticket_messages` table (with `is_internal_note` hidden from customer RLS).
   - `order_returns` customer-initiation fields (`customer_notes`, `initiated_by_type`).
   - Customer RLS for `support_tickets`, `support_ticket_messages`, `order_returns`, `order_return_items`, and `order_refunds`.
2. **Returns & Refunds (`/account/returns`):**
   - Eligible-item return request initiation (`status = 'requested'`), reason & notes, historical return and `order_refunds` tracking.
3. **Support Centre (`/account/support`, `/account/support/[id]`):**
   - Create general or order-linked support tickets, view ticket statuses, and two-way conversation thread with staff.
4. **Documents Centre (`/account/documents`):**
   - Unified view of private `order_documents` (invoices/receipts via 300s signed URLs) and `product_documents` (manuals/geometry charts for purchased products).
5. **Staging Bootstrap & E2E Two-Customer Verification:**
   - Execute `supabase/apply_all.sql` (`0001`–`0016`+) on staging `eppddahwzrfeavsyxobz` and run live two-customer IDOR/RLS integration tests + Playwright 1440×900 / 390×844 visual QA.
