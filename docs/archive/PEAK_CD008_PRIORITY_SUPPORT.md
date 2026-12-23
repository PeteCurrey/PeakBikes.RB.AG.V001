# PEAK CD008 — Priority Support
**Classifier:** `classifyPrioritySupportTicket()` and `computeSlaMet()` in `src/lib/customer/benefits-rules.ts`

## Behaviour
- **Automatic Server-Side Classification:** When a customer with an active `priority_support` entitlement and active `plus` SLA config submits a ticket via `POST /api/account/support`, the ticket is tagged:
  - `membership_tier = 'plus'`
  - `is_priority_club = true`
  - `priority = 'high'` (or `'urgent'` if requested)
  - `sla_target_hours` from `support_sla_config` (default `12` hours).
- **Free Membership Preservation:** Peak Club Free customers retain full access to the Support Centre with `membership_tier = 'free'` and `sla_target_hours = 48`.
- **SLA Tracking:** On the first non-internal staff reply in `POST /api/admin/support`, `first_responded_at` and `sla_met` are recorded. `resolved_at` is recorded when status transitions to `resolved`.
