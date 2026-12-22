# PEAK COMMERCE JOURNEY QA 010

## 1. End-to-End Customer Journeys Verified

| Journey | Path Verified | Outcome |
| :--- | :--- | :--- |
| **Mountain** | `/bikes` → `/bikes/mountain` → Suspension Tab (`Hardtail 140mm`) → `/bikes/full-suspension` → `/products/enduro-carbon-pro-29` | Passed |
| **Road** | `/bikes` → `/bikes/road` → Tarmac Matrix + Coming Soon Notice → `/bikes/all` or `/info/help` | Passed |
| **Gravel** | `/bikes` → `/bikes/gravel` → Mixed-Surface Matrix + Trail Hardtail alternative → `/bikes/hardtail` | Passed |
| **Electric** | `/bikes` → `/bikes/electric` → Verified e-MTB Spec Telemetry → `/bikes/all?category=Electric+MTB` | Passed |
| **Kids'** | `/bikes` → `/bikes/kids` → Youth Sizing & Progression → `/bikes/all?subcat=kids` (`Peak Junior Trail 24"`) | Passed |

## 2. `PlpPage.jsx` & Basket Interaction Checks

- `/bikes/all` (`bikesOnly={true}`): Displays `Showing 6 of 31 Products`; excludes Components, Clothing, Helmets, and Accessories; sidebar reads `FILTER BIKES`; category chips limited to `All`, `Full Suspension`, `Hardtail`, `Electric MTB`.
- `/bikes/all?subcat=kids`: Filters cleanly to `Peak Junior Trail 24" Youth Mountain Bike` (`Showing 1 of 31 Products`).
- `/bikes/full-suspension`: Preserves standalone subcategory PLP behaviour.
- Quick View modal: Opens from `/bikes` editorial showcase and closes on `Escape`.
- Basket drawer: `Add to Basket` adds item, opens `CartDrawer`, and supports quantity increment and item removal without error.
