# Peak Bikes — Peak Club Implementation Roadmap 001

**Document ID:** `PEAK_CLUB_IMPLEMENTATION_ROADMAP_001`

---

## Prioritised Sequence (Ranked by Commercial Value, Delivery Cost & Complexity)

1. **Phase 1 — Peak Club Free Framing & Retention Analytics (Low Complexity, Immediate):**
   - Brand existing CD002–CD004A ownership tools as **Peak Club Free** inside `/account/club` preview; add retention & garage adoption metrics to `/admin/analytics/customers`.
2. **Phase 2 — Subscription Infrastructure & UK DMCC Compliance (CD006 — Medium Complexity, High Foundation Value):**
   - Migration `0019` (`membership_plans`, `customer_subscriptions`, `subscription_events`), Stripe Billing Checkout + Customer Portal + webhook handlers (`customer.subscription.*`, `invoice.paid`, `invoice.payment_failed`), `requirePeakClubPlus()`, and UK DMCC 14-day cooling-off + renewal reminder jobs.
3. **Phase 3 — Immediate Paid Commercial & Support Perks (Low–Medium Complexity, High Immediate Value):**
   - Extend `discounts` (`customer_segment = 'peak_club_plus'`), lower UK free-shipping threshold for members, and priority triage flag on `support_tickets`.
4. **Phase 4 — AI Pit Crew v1 (CD007 — High Complexity, Very High Differentiation):**
   - Gate conversational bike-specific diagnostics, maintenance Q&A, and component compatibility checks on `requirePeakClubPlus()`, powered by `getCustomerPitCrewContext(customerId)` and fair-use rate limits.
5. **Phase 5 — Partner Workshop & Community Events (Operational Dependency):**
   - Launch only after formal partner workshop agreements and event liability waivers are in place.
