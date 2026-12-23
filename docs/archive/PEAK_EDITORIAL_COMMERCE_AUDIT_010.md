# PEAK EDITORIAL COMMERCE AUDIT 010

## 1. Prioritised Findings & Resolutions

| Priority | Area | Finding | Resolution |
| :--- | :--- | :--- | :--- |
| **P0** | Media / Visuals | `https://images.unsplash.com/photo-1558981852-426c349336fa` failed to load (`naturalWidth === 0`) across e-MTB product and editorial cards. | Replaced across `src/data/products.js`, `src/data/bikes-editorial.ts`, `src/data/mega-menu.ts`, and `src/data/promos.js` with verified trail/MTB imagery. |
| **P0** | Media / Category Fit | Visual QA showed `/bikes/kids` and `/bikes/gravel` hero images rendering an adult road-racing peloton, and `/bikes/electric` rendering a single-speed commuter bike. | Updated `electric` hero to `/images/login/rider-trail.jpg`, `gravel` hero to `photo-1544191696-102dbdaeeaa0`, and `kids` hero to `photo-1576435728678-68d0fbf94e91`. |
| **P0** | Mobile Layout | `document.documentElement.scrollWidth > window.innerWidth` on `390×844` due to decorative blur element in `ExploreNavigation` (`right: 618px`) and tight header action spacing. | Added `overflow-x: clip` to `html` in `src/index.css` and `providers.tsx`; tightened mobile header icon spacing in `Header.jsx`. |
| **P1** | Product Integrity | `/bikes/electric` telemetry values were hardcoded instead of reading from the live e-MTB product; `/bikes/kids` featured the `26"` Dirt Jump bike and ungrounded age range (`8–12 yrs`). | Bound `/bikes/electric` telemetry to `catalogueBikes` `specs`; scoped `/bikes/kids` featured bikes to `peak-junior-trail-24` and labelled `~130cm–150cm` as general sizing guidance. |
| **P1** | Empty Category UX | `/bikes/road` and `/bikes/gravel` notices referenced internal "workshop curation" and "unconfirmed inventory". | Rewrote notices in clear customer-facing language ("Coming Soon · Road/Gravel Collection") with direct links to in-stock bikes and workshop advice. |
| **P1** | `/bikes/all` PLP | `PlpPage.jsx` showed `Filter Mountain Bikes` and non-bike department chips (`Components`, `Clothing`, `Helmets`, `Accessories`) on `/bikes/all`. | Scoped chips to `['All', 'Full Suspension', 'Hardtail', 'Electric MTB']` and heading to `Filter Bikes` when `bikesOnly` is true. |
| **P1** | Build / Client Boundary | `providers.tsx` imported `DEFAULT_CHATBOT_SETTINGS` from `src/lib/chatbot/settings.ts` (which imports `fs` and `next/headers`), breaking Turbopack client bundling. | Extracted client-safe Zod schema and defaults into `src/lib/chatbot/schema.ts`. |
| **P2** | ESLint | `ExploreNavigation.tsx` and `Header.jsx` triggered `react-hooks/set-state-in-effect`. | Replaced synchronous `setState` in `useEffect` with `handleClose` callback (`ExploreNavigation.tsx`) and `exploreOpenPath === pathname` (`Header.jsx`). |
| **P2** | Accessibility | `QuickViewModal.jsx` lacked an `Escape` key handler. | Added `keydown` `Escape` listener in `QuickViewModal.jsx`. |
