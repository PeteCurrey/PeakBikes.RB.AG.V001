# Peak Bikes — Creative Directive 003 Summary

**Document ID:** `PEAK_CREATIVE_DIRECTIVE_003`  
**Programme:** Peak Bikes Customer Experience Platform — Customer Services Expansion  
**Previous Accepted Phase:** Creative Directive 002C (`eppddahwzrfeavsyxobz` provisioned with `0000` + `0001`–`0016`)

---

## 1. Scope Implemented
- **Database Migration `0017`:** `supabase/migrations/202612210017_customer_services_expansion.sql` (staged locally and appended to `apply_all.sql` & `README.md`; **awaiting staging deployment**).
- **Returns & Refunds Centre:** `/account/returns`, `/account/returns/[id]`, `/api/account/returns`, `/api/account/returns/[id]`, and `PATCH /api/admin/returns`.
- **Customer Support Centre:** `/account/support`, `/account/support/[id]`, `/api/account/support`, `/api/account/support/[id]`, `GET`/`POST` extensions on `/api/admin/support`, and interactive `SupportManager.tsx` on `/admin/support`.
- **Documents Centre:** `/account/documents` and `/api/account/documents` (combining private `order_documents` via 300s signed URLs and purchased `product_documents`).
- **Notifications & AI Pit Crew Readiness:** `customer_notifications` table, `createCustomerNotification()` helper, `/api/account/notifications`, `getCustomerPitCrewContext()` read-only context assembler (`src/lib/customer/notifications.ts`), and `AI Pit Crew (Planned)` navigation slot in `AccountShell.tsx`.
