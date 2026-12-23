# Peak Bikes — Creative Directive 005: Peak Club & Customer Retention Ecosystem

**Document ID:** `PEAK_CREATIVE_DIRECTIVE_005`  
**Phase:** Research, Commercial Modelling, Customer Experience Design & Technical Architecture Discovery  
**Status:** Complete (No production changes, migrations, or billing activation performed)  
**Authoritative CD004/CD004A Baseline:** Migrations `0000`–`0018` deployed and verified on staging `eppddahwzrfeavsyxobz`; `75/75` unit tests, `0` TS errors, `87/87` production build pages, and `11/11` + `1/1` (`multi-bike-004a.spec.ts`) Playwright E2E acceptance verified.

---

## 1. Repository & Infrastructure Audit Findings

Inspection of the current Peak Bikes repository confirms strong reusable foundations for Peak Club:
1. **Customer Identity & Multi-Bike Ownership (`0016`–`0018`):** `customers` (`auth_user_id`, `email_verified_at`, `marketing_opt_in`), `customer_bikes` (unlimited 1-to-many per customer), `bike_components`, `bike_warranties`, `bike_service_records`, `bike_maintenance_tasks`, and `order_documents` (private `customer-documents` bucket).
2. **Stripe Webhook & Payment Ledger (`src/app/api/webhooks/payments/route.ts`, `src/lib/payments/stripe-webhook.ts`):** Official Stripe SDK signature verification (`stripe.webhooks.constructEvent()`), raw-body HMAC checks, and `webhook_events` idempotency ledger already exist for one-off orders. **Stripe Billing / Subscriptions is not yet activated** (`customer.subscription.*` / `invoice.*` events are not yet handled).
3. **Promotions, Marketing & Automations (`src/lib/admin/marketing.ts`, `0010`–`0011`):** `discounts` already supports `customer_segment` (`all`, `first_time`, `repeat`, `high_value`, `specific_customer`), `discount_redemptions`, `campaigns`, `automation_queue` (`claim_pending_automations()`), and `customer_consents`. Extending `customer_segment` to include `peak_club_plus` avoids building a second discount engine.
4. **Notifications & AI Pit Crew Readiness (`src/lib/customer/notifications.ts`):** `createCustomerNotification()` and `customer_notifications` handle server-driven in-dashboard alerts; `getCustomerPitCrewContext(customerId)` assembles customer-scoped order, return, support, document, and multi-bike context.
5. **BI & Financial Reconciliation (`src/lib/admin/analytics.ts`):** `reconcileExecutiveFinancials()` provides strict VAT-exclusive net revenue and gross margin definitions.

## 2. Executive Answer to the 10 Strategic Questions

1. **Should Peak Club launch?** **Yes — in two phases.** Launch **Peak Club Free** immediately as the default account layer (wrapping existing CD002–CD004A ownership tools), and launch **Peak Club Plus** only once server-side entitlements, UK DMCC 2024 subscription compliance, and at least 2–3 high-margin benefits (member pricing/shipping, AI Pit Crew v1, and priority support/workshop perks) are ready.
2. **What should be free?** Unlimited bike registration, digital ownership records, component history, warranty & document storage, service history, maintenance tracker, orders, returns, and standard support.
3. **What should be paid?** AI Pit Crew (bike-specific intelligent diagnostics & maintenance/compatibility assistant), commercial perks (5%–10% member pricing on selected consumables/parts, free UK express shipping above a lower threshold, early drops), priority workshop/support SLA, and partner servicing/community perks.
4. **What benefits do customers genuinely value?** UK riders pay for **tangible annual savings** (free shipping, parts discounts, workshop labour discounts) and **exclusive utility** (bike-specific AI Pit Crew troubleshooting & compatibility checks) — not generic newsletters.
5. **What should the premium subscription cost?** **£7.99/month** or **£79.00/year** (17.6% annual discount).
6. **Expected contribution per paying customer:** **£4.23/month** (63.6% contribution margin on £6.66 net ex-VAT) in the Base monthly scenario; **£39.30/year** on the £79/yr annual plan.
7. **Membership numbers for meaningful recurring revenue:** Break-even against £1,500–£2,500/mo fixed programme overhead requires **355–592 paying members**; **1,000–2,500 members** generates **£95.9k–£239.7k gross ARR** and **£50.8k–£127.0k annual contribution**.
8. **Deliverable immediately (CD006):** Free tier framing, `discounts` member-only pricing, free/threshold shipping rules, priority support routing, and Stripe Billing subscription/entitlement plumbing.
9. **Dependent on future AI Pit Crew development:** Conversational bike/component diagnostics, automated compatibility checks, and personalised service/upgrade recommendations.
10. **What to implement first?** (1) Peak Club Free identity & entitlement schema (`0019`), (2) Stripe Billing + UK DMCC compliance (`14`-day cooling-off + renewal reminders) + server-side `requirePeakClubPlus()`, (3) Commercial perks (member pricing & shipping) + priority support, then (4) AI Pit Crew gated on `peak_club_plus`.
