# PEAK AI CONSENT AND TRACKING AUDIT

## 1. PECR & Cookie Consent Implementation
- **Provider:** `src/context/CookieConsentContext.tsx` (`pb_cookie_consent_v1` in `localStorage`).
- **UI:** `src/components/legal/CookieConsentBanner.tsx` with **Accept All**, **Reject Non-Essential**, and **Manage Preferences** controls.
- **Default State:** `status: 'pending'`, `functional: false`, `analytics: false`, `aiPersonalisation: false`.

## 2. Tracking Gate Verification
- Before consent is granted (`aiPersonalisation === false`):
  - `VisitorBehaviorContext` does not write `pb_visitor_trail_v1` or `pb_chat_dismissed_nudges_v1`.
  - `proactiveNudge` always evaluates to `null`.
  - `getSnapshot()` returns `consentGranted: false`, `viewedProducts: []`, `recentPages: []`, `signals: []`.
  - `/api/chat` defensively strips `viewedProducts`, `recentSearches`, and `signals` whenever `consentGranted !== true`.
- On consent withdrawal:
  - `CookieConsentContext` immediately removes `pb_visitor_trail_v1` and `pb_chat_dismissed_nudges_v1` from `sessionStorage`.
