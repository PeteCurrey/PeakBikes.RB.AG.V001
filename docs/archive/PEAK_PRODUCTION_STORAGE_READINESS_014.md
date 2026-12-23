# PEAK PRODUCTION STORAGE READINESS (014)

**Directive:** 014  
**Classification:** Read-Only Storage Assessment

---

## 1. Storage Bucket & Policy Verification (`DOCUMENTATION VERIFIED`)

From `PEAK_STORAGE_SECURITY_ACCEPTANCE_011B_1.md` against `eppddahwzrfeavsyxobz`:

| Bucket | Public/Private | Anon Read | Anon Write/Delete | Admin (`media:manage`) | Evidence |
|---|---|---|---|---|---|
| `product-media` | Public read | Allowed | Denied | Allowed | `DOCUMENTATION VERIFIED` |
| `brand-assets` | Public read | Allowed | Denied | Allowed | `DOCUMENTATION VERIFIED` |
| `documents` | Private | Denied | Denied | Authorised roles | `DOCUMENTATION VERIFIED` |
| `customer-documents` | Private | Denied | Denied | Authorised roles / owner | `DOCUMENTATION VERIFIED` |

---

## 2. Media Library & Deletion Safety (`DOCUMENTATION VERIFIED`)

- MIME type and file size validation enforced on upload endpoints.
- In-use asset deletion protection prevents deleting media referenced by active storefront pages or collections.
- Direct `storage.objects` policies enforce authenticated/authorised write restrictions so public read access does not grant upload, overwrite, or delete permissions.

---

## 3. Environment Note (`LIVE VERIFIED`)

- Because `eppddahwzrfeavsyxobz` is currently the sole Supabase project, these Storage policies are already live on `eppddahwzrfeavsyxobz`.
- If a separate production Supabase project is provisioned later, all four buckets and their `storage.objects` RLS policies must be verified there before cutover.
