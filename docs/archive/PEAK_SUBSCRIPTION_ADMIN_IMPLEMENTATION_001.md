# Peak Bikes — Subscription Admin Implementation 001

**Document ID:** `PEAK_SUBSCRIPTION_ADMIN_IMPLEMENTATION_001`

- Added `/admin/peak-club` (`src/app/(admin)/admin/(protected)/peak-club/page.tsx`) and `/api/admin/peak-club` (`customers:read`).
- Reports Peak Club Free count, Active Monthly / Annual counts, Past Due / Scheduled Cancel counts, Gross MRR / ARR (annual normalised as `gross / 12`, never 12 transactions), Net MRR ex-VAT, and subscription lifecycle table.
