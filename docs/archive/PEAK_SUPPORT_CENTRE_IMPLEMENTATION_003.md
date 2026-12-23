# Peak Bikes — Support Centre Implementation 003

**Document ID:** `PEAK_SUPPORT_CENTRE_IMPLEMENTATION_003`  
**Files:** `src/app/api/account/support/route.ts`, `src/app/api/account/support/[id]/route.ts`, `src/app/api/admin/support/route.ts`, `src/components/account/SupportCentreClient.tsx`, `src/components/account/SupportTicketThread.tsx`, `src/components/admin/SupportManager.tsx`, `src/app/(account)/account/(protected)/support/page.tsx`, `src/app/(account)/account/(protected)/support/[id]/page.tsx`, `src/app/(admin)/admin/(protected)/support/page.tsx`

---

## 1. Customer & Admin Capabilities
- **Customer:** Create categorised tickets (`orders_delivery`, `returns_refunds`, `bike_components`, `warranty`, `technical_support`, `payments`, `general`), link owned `orderId`/`returnId` (verified server-side), upload private attachments, filter by status, and reply in `SupportTicketThread.tsx`.
- **Internal Note Isolation:** Both RLS (`is_internal_note = false`) and `/api/account/support/[id]` strictly exclude internal staff notes from customer views.
- **Admin:** `/admin/support` (`SupportManager.tsx`) lets staff with `leads:read`/`leads:write` filter tickets, update status, view full threads including internal notes, post customer replies (triggering `customer_notifications`), and record internal notes.
