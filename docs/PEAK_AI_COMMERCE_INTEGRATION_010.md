# PEAK AI COMMERCE INTEGRATION — CD-010

## 1. Live Catalogue, Basket & Checkout Integrity
- **Pricing & Stock:** Retrieves live prices, promotional `rrp`, and `inStock` / `stockCount` from `StorefrontCatalogueContext` and `getPublishedStorefrontProducts()`.
- **No Unauthorised Commercial Actions:** Out-of-stock and `INCOMPATIBLE` items are blocked from basket addition; the AI cannot create discounts or mutate prices/orders.
- **Explicit Customer Confirmation:** Clicking **Review & Add to Basket** opens the `Confirm Bike Build Basket Addition` modal listing exact items, frame size, and prices. Only upon clicking **Confirm & Add to Basket** are items added via `CartContext.addToCart()`, preserving `/checkout` integrity.
