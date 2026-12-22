# Peak Bikes — Security Acceptance 006

**Document ID:** `PEAK_SECURITY_ACCEPTANCE_006`

- `/account/peak-club` and `/account` enforce `requireCustomerSession()` server-side and scope all queries strictly to `customer.id`.
- `/admin/analytics/customers` enforces `analytics:read` RBAC permission.
- Retention events are recorded strictly server-side; client requests cannot forge retention milestones or grant paid entitlements.
- No Stripe Billing, subscription checkout, or paid discount/shipping changes were introduced.
