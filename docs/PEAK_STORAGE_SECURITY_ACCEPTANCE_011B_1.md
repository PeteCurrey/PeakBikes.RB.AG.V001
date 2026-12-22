# PEAK STORAGE SECURITY ACCEPTANCE 011B-1

**Verification Method:** Direct Supabase Storage API probes against all 4 staging buckets on `eppddahwzrfeavsyxobz` (all probe objects deleted after test).

| Bucket | Public? | `anon` Upload | Customer Upload | `catalogue_manager` Upload | Public URL GET | Customer Delete | `catalogue_manager` Delete |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `product-media` | Yes | Blocked | Blocked | **Allowed** | `200` | `0` (blocked) | **1 (allowed)** |
| `brand-assets` | Yes | Blocked | Blocked | **Allowed** | `200` | `0` (blocked) | **1 (allowed)** |
| `documents` | Yes | Blocked | Blocked | *(service_role)* Allowed | `200` | — | — |
| `customer-documents` | **No** | Blocked | Blocked | *(service_role)* Allowed | **`400` (blocked)** | — | — |
