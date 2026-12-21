# Peak Bikes — Peak Club Customer Experience 001

**Document ID:** `PEAK_CLUB_CUSTOMER_EXPERIENCE_001`

---

## 1. Integration Inside Existing Dashboard (`AccountShell`)
- No separate portal or second auth system. Peak Club lives at `/account/club` inside the existing Avorria Nocturne `(account)` shell under **MY ACCOUNT** / **PEAK CLUB**.
- **Peak Club Overview (`/account/club`):**
  - Current tier badge (`Peak Club Free` vs `Peak Club Plus`), status, and renewal date.
  - Interactive benefit cards showing immediate eligibility (e.g., Free Garage active, Member Pricing status, Express Shipping threshold, AI Pit Crew eligibility).
  - Clean upgrade flow (Monthly `£7.99/mo` vs Annual `£79.00/yr` toggle with clear UK DMCC pre-contract summary: renewal cadence, exact price inc. VAT, 14-day cooling-off right, and one-click cancellation).
  - Subscription management: billing history (invoices), payment method update (Stripe Customer Portal), and prominent **Cancel Membership** button without dark patterns.
- **Desktop (`1440×900`) & Mobile (`390×844`) Layout:** 2-column benefit comparison + sticky plan summary on desktop; single-column stacked cards with full-width 44px+ touch targets on mobile.
