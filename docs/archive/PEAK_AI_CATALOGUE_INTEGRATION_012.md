# PEAK AI CATALOGUE INTEGRATION — CD-012

## 1. Unified AI + Authoritative Supabase Catalogue
- `/api/chat` (`src/app/api/chat/route.ts`) calls `getPublishedStorefrontProducts()`, now backed by the **31** published Supabase products in `eppddahwzrfeavsyxobz`.
- `StorefrontCatalogueContext` passes live Supabase products to `UnifiedBikeBuilder`, `TrailAssistantWidget`, and `VisitorBehaviorContext`.
- Unpublished (`draft`/`archived`) products are excluded by `.eq('status', 'published')`.
- External AI and research providers remain disabled (`TAVILY_API_KEY`, `SERPER_API_KEY`, `OPENAI_API_KEY` unset).
