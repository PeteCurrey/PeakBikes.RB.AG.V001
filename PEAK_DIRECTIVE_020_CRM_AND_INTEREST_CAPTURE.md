# PEAK DIRECTIVE 020 — CRM & INTEREST CAPTURE VERIFICATION

## 1. Architecture & Enhancements

- **Endpoint:** `POST /api/inquiries` (`src/app/api/inquiries/route.ts`)
- **Form:** `Project01InterestForm.tsx` (`src/components/brands/Project01InterestForm.tsx`)
- **Admin Destinations:** `/admin/enquiries` (`inquiries` table) and `/admin/leads` (`leads` table)

### Enhancements Made
- Added email format validation (`400` on invalid email).
- Added 5-minute duplicate submission guard on `(email, subject)` returning `{ ok: true, deduplicated: true, inquiryId }`.
- Added structured brand metadata support (`source: 'brand_alkota_project01'`, `sourceBrand`, `project`, `sourcePage`, `enquiryType: 'custom_build'`, `marketingConsent`).
- Preserved `link_unverified_enquiry_customer` RPC (never auto-opts customers into marketing; never overwrites existing verified PII).
- Returned `{ ok: true, inquiryId, leadNumber }` for traceability.

## 2. Observed Verification Evidence

1. **Invalid email rejection:** `POST /api/inquiries` with `email: "not-an-email"` returned HTTP `400`.
2. **Valid pre-production interest submission:**
   - Response: `{"ok":true,"inquiryId":"2d8ac9fc-6389-47a5-98c3-b6ff433aa7d4","leadNumber":"LD-023237"}`
   - Verified in Supabase `inquiries` table: `{"id":"2d8ac9fc-6389-47a5-98c3-b6ff433aa7d4","source":"brand_alkota_project01","status":"new","customer_id":"7fad7ed0-f2b9-4f2f-8a94-1bae1f0d3498"}`
   - Synthetic test rows (`leads`, `inquiries`, `customers`) were deleted immediately after verification to keep production data clean.
3. **Abuse & Privacy:** Honeypot `website_hp` and IP sliding-window rate limit (`5 req / 10 min`) preserved; no PII emitted in `brand-events.ts` analytics.
