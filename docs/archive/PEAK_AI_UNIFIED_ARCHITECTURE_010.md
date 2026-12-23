# PEAK AI UNIFIED ARCHITECTURE — CD-010

## 1. Unified Orchestration Layer
Peak Bikes' three AI capabilities—**Trail Assistant**, **AI Bike Builder**, and **AI Style Pit Crew**—share a single orchestration pipeline (`src/lib/chatbot/engine.ts`), a common catalogue service (`getPublishedStorefrontProducts`), structured compatibility verification (`src/lib/chatbot/compatibility.ts`), and unified security/privacy guardrails (`src/lib/chatbot/security.ts`).

```mermaid
flowchart TB
  UI["Storefront UI: TrailAssistantWidget + /builder Studio"] -->|"CookieConsent Gate"| API["POST /api/chat"]
  API --> Guard["Security Guardrails (Prompt Injection, Commercial, High-Risk)"]
  Guard --> Orch["Unified Orchestrator (engine.ts)"]
  Orch -->|"trail_assistant"| Cat["Published Catalogue & Policy Engine"]
  Orch -->|"bike_builder"| Builder["AI Bike Builder (builder.ts)"]
  Orch -->|"pit_crew"| Pit["AI Style Pit Crew + Gated Research"]
  Builder --> Compat["Compatibility Engine (compatibility.ts)"]
  Pit --> Compat
  Builder -->|"Explicit Confirmation Modal"| Cart["Existing CartContext -> /checkout"]
  Admin["Admin Store Settings (/admin/configuration/settings)"] -->|"RBAC settings:manage"| Rules["ai_compatibility_rules & store_settings"]
```
