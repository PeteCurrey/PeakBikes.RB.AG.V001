# Peak Bikes — Bike Registration Implementation 004

**Document ID:** `PEAK_BIKE_REGISTRATION_IMPLEMENTATION_004`

## 1. Five-Step Registration Wizard (`BikesHubClient.tsx`)
1. **Identify:** Reconcile against authenticated Peak Bikes order history (`orders` + `order_items`) or select external purchase.
2. **Details:** Capture manufacturer, model, model year, category, frame serial number, size, colour, and primary bike flag.
3. **Verification:** Peak Bikes paid orders auto-reconcile to `verified`; external bikes enter `pending` and accept optional proof-of-purchase upload (`PDF`/`PNG`/`JPEG` up to 10MB).
4. **Components:** Optional initial component capture.
5. **Confirmation:** Generates `PB-BIKE-YYYYMMDD-XXXXXX`, initialises baseline maintenance tasks, and emits a customer notification.
- Duplicate active serial numbers return `409 duplicate_serial` without revealing another customer's identity.
