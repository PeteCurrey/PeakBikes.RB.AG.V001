# PEAK DIRECTIVE 020 — ANALYTICS & ATTRIBUTION SPECIFICATION

## 1. Implemented Events (`src/lib/analytics/brand-events.ts`)

| Event | Trigger | Consent-Gated | PII-Free | Verified |
|---|---|---|---|---|
| `brand_landing_view` | `/brands/alkota` mount (`onceKey`) | Yes | Yes | Yes |
| `brand_cta_click` | Hero / section CTA click | Yes | Yes | Yes |
| `project01_cinematic_start` | Entering 2.5D experience | Yes | Yes | Yes |
| `project01_stage_view` | Stage transition (`onceKey`) | Yes | Yes | Yes |
| `project01_finish_select` | Glacier White / Naked Carbon switch | Yes | Yes | Yes |
| `project01_component_click` | Component card interaction | Yes | Yes | Yes |
| `project01_interest_submit` | Fired only after `res.ok && data.ok` | Yes | Yes | Yes |
| `brand_product_click` | Click-through to `/products/[slug]` (sets 30m `sessionStorage` attribution) | Yes | Yes | Yes |
| `brand_to_cart` | Fired in `CartContext.addToCart` when active brand attribution exists | Yes | Yes | Observed in Playwright |
| `brand_to_checkout` | Fired in `EmbeddedCheckoutClient` after `/api/checkout` succeeds with active attribution | Yes | Yes | Build verified |

## 2. Commercial Performance Attribution Model (Specification)

- **Direct Attribution:** Enquiries submitted via `Project01InterestForm` (`source = 'brand_alkota_project01'`, `leads.enquiry_type = 'custom_build'`) and orders whose session carried an active 30-minute `pb_brand_attribution` token into `brand_to_cart` → `brand_to_checkout`.
- **Assisted Influence:** Brand hub / Project 01 views within a session that later converts without a direct component click-through. Assisted sessions must be reported separately from direct attribution and never claimed as sole revenue driver.
- **Recommended Future BI View:** Extend existing `/admin/analytics/website` and `/admin/analytics/leads` queries rather than building a standalone analytics platform.
