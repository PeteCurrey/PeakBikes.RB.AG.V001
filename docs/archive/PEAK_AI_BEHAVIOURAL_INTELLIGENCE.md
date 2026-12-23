# PEAK AI BEHAVIOURAL INTELLIGENCE

## 1. Purpose
Provide relevant, non-intrusive shopping assistance based on the visitor's active storefront context while strictly respecting UK GDPR and PECR consent rules.

## 2. Tracked Signals (Consent-Gated)
All behavioural tracking in `src/context/VisitorBehaviorContext.tsx` is **disabled by default** until the visitor grants `aiPersonalisation` consent via `CookieConsentBanner`:
- **Active Page Context:** Route type (`home`, `plp`, `pdp`, `brands`, `info`, `checkout`, `account`), current product, category, or info topic.
- **Session Navigation Trail:** Last 12 visited pages (`pb_visitor_trail_v1` in `sessionStorage`, purged immediately on consent withdrawal).
- **Viewed Products & Hesitation:** Up to 8 recently viewed products and repeat-view counts (`product_hesitation`).
- **Scroll & Dwell Signals:** Time on page, max scroll depth (`deep_scroll`), and scroll-direction reversals (`scanning_details`).
- **Basket Signals:** Basket count, subtotal, and proximity to the £50 free UK delivery threshold (`near_free_shipping`, `abandoned_basket_session`).

## 3. Prohibited Practices
- No browser fingerprinting or cross-site tracking.
- No inference of health, disability, financial vulnerability, or protected characteristics.
- No merging of anonymous session context with authenticated customer records.
- No countdown timers, artificial scarcity, or high-pressure purchase nudges.
