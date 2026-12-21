# Peak Bikes — Warranty Management 004

**Document ID:** `PEAK_WARRANTY_MANAGEMENT_004`

- Implemented `bike_warranties` and `POST /api/account/bikes/[id]/warranties`.
- Customer-submitted records are strictly limited to `recorded` or `registration_submitted` status; only administrators via `PATCH /api/admin/bikes` (`customers:write`) can set `registration_verified` or `manufacturer_confirmed`.
- Warranty claims link directly to the existing `/account/support` Support Centre.
