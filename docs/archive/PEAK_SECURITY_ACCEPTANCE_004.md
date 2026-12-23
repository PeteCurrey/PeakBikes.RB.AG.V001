# Peak Bikes — Security Acceptance 004

**Document ID:** `PEAK_SECURITY_ACCEPTANCE_004`  
**Staging Project:** `eppddahwzrfeavsyxobz`

## 1. Live Two-Customer RLS Verification (`0018` Tables)
Executed directly against staging `eppddahwzrfeavsyxobz` using two independent authenticated customer JWTs (`8 / 8` passed):
- Customer B reads own `customer_bikes`: **PASS**
- Customer A cannot read Customer B's `customer_bikes`: **PASS**
- Customer A cannot read Customer B's `bike_ownership_history`: **PASS**
- Customer A cannot read Customer B's `bike_components`: **PASS**
- Customer A cannot read Customer B's `bike_warranties`: **PASS**
- Customer A cannot read Customer B's `bike_service_records`: **PASS**
- Customer A cannot read Customer B's `bike_maintenance_tasks`: **PASS**
- Customer A cannot mutate Customer B's `verification_status`: **PASS**

## 2. Live HTTP IDOR & Serial Uniqueness Verification
- `GET /api/account/bikes/[customerB_bikeId]` as Customer A returned `404`.
- `POST /api/account/bikes/[customerB_bikeId]/components` as Customer A returned `404`.
- Duplicate active frame serial number registration returned `409` (`duplicate_serial`) without leaking the owning customer's identity.
- Externally purchased bikes start as `pending` verification; only administrators (`customers:write`) can transition bikes to `verified`, warranties to `registration_verified` / `manufacturer_confirmed`, or service records to `admin_verified`.
