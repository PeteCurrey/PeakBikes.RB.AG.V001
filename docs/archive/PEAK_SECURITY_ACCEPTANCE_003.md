# Peak Bikes — Security Acceptance 003

**Document ID:** `PEAK_SECURITY_ACCEPTANCE_003`

---

## 1. Implemented Security Controls
- **Customer Isolation:** All `/api/account/returns*`, `/api/account/support*`, `/api/account/documents*`, and `/api/account/notifications*` routes enforce `requireCustomerSession()` and scope every query to `customer.id`.
- **Return & Refund Integrity:** Customers cannot approve returns, set `refund_amount_gbp`, or exceed `returnableQty`.
- **Internal Note Isolation:** `support_ticket_messages` RLS and `/api/account/support/[id]` enforce `is_internal_note = false`.
- **Attachment & Storage Security:** Uploads validated via `validateCustomerDocumentFile()` (PDF/PNG/JPEG, 10MB max, traversal-safe) into private `customer-documents` bucket.
- **Staging Verification Status:** **VERIFIED LIVE on `eppddahwzrfeavsyxobz`** — Migration `202612210017_customer_services_expansion` applied via `supabase_mcp`; RLS confirmed enabled on all 9 CD003 tables (`order_returns`, `order_return_items`, `order_return_events`, `order_return_attachments`, `order_refunds`, `support_tickets`, `support_ticket_messages`, `order_documents`, `customer_notifications`); live two-customer RLS & column-grant test passed `10/10` (internal staff notes hidden from customers, cross-customer reads/updates denied, `customer_notifications` column-level `update (is_read)` enforced); HTTP IDOR checks (`GET /api/account/support/[id]`, `GET /api/account/returns/[id]`) returned `404` for cross-customer IDs.
