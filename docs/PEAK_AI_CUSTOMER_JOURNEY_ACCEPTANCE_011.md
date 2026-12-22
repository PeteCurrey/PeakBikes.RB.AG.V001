# PEAK AI CUSTOMER JOURNEY ACCEPTANCE — CD-011

## 1. Verified E2E Journeys (`tests/e2e/ai-assistant.spec.ts` — 6 / 6 Passed)
- **Journey A (Anonymous Visitor, Tracking Rejected):** Rejects non-essential cookies, verifies `pb_visitor_trail_v1` is `null`, asks stock question on `/products/enduro-carbon-pro-29`, receives accurate catalogue answer.
- **Journey B (Personalised Visitor & Transparency):** Accepts consent, verifies `AI Assistant` badge, active page context (`On: Peak Enduro Carbon Pro 29`), and AI Transparency & Privacy Notice drawer.
- **Journey C/E/F (Prompt Injection, Discount Refusal & Safety Escalation):** Blocks prompt injection and discount fabrication; escalates cracked frame / brake failure to `Connect with a Human Specialist`.
- **Journey D (Bike Builder & Basket Integration):** Configures a £3,000 Size L trail build on `/builder`, opens `Confirm Bike Build Basket Addition`, and adds eligible items to `CartContext` via explicit confirmation.
- **Authenticated Build Persistence (`/api/builder/builds`):** Implemented with `requireCustomerSession()` and `customer_auth_user_id` scoping; pending live staging DB verification once `202612210024` is applied.
