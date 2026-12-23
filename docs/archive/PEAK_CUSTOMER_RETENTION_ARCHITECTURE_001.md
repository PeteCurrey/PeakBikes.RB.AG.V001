# Peak Bikes — Customer Retention Architecture & Analytics 001

**Document ID:** `PEAK_CUSTOMER_RETENTION_ARCHITECTURE_001`

---

## 1. Metrics Derivable Today vs Future Instrumentation
- **Derivable from Existing Schema (`0000`–`0018`):**
  - Free membership registrations (`customers` count), repeat purchase rate (`orders` per `customer_id`), revenue per customer (`reconcileExecutiveFinancials()`), bike registration adoption (`customer_bikes` / `customers`), maintenance completion rate (`bike_maintenance_tasks`), and service/return/support engagement.
- **Requires Future Instrumentation (`0019+`):**
  - Paid conversions, MRR, ARR, monthly churn, annual retention, trial-to-paid conversion, benefit utilisation (`membership_benefit_redemptions`), AI Pit Crew usage per member, and membership contribution margin.

## 2. Admin Membership Management Design
- Extend `/admin` under `CUSTOMERS` (`/admin/peak-club`) gated by `customers:read` and `settings:manage` / `orders:refund`.
- Admins view active/cancelled subscriptions, payment failure (`past_due`) states, benefit usage, and customer membership timelines.
- **Strict Control:** Admins cannot manually fabricate `active` paid billing states or alter Stripe payment amounts outside verified Stripe Billing webhooks and server-side actions logged to `audit_logs`.
