# Peak Bikes — AI Pit Crew Readiness 004

**Document ID:** `PEAK_AI_PIT_CREW_READINESS_004`

- Extended `getCustomerPitCrewContext(customerId)` in `src/lib/customer/notifications.ts` to include `bikes: PitCrewBikeContext[]` (bike identity, verification/warranty status, active components, recent service dates, and overdue/upcoming maintenance counts).
- Strictly read-only and scoped to `customerId`; never exposes wholesale costs, internal notes, or other customers' data. No LLM or chatbot is implemented in CD004.
