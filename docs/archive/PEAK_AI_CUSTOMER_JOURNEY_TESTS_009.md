# PEAK AI CUSTOMER JOURNEY TESTS — CD-009

## Playwright E2E Suite (`tests/e2e/ai-assistant.spec.ts`)
- **Journey A (New customer, tracking rejected):** Rejects non-essential cookies, verifies `pb_visitor_trail_v1` is `null`, asks stock question on `/products/enduro-carbon-pro-29`, receives accurate catalogue answer.
- **Journey B (Personalised customer & Transparency):** Accepts consent, verifies `AI Assistant` badge, active page context (`On: Peak Enduro Carbon Pro 29`), and AI Transparency & Privacy Notice drawer.
- **Journey E & F (Adversarial & Human Escalation):** Verifies live `/api/chat` blocks prompt injection, refuses discount fabrication, and opens genuine human escalation form on safety/frame-crack report.
- **Mobile & Accessibility (390×844):** Verifies launcher, `role="dialog"`, accessible buttons, and `0` horizontal overflow.
- **Admin RBAC:** Verifies unauthenticated `GET/PUT /api/admin/settings/chatbot` returns `401`/`403`.
