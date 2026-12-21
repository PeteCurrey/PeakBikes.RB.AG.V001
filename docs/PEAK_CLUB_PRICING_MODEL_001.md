# Peak Bikes — Peak Club Pricing Model 001

**Document ID:** `PEAK_CLUB_PRICING_MODEL_001`

---

## 1. Pricing & Fee Assumptions
- **UK Standard VAT:** 20% on B2C digital/club memberships (`Net ex-VAT = Gross / 1.20`).
- **Stripe UK Fees:** `1.5% + £0.20` (UK consumer card) + `0.7%` (Stripe Billing pay-as-you-go) = **`2.2% + £0.20`** per charge on VAT-inclusive gross.
- **Direct Delivery Cost Assumptions (utilisation-weighted per active member/month):**
  - **Conservative:** `£2.85/mo` (higher AI usage + heavy perk/shipping redemption + support), `6.5%` monthly churn (`15.4` mo lifetime), `£15` CAC.
  - **Base:** `£2.05/mo` (`£0.45` AI Pit Crew + `£0.75` member promo margin + `£0.30` shipping subsidy + `£0.55` priority support), `4.5%` monthly churn (`22.2` mo lifetime), `£12` CAC.
  - **Optimistic:** `£1.50/mo`, `3.0%` monthly churn (`33.3` mo lifetime), `£10` CAC.

## 2. Unit Economics Across 5 Price Points (Monthly Billing)

| Monthly Price (inc. VAT) | Net ex-VAT | Stripe Fee | Scenario | Direct Cost | Monthly Contribution | Contribution Margin | LTV | CAC Payback |
|---|---|---|---|---|---|---|---|---|
| **£4.99** | £4.16 | £0.31 | Conservative | £2.85 | **£1.00** | 24.0% | £15.36 | 15.0 mo |
| **£4.99** | £4.16 | £0.31 | Base | £2.05 | **£1.80** | 43.3% | £39.97 | 6.7 mo |
| **£4.99** | £4.16 | £0.31 | Optimistic | £1.50 | **£2.35** | 56.5% | £78.29 | 4.3 mo |
| **£7.99** *(Rec.)* | £6.66 | £0.38 | Conservative | £2.85 | **£3.43** | 51.6% | £52.81 | 4.4 mo |
| **£7.99** *(Rec.)* | £6.66 | £0.38 | **Base** | £2.05 | **£4.23** | **63.6%** | **£94.06** | **2.8 mo** |
| **£7.99** *(Rec.)* | £6.66 | £0.38 | Optimistic | £1.50 | **£4.78** | 71.8% | £159.42 | 2.1 mo |
| **£9.99** | £8.33 | £0.42 | Conservative | £2.85 | **£5.06** | 60.7% | £77.77 | 3.0 mo |
| **£9.99** | £8.33 | £0.42 | Base | £2.05 | **£5.86** | 70.3% | £130.12 | 2.0 mo |
| **£12.99** | £10.83 | £0.49 | Base | £2.05 | **£8.29** | 76.6% | £184.20 | 1.4 mo |
| **£14.99** | £12.49 | £0.53 | Base | £2.05 | **£9.91** | 79.3% | £220.26 | 1.2 mo |

## 3. Annual Plan Evaluation (`£79.00/yr` vs `£7.99/mo`)
- **Annual Discount:** `£79.00/yr` saves `£16.88` (~17.6% off `£95.88`), matching UK benchmarks (Halfords £54/yr, RCC £70/yr, British Cycling £82/yr).
- **Annual Unit Economics (Base):** Net ex-VAT `£65.83` − Stripe fee `£1.94` (1 annual charge vs 12 monthly charges saves `£2.62` in fixed `£0.20` fees) − annual direct cost `£24.60` = **`£39.30` annual contribution (`£3.27/mo`)** with upfront cash flow and lower involuntary churn.
