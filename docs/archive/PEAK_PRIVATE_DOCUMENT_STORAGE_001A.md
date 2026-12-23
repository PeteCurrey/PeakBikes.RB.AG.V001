# Peak Bikes — Private Customer Document Storage 001A

**Document ID:** `PEAK_PRIVATE_DOCUMENT_STORAGE_001A`  
**Files:** `supabase/migrations/202612210014_security_remediation_001a.sql` (Part B), `src/lib/storage/customer-documents.ts`, `src/app/api/admin/documents/route.ts`

---

## 1. Existing Storage Audit
Live inspection of the target Supabase Storage (`db.storage.listBuckets()`) confirmed three existing buckets:
- `product-media` (`public=true`)
- `documents` (`public=true`)
- `brand-assets` (`public=true`)

`src/app/api/admin/media/upload/route.ts` calls `db.storage.from(bucket).getPublicUrl(path)`, which is appropriate for public product manuals/geometry charts in `documents`, **but unsafe for private customer invoices, receipts, credit notes, or warranty certificates**.

## 2. Private Storage Architecture Implemented
1. **Private Bucket (`customer-documents`):** Provisioned in Migration `0014` with `public = false`, `10 MB` limit (`10485760` bytes), and `allowed_mime_types = ['application/pdf', 'image/png', 'image/jpeg']`.
2. **Metadata Registry (`public.order_documents`):** Tracks `order_id`, `customer_id`, `doc_type`, `storage_bucket`, `storage_path` (unique), `file_name`, `mime_type`, `file_size_bytes`, and `uploaded_by`, with RLS enabled (`Admin read order_documents` via `orders:read`).
3. **Storage RLS:** `storage.objects` policy restricts `customer-documents` reads to verified admins (`admin_has_permission('orders:read')`), with zero `anon` access. In Directive 002, customer ownership RLS (`customer_id = public.current_customer_id()`) will be added alongside `customers.auth_user_id`.
4. **Validation & Path Safety (`src/lib/storage/customer-documents.ts`):**
   - Enforces non-empty file, `<= 10 MB`, strict MIME allowlist (`application/pdf`, `image/png`, `image/jpeg`).
   - Strips directory prefixes and `..` traversal sequences (`buildPrivateDocumentPath()` scopes paths to `orders/<orderId>/<docType>/<ts>-<safeName>`).
   - `assertCustomerOwnsDocument()` blocks cross-customer access before signed URL generation.
5. **Short-Lived Signed URLs (`src/app/api/admin/documents/route.ts`):**
   - `GET /api/admin/documents?id=<uuid>` verifies `requireAdminSession('orders:read')`, generates a **300-second (5-minute)** signed URL via `createSignedUrl(doc.storage_path, 300)`, and sets `Cache-Control: private, no-store`. Never calls `getPublicUrl()`.
   - `POST /api/admin/documents` verifies `requireAdminSession('orders:fulfil')`, validates file + order existence, uploads via `service_role`, records `order_documents` (rolling back storage object on DB failure), and writes `audit_logs`.

## 3. Backwards Compatibility & Migration Guidance
- Existing public product manuals/geometry PDFs in the `documents` bucket remain untouched and continue working for `product_documents`.
- No existing customer invoices exist yet; all future customer invoices/receipts must be uploaded exclusively to `customer-documents` via `/api/admin/documents` (or server-side PDF generator) and never to `documents`.
