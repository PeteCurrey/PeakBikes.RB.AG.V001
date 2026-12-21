# Peak Bikes — Customer Lifecycle Strategy 001

**Document ID:** `PEAK_CUSTOMER_LIFECYCLE_STRATEGY_001`

---

## 1. 12-Stage Customer Lifecycle Framework
1. Account creation → 2. First purchase → 3. Bike registration (`customer_bikes`) → 4. Ownership verification → 5. Component upgrades (`bike_components`) → 6. Maintenance engagement (`bike_maintenance_tasks`) → 7. Service history (`bike_service_records`) → 8. Repeat purchasing → 9. Peak Club Free (automatic) → 10. Peak Club Plus conversion → 11. Community participation → 12. Reactivation (`automation_queue`).

## 2. Event-Based Engagement Rules (Non-Intrusive & Consent-Gated)

| Event Trigger | Channel | Frequency Limit | Consent Required |
|---|---|---|---|
| New bike registered | In-dashboard notification (`customer_notifications`) | 1 per bike | Service/account (no marketing opt-in required) |
| Bike ownership verified | In-dashboard + transactional email | 1 per verification | Transactional |
| New component recorded | In-dashboard subtle compatibility/maintenance tip | Max 1 / 7 days | Service reminders (`customer_consents`) |
| Maintenance approaching / overdue | In-dashboard + email digest | Max 1 / 14 days per bike | `service_reminders` consent |
| Warranty approaching expiry (30d) | In-dashboard + email | 1 per warranty | Transactional / `service_reminders` |
| Service completed | In-dashboard | 1 per record | Transactional |
| Compatible product / member drop | Email / onsite banner | Max 2 / month | `marketing_email` opt-in required |
| Subscription renewal approaching | Email (mandatory UK DMCC reminder notice) | Statutory schedule | Statutory contract notice |
