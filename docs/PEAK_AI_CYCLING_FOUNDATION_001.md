# Peak Bikes — Future AI Cycling Platform Foundation (001)

**Document ID:** `PEAK_AI_CYCLING_FOUNDATION_001`  
**Programme:** Peak Bikes Customer Experience Platform — Creative Directive 001  
**Status:** Architectural Specification Only (**AI is NOT implemented in this directive**)

---

## 1. Strategic Objective

The Customer Dashboard (`PEAK_CUSTOMER_DASHBOARD_ARCHITECTURE_001`) and Data Model (`PEAK_CUSTOMER_DATA_MODEL_001`) are designed so that two flagship AI capabilities—**AI Bike Builder** and **AI Pit Crew**—can be layered onto the platform without schema rewrites or security redesigns.

---

## 2. AI Bike Builder Architecture

### 2.1 Core Capabilities
- **Conversational + Structured Configuration:** Translates rider goals (discipline, terrain, rider height/inseam, budget, weight target) into a concrete `customer_builds` record with `customer_build_items` mapped to real `products` and `product_variants`.
- **Deterministic Compatibility Engine (Non-LLM Truth Layer):** Compatibility must NEVER rely solely on LLM guessing. A deterministic TypeScript/Postgres rules engine validates structured `products.compatibility` and `products.specs` attributes before a build is marked `compatibility_status = 'valid'`.
- **Live Pricing & Inventory:** Queries `product_variants.price_gbp` and `inventory_levels.available_to_sell` at build time and before basket handoff.
- **Basket Integration:** One-click *"Add Build to Basket"* converts `customer_build_items` into validated cart line items for `/api/checkout`.

### 2.2 Required Catalogue Schema Readiness (Establish Early)
Currently `products.specs`, `products.geometry`, and `products.compatibility` (`0003`) are unvalidated `jsonb` blobs. Before AI Bike Builder launch, standardise typed JSON schemas (validated with `zod` in `/admin/products/[id]`):
- **Frames (`product_type = 'bicycle'` / `'component'`, `subtype = 'frame'`):** `bottom_bracket_standard` (e.g. `BSA68`, `T47`, `PF86`), `axle_standard` (`12x142mm`, `12x148mm Boost`), `brake_mount` (`flat_mount`, `post_mount`), `headset_standard`, `seatpost_diameter_mm`, `max_tyre_width_mm`, `wheel_size` (`700c`, `29"`, `27.5"`), `steerer_tube`.
- **Drivetrain / Wheelset / Fork Components:** Matching interface standards (`freehub_body`, `speed_count`, `chainline_mm`, `rotor_mount`, `offset_mm`, `travel_mm`).

---

## 3. AI Pit Crew Architecture

### 3.1 Core Capabilities
- **Customer-Specific Context Assembly:** Grounded strictly in the authenticated user's `customer_bikes`, `customer_garage_items`, `bike_maintenance_logs`, and recent `orders` (via `requireCustomerSession()`).
- **Verified Technical Knowledge Retrieval (RAG):** Technical manuals, torque specs, and geometry charts from `product_documents` + curated workshop guides indexed in Postgres using `pgvector` (`product_knowledge_chunks` table with `embedding vector(1536)`).
- **Intelligent Recommendations:** Suggests compatible upgrades, wear-and-tear consumables (chains, brake pads, tyres), and service intervals based on `customer_bikes.specs_json` and `bike_maintenance_logs`.

### 3.2 Future Database Tables (Post-Dashboard)
1. **`ai_conversations`**: `id`, `customer_id (FK -> customers)`, `assistant_type ('pit_crew' | 'bike_builder')`, `bike_id (nullable FK -> customer_bikes)`, `build_id (nullable FK -> customer_builds)`, `title`, `created_at`, `updated_at`.
2. **`ai_messages`**: `id`, `conversation_id (FK -> ai_conversations)`, `role ('user' | 'assistant' | 'tool')`, `content`, `tool_calls_json`, `citations_json`, `created_at`.
3. **`product_knowledge_chunks`** *(pgvector)*: `id`, `product_id (nullable FK)`, `document_id (nullable FK -> product_documents)`, `chunk_text`, `metadata jsonb`, `embedding vector(...)`.

---

## 4. AI Security, Tool Permissions & Guardrails

1. **Strict Customer Isolation:** Every AI tool call runs server-side within `requireCustomerSession()`. The AI runtime NEVER accepts a `customer_id` from client input and NEVER uses `service_role` to bypass RLS for reading customer records.
2. **Permission-Controlled Tool Tiers:**
   - **Tier 1 (Read-Only, Auto-Allowed):** `getMyBikes()`, `getMyGarage()`, `getOrderStatus()`, `searchCatalogue()`, `checkCompatibility()`, `searchKnowledgeBase()`.
   - **Tier 2 (Non-Financial Mutations, User-Initiated):** `saveBuildToMyBuilds()`, `addToSavedItems()`, `addMaintenanceLog()`, `addBuildToBasket()`.
   - **Tier 3 (Disallowed for Autonomous AI):** Direct payment capture, refund issuance, order cancellation, or GDPR erasure — these always require explicit user UI confirmation or human admin review.
3. **Zero Cost/Margin Leakage:** AI catalogue tools must read from public/customer-safe projections excluding `cost_price_gbp`, `unit_cost_gbp`, `supplier_products`, and internal `admin_users` notes.
4. **Prompt Injection & Grounding:** Product descriptions and customer notes passed into context are delimited as untrusted data; compatibility verdicts and prices are always re-verified deterministically on the server before display or checkout.
