# Peak Bikes — Peak Club Membership Strategy 001

**Document ID:** `PEAK_CLUB_MEMBERSHIP_STRATEGY_001`

---

## 1. Strategic Positioning
Peak Bikes already gives every customer a permanent digital garage (`customer_bikes`, components, warranties, servicing, maintenance, documents). **Peak Club** turns that utility into a branded retention flywheel:
- **Peak Club (Free):** Every registered customer automatically joins Peak Club Free. Zero paywall on core ownership records, multi-bike registration, or standard support. Maximises top-of-funnel bike registrations and first-party garage data.
- **Peak Club Plus (Paid — £7.99/mo or £79/yr):** Monetises active riders who buy components/consumables, service their bikes regularly, and want on-demand bike-specific intelligence (**AI Pit Crew**).

## 2. Benefit Matrix: Delivery Cost, Operational Requirements & Value

| Benefit | Tier | Customer Value | Est. Direct Cost / Member / Mo | Operational Requirement |
|---|---|---|---|---|
| Unlimited bike & component registry, warranties, service & maintenance logs | Free | High (locks in ownership data) | ~£0.02 (DB/storage) | Already built (CD002–CD004A) |
| **AI Pit Crew** (bike-specific troubleshooting, torque/service Q&A, compatibility) | Plus | Very High (unique differentiator) | £0.45 blended (45% MAU × fair-use cap) | Future AI Pit Crew service + `getCustomerPitCrewContext()` |
| **Member Pricing** (e.g., 5%–10% on consumables/accessories, excluding low-margin bikes) | Plus | High (easy to justify £79/yr) | £0.75 net margin impact (offset by repeat AOV) | Extend `discounts.customer_segment = 'peak_club_plus'` |
| **Priority Express Shipping** (free UK delivery on orders ≥£25 vs £50 standard) | Plus | High (2+ orders/yr pays for club) | £0.30 blended (utilisation-weighted) | Shipping method rule in checkout |
| **Priority Support & Workshop Booking** | Plus | Medium–High | £0.45 (triage SLA) | `support_tickets` priority boost + partner booking |
| **Workshop / Partner Servicing Discounts** (10% off labour at approved partners) | Plus | High for MTB/e-MTB riders | £0.10 admin (partner-funded margin share) | Partner workshop agreements required before launch |
| **Member Rides & Challenges** | Free / Plus | Medium (community retention) | £0.00–£0.20 (event coordination) | Event calendar & liability waivers |

> **Rule:** Never advertise partner workshop discounts or AI Pit Crew until the respective partner agreements or AI Pit Crew service are live.
