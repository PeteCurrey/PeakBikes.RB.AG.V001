# Peak Bikes — Customer Order Management & Tracking 002

**Document ID:** `PEAK_CUSTOMER_ORDER_MANAGEMENT_002`  
**Files:** `src/lib/customer/orders.ts`, `src/app/api/account/orders/route.ts`, `src/app/api/account/orders/[id]/route.ts`, `src/app/api/account/documents/[id]/route.ts`

---

## 1. Customer-Safe Order Projections
`getCustomerOrders()` and `getCustomerOrderDetail()` query `orders`, `order_items`, `order_fulfilments`, `order_fulfilment_items`, and `order_documents` strictly scoped by `.eq('customer_id', customer.id)`.
- **Excluded Internal Fields:** `order_items.unit_cost_gbp`, `product_variants.cost_price_gbp`, `order_payments.raw_payload`, supplier data, and admin internal notes are **never** selected or returned.
- **Pagination:** `/account/orders` and `GET /api/account/orders` paginate using `.range(from, to)` (default `pageSize = 10`, max `50`).

## 2. Real Fulfilment & Tracking Integration
- Displays real statuses from `orders.status`, `orders.payment_status`, and `order_fulfilments` (`carrier`, `tracking_number`, `tracking_url`, `estimated_delivery_at`, `dispatched_at`).
- When `order_fulfilments` is empty, the UI explicitly states that tracking has not yet been provided—no estimated dates or tracking numbers are ever fabricated.

## 3. Private Invoice & Document Access
- `GET /api/account/documents/[id]` verifies `requireCustomerSession()`, checks ownership via `assertCustomerOwnsDocument()`, and issues a 300-second signed URL from the private `customer-documents` bucket with `Cache-Control: private, no-store`.
