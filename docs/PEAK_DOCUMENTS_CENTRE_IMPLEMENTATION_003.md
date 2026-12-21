# Peak Bikes — Documents Centre Implementation 003

**Document ID:** `PEAK_DOCUMENTS_CENTRE_IMPLEMENTATION_003`  
**Files:** `src/app/api/account/documents/route.ts`, `src/app/api/account/documents/[id]/route.ts`, `src/components/account/DocumentsCentreClient.tsx`, `src/app/(account)/account/(protected)/documents/page.tsx`

---

## 1. Secure Document Delivery
- Lists customer-owned private `order_documents` (invoices, receipts, credit notes, refund confirmations, return labels, warranty certificates, ownership/service records) alongside public `product_documents` for products the customer has purchased.
- Search by document title/filename/order/return reference and filter by category.
- Private document downloads invoke `GET /api/account/documents/[id]`, which enforces `requireCustomerSession()`, `assertCustomerOwnsDocument()`, `300s` signed URLs from `customer-documents`, and `Cache-Control: private, no-store`.
