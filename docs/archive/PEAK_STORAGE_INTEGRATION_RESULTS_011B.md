# PEAK STORAGE INTEGRATION RESULTS 011B

## 1. Staging Buckets Verified (`eppddahwzrfeavsyxobz`)
| Bucket | Public | Status |
| :--- | :---: | :--- |
| `product-media` | `true` | Active on staging |
| `brand-assets` | `true` | Active on staging |
| `documents` | `true` | Active on staging |
| `customer-documents` | `false` | Active on staging (private) |

## 2. Live Storage Security Probe Results
Executed directly against `eppddahwzrfeavsyxobz.supabase.co`:
1. **Anon Upload (`brand-assets`):** **Blocked** (`new row violates row-level security policy`).
2. **Service-Role Upload (`brand-assets`):** **Succeeded** (`merchandising/cd011b-probe-*.png`).
3. **Public HTTP GET:** **Succeeded** (`200 OK`).
4. **Anon Delete:** **Blocked / No-op** (`0` objects removed).
5. **Cleanup:** Probe object removed via `service_role`.

## 3. Blocked Storage Checks
- `storefront_media_assets` table metadata & `findMediaAssetUsages` DB-backed `409` deletion test are **Blocked** pending execution of migration `0024` on `eppddahwzrfeavsyxobz`. MIME/size validation (`validateMediaUpload`) and usage detection (`findMediaAssetUsages`) are verified in `merchandising-011.test.ts`.
