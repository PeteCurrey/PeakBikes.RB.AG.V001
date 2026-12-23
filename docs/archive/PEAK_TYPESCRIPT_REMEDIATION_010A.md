# PEAK TYPESCRIPT REMEDIATION 010A

## 1. Errors Reported at Directive 010 Close

1. `src/app/api/chat/route.ts:172:5` — `TS2322`: `pageContext.currentProduct.id` was optional in `ChatRequestSchema` / `safeSnapshot` vs required in `ChatEngineSnapshot`.
2. `src/components/admin/ChatbotSettingsManager.tsx:120:13` — `TS2345`: `handleResetDefaults` passed a partial `ChatbotSettings` object missing `aiProvider`, `modelName`, `systemPromptVersion`, `systemPrompt`, etc.

## 2. Root Cause & Current Workspace Verification

Inspection of the current files showed:
- [src/lib/chatbot/engine.ts](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/lib/chatbot/engine.ts) (`lines 33–46`) defines `currentProduct.id?: string | number` as optional, matching `ChatRequestSchema`.
- [src/lib/chatbot/schema.ts](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/lib/chatbot/schema.ts) (`lines 51–69`) exports the full `DEFAULT_CHATBOT_SETTINGS` object with all required schema fields (`aiProvider`, `modelName`, `systemPromptVersion`, `systemPrompt`, `externalResearchEnabled`, `approvedResearchDomains`, `rateLimitPerMinute`, `retentionDays`, `escalationEmail`), and [src/components/admin/ChatbotSettingsManager.tsx](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/components/admin/ChatbotSettingsManager.tsx) imports it directly.
- Running `npx tsc --noEmit` now exits with **code 0 (0 errors)**.

## 3. Additional Production Test Remediation

- In [tests/e2e/editorial-commerce-010.spec.ts](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/tests/e2e/editorial-commerce-010.spec.ts), `page.waitForLoadState('networkidle')` timed out in production mode (`next start`) due to lazy-loaded remote images. Replaced with `page.goto(..., { waitUntil: 'load' })` + explicit `assertImagesLoaded(page)` (`naturalWidth > 0` check), preserving full image verification without `networkidle` hangs.
