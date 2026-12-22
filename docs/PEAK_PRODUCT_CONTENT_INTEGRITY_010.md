# PEAK PRODUCT & CONTENT INTEGRITY 010

## 1. Live Catalogue Verification (`src/data/products.js`)

All 6 complete bicycles in the Peak Bikes storefront catalogue were audited field-by-field:

| Slug | Name | Category | Subcategory | Wheel Size | Travel | Frame | Price / RRP |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `enduro-carbon-pro-29` | Peak Enduro Carbon Pro 29 | Full Suspension | `full-suspension` | `29"` | `160mm` | Carbon | £3,999 / £4,499 |
| `summit-drive-e-mtb` | Peak Summit Drive e-MTB | Electric MTB | `electric` | `Mullet (29/27.5")` | `170mm` | Alloy | £6,499 / £6,999 |
| `trail-scout-hardtail-29` | Peak Trail Scout Hardtail 29 | Hardtail | `hardtail` | `29"` | `140mm` | Alloy | £1,399 / £1,699 |
| `gravity-dh-9-factory` | Peak Gravity DH-9 Factory | Full Suspension | `downhill` | `Mullet (29/27.5")` | `200mm` | Carbon | £5,299 / £5,799 |
| `peak-slopestyle-dj-26` | Peak Slopestyle DJ-26 Dirt Jump Bike | Hardtail | `dirt-jump` | `26"` | `100mm` | Alloy | £1,199 / £1,399 |
| `peak-junior-trail-24` | Peak Junior Trail 24" Youth Mountain Bike | Hardtail | `kids` | `24"` | `100mm` | Alloy | £699 / £799 |

## 2. Category-by-Category Integrity Sign-Off

### A. Mountain Bikes (`/bikes/mountain`)
- Featured bikes (`enduro-carbon-pro-29`, `gravity-dh-9-factory`, `trail-scout-hardtail-29`, `summit-drive-e-mtb`) match real catalogue SKUs, prices, travel (`140mm`, `160mm`, `170mm`, `200mm`), and wheel formats (`29"`, `Mullet`).
- Interactive *Shop by Suspension Type* tabs (`160mm`, `140mm`, `200mm`) compute live catalogue build counts dynamically.

### B. Electric Bikes (`/bikes/electric`)
- Audited the 4 telemetry cards (`85 Nm`, `720 Wh`, `170mm`, `Mullet`).
- Verified all four values exist verbatim in `Peak Summit Drive e-MTB` (`Specs.Motor: Shimano EP801, 250W, 85Nm peak torque, Custom Peak Tune`, `Specs.Battery: Peak Core 720Wh, removable down-tube battery`, `travel: 170mm`, `wheelSize: Mullet (29/27.5")`).
- Refactored `CategoryLandingView.tsx` so these cards read dynamically from the live `Electric MTB` catalogue item rather than static literals.

### C. Road & Gravel (`/bikes/road`, `/bikes/gravel`)
- Live catalogue has 0 published Road or Gravel SKUs.
- Both pages retain their editorial hubs, educational setup matrices, and transparent customer-facing availability notices without fabricated products or prices.
- `CategoryLandingView` will automatically render matching Road/Gravel SKUs if published in Supabase Admin.

### D. Kids' Bikes (`/bikes/kids`)
- Featured bikes scoped to `peak-junior-trail-24` (£699, `10.8 kg`, `SR Suntour XCR32 Air 100mm`, `Shimano MT200`).
- Removed ungrounded `Ages ~8–12` claim; `~130cm–150cm` is explicitly labelled as general rider height guidance.
