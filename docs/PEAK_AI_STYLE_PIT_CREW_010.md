# PEAK AI STYLE PIT CREW — CD-010

## 1. Technical Specialist (`src/lib/chatbot/engine.ts`)
Accessible via the **Pit Crew** tab in `TrailAssistantWidget` or technical queries in `/api/chat`:
- **Adapts Depth:** Covers beginner, intermediate, and advanced perspectives (e.g., Shimano SLX vs XT, carbon vs alloy wheelsets, suspension sag/rebound/damper setup).
- **Build Context Continuity:** Reads `buildContext.baseBikeSlug` and `currentProduct` so customers do not have to repeat their bike or selected components.
- **Safety & Uncertainty Escalation:** Serious mechanical faults, frame cracks, brake failures, and unverified compatibility escalate directly to the human workshop handover form.
- **External Research:** Remains governed by CD-009 (`externalResearchEnabled`, domain allowlist, and disabled until provider DPAs/keys are approved).
