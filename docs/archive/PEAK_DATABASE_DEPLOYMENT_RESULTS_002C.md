# Peak Bikes — Database Deployment Results 002C

**Document ID:** `PEAK_DATABASE_DEPLOYMENT_RESULTS_002C`  
**Target Staging Project:** `eppddahwzrfeavsyxobz`

---

## 1. Applied Migration History (`list_migrations` Verified)
All `17` entries (`0000_base_schema` + `202612210001`–`202612210016`) are recorded in `eppddahwzrfeavsyxobz`:
- `20261221132127` `0000_base_schema`
- `20261221132152`–`20261221132555` `202612210001` through `202612210015`
- `20261221132827` `202612210016_customer_dashboard_foundation`

## 2. Live Database Counts & Objects Verified
- **Public Tables (`information_schema.tables`):** **`67` tables** created cleanly.
- **Storage Buckets (`storage.buckets`):** `brand-assets (public=true)`, `customer-documents (public=false, 10MB, application/pdf, image/png, image/jpeg)`, `documents (public=true)`, `product-media (public=true)`.
- **Customer RLS Enabled (`pg_class.relrowsecurity`):** `true` on `customers`, `customer_addresses`, `orders`, `order_items`, `order_fulfilments`, `order_fulfilment_items`, `order_documents`, `customer_consents`, `customer_privacy_requests`.
