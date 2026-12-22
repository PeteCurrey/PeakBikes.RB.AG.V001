# PEAK CHATBOT OPERATIONAL ACCEPTANCE (014)

**Directive:** 014

---

## 1. Architecture & Live Catalogue Integration (`LOCALLY VERIFIED` / `LIVE VERIFIED`)

- **Core Components Reused:** `TrailAssistantWidget.tsx`, `/api/chat`, `src/lib/chatbot/engine.ts`, `security.ts`, `research.ts`, `compatibility.ts`, `builder.ts`, `UnifiedBikeBuilder.tsx`.
- **Live Catalogue Source:** `/api/chat` calls `getPublishedStorefrontProducts()`, which now queries `eppddahwzrfeavsyxobz` exclusively (no `products.js` silent fallback).
- **Capabilities Verified:**
  - Bike discovery by category, brand, price, and discipline.
  - Genuine catalogue product recommendations & side-by-side comparison.
  - Variant-level stock and pricing from Supabase (`stockCount` and `inStock`).
  - Bike Builder & Pit Crew compatibility checks (`COMPATIBLE`, `INCOMPATIBLE`, `UNVERIFIED`) backed by `ai_compatibility_rules` (`5` active rules verified live in Supabase).
  - Explicit customer confirmation dialog (`Review & Add to Basket` -> `Confirm & Add to Basket`) before adding items to the basket.
  - Saved builds persisted in `ai_bike_builds` with `customer_auth_user_id` RLS isolation.

---

## 2. External Provider & Security Controls (`LOCALLY VERIFIED` / `LIVE VERIFIED`)

- **AI Provider Mode:** `OPENAI_API_KEY`, `TAVILY_API_KEY`, and `SERPER_API_KEY` are **unset**. External research remains disabled (`disabled` / `provider_not_configured`), and the assistant operates as a **first-party deterministic catalogue assistant** without pretending to be generative AI.
- **Security Controls:** Prompt-injection detection, high-risk escalation, rate limiting, and `ai_security_events` / `ai_assistant_events` logging (`18` security events, `19` assistant events observed in `eppddahwzrfeavsyxobz`).
