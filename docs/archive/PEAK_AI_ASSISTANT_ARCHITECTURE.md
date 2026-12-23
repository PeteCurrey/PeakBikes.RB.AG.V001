# PEAK AI ASSISTANT ARCHITECTURE

## 1. System Overview
The Peak Bikes AI Shopping Assistant is a context-aware, privacy-gated customer experience platform integrated directly into the Next.js App Router storefront and the Supabase-backed Commerce Admin.

```mermaid
flowchart LR
  User["Storefront Visitor / Customer"] --> Consent["CookieConsentContext (PECR Gate)"]
  Consent -->|"aiPersonalisation = true"| Tracker["VisitorBehaviorContext (Session Trail)"]
  Consent -->|"aiPersonalisation = false"| Widget["TrailAssistantWidget (Essential Mode)"]
  Tracker --> Widget
  Widget -->|"POST /api/chat"| Guardrails["Security Guardrails (src/lib/chatbot/security.ts)"]
  Guardrails --> Engine["AI Engine (src/lib/chatbot/engine.ts)"]
  Engine --> Catalogue["Supabase Published Catalogue"]
  Engine --> Research["Controlled Research Engine (src/lib/chatbot/research.ts)"]
  Engine -->|"Optional LLM Polish"| LLM["Server-Side LLM Provider (Env Key)"]
  Engine -->|"Aggregate Telemetry (No PII)"| Telemetry["ai_assistant_events / ai_security_events"]
  Widget -->|"Human Handover"| Inquiries["POST /api/inquiries -> Support & CRM"]
  Admin["Admin Store Settings (/admin/configuration/settings)"] -->|"PUT /api/admin/settings/chatbot"| StoreSettings["public.store_settings"]
```

## 2. Core Components
- **Storefront Consent Gate:** `src/context/CookieConsentContext.tsx` and `src/components/legal/CookieConsentBanner.tsx`
- **Behavioural Tracker:** `src/context/VisitorBehaviorContext.tsx`
- **Chat Widget UI:** `src/components/chat/TrailAssistantWidget.tsx`
- **Chat API & Telemetry:** `src/app/api/chat/route.ts` and `src/app/api/chat/feedback/route.ts`
- **Core Intelligence Engine:** `src/lib/chatbot/engine.ts`
- **Security Guardrails:** `src/lib/chatbot/security.ts`
- **External Research Engine:** `src/lib/chatbot/research.ts`
- **Settings & Schema:** `src/lib/chatbot/schema.ts` and `src/lib/chatbot/settings.ts`
- **Admin Control Panel:** `src/app/(admin)/admin/(protected)/configuration/settings/page.tsx` and `src/components/admin/ChatbotSettingsManager.tsx`

## 3. Database Changes
- `supabase/migrations/202612210022_store_settings_chatbot.sql` — `public.store_settings` with RLS.
- `supabase/migrations/202612210023_ai_assistant_governance.sql` — `public.ai_assistant_events`, `public.ai_security_events`, `public.ai_research_cache`, `public.ai_prompt_versions` with admin-only RLS.
