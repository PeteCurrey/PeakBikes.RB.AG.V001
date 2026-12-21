# Peak Bikes — Returns & Refunds Implementation 003

**Document ID:** `PEAK_RETURNS_REFUNDS_IMPLEMENTATION_003`  
**Files:** `src/lib/customer/services.ts`, `src/app/api/account/returns/route.ts`, `src/app/api/account/returns/[id]/route.ts`, `src/app/api/admin/returns/route.ts`, `src/components/account/ReturnsCentreClient.tsx`, `src/app/(account)/account/(protected)/returns/page.tsx`, `src/app/(account)/account/(protected)/returns/[id]/page.tsx`

---

## 1. Key Business & Security Rules Implemented
- **Eligibility Enforcement:** Only `confirmed`, `partially_fulfilled`, or `fulfilled` paid orders with `returnableQty = qtyOrdered - qtyReturned - pendingReturnQty > 0` can initiate a return.
- **No Customer Financial Control:** Customer return creation always sets `status = 'submitted'` and `refund_amount_gbp = 0`. Only verified admins (`orders:refund`) can transition statuses (`isValidAdminReturnTransition()`) or create `order_refunds` records via `/api/admin/returns`.
- **Attachments & Notifications:** Optional photos/PDFs upload to the private `customer-documents` bucket (`order_return_attachments`), and status updates write `order_return_events`, `audit_logs`, and `customer_notifications`.
