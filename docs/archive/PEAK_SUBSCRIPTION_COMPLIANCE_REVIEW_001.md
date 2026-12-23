# Peak Bikes — Subscription Compliance Review 001

**Document ID:** `PEAK_SUBSCRIPTION_COMPLIANCE_REVIEW_001`

- **Reviewed Against:** UK Digital Markets, Competition and Consumers Act 2024 (DMCCA Part 4 Chapter 2 — commencement 1 January 2027 per SI 2026/1365), Consumer Contracts Regulations 2013, Consumer Rights Act 2015, and UK 20% VAT rules.
- **Implemented & Verified:** Standalone pre-contract summary, explicit consent checkbox & timestamp (`pre_contract_accepted_at`), VAT-inclusive pricing disclosure (`£7.99/mo` & `£79.00/yr` with 20% VAT split), `cooling_off_ends_at` (+14 days), and frictionless online cancellation UI (`/account/peak-club/manage`).
- **Flagged for Specialist Legal/Tax Review:** Automated statutory renewal reminder emails (6-month / pre-renewal durable-medium notices), pro-rata refund policy during 14-day cooling-off cancellations, and formal UK VAT / Stripe Tax configuration before public launch.
