# Peak Bikes: Claude Code handover

Goal: turn this repo into a finished, premium UK bike shop: a retailer and a specialist workshop, as equals. Keep the existing Next.js 16, Supabase and Stripe architecture. Do not rebuild it from scratch.

Audited at commit `b2b4f58`, 23 December 2026. Line numbers refer to that commit.

## The product decision

Retail and workshop launch together and carry equal weight. The workshop is never a footer link, an afterthought or a contact form.

- Shop and Workshop have equal places in the header, the home page and the design system.
- "Book a service" is visible on every storefront page, on desktop and mobile.
- The two halves are joined: a customer can buy a part and have it fitted in one basket.
- Neither half launches until both pass their gates.

## How to work

- Work through the phases in order. One branch and one pull request per phase. Stop at the end of each phase for Pete's approval.
- Read the code, not the reports. Everything in `docs/` and the root `PEAK_*.md` files is history and often wrong. This file wins.
- This is Next.js 16. Follow `AGENTS.md` and check `node_modules/next/dist/docs/` before using an API from memory.
- Write no new report files. Put evidence in the pull request description.
- Never claim something works without proof: command output, a test result, a screenshot, or a curl response from the deployed preview.

## Hard rules

1. **No invented facts.** No made-up statistics, reviews, prices, stock, phone numbers, certifications or supplier relationships. If a fact is missing, leave the element out and list it under "Needs Pete".
2. **No hardcoded fallback data.** If a feed or query fails, show an honest unavailable state.
3. **Do not touch production data.** Use a separate Supabase project or branch and Stripe test keys. Never run seeds or migrations against project `eppddahwzrfeavsyxobz` without Pete's explicit yes.
4. **Do not enable live payments.** `STRIPE_LIVE_PAYMENTS_ENABLED` stays off until Pete turns it on.
5. **Do not publish the 31 demo products.** They are seed data, not stock.
6. **No unlicensed images.** Use only images Pete confirms he owns or has dealer rights to.
7. **Keep what is sound:** row-level security, admin roles and MFA, `reserve_order_stock`, webhook signature checks and leases, server-side pricing.

## Phase 0: make the repo safe to work in

- Ask Pete to make the GitHub repo private. Then scan the full git history for secrets, and report any finding without printing its value.
- Set up a staging Supabase project from `supabase/migrations`. Confirm that a clean run succeeds. Use Stripe test keys in local and preview.
- Move all `PEAK_*.md` files and `docs/` reports to `docs/archive/`. Remove `avorria-cinematic-sites copy.skill` from the repo.
- Rewrite `README.md`. It still describes a Vite app with a 3D drinks can.
- Delete the old app: `src/App.jsx`, `src/main.jsx`, `index.html`, `vite.config.js`, and the `react-router-dom`, `vite` and `@vitejs/plugin-react` packages.
- Delete unused files after confirming nothing imports them: `CinematicBikeScroll.tsx`, `ScrubHero.tsx`, `MegaMenu.jsx`, `MobileDrawer.jsx`, `LifestyleCardLockup.jsx`, `ProductSlider.jsx`, `PromoLockup.jsx`, `ui/Button.jsx`, `data/promos.js`, `lib/supabase.ts`. `ProductSlider.jsx` may be worth reusing in Phase 4.
- Fix the 39 lint errors and the two failing cases in `tests/unit/ai-assistant.test.mjs` (they expect demo products that no longer exist; use fixtures).
- Add `npm test` and `npm run typecheck` scripts, and a GitHub Actions workflow running lint, typecheck, tests and build.

**Done when:** CI is green on a clean clone, and no local or preview environment points at production.

## Phase 1: make buying safe

### Checkout, `src/app/api/checkout/route.ts`

- [ ] Line 467: change `ui_mode: 'embedded'` to `'embedded_page'`. Stripe removed the old value in API 2026-03-25 and the installed SDK pins 2026-12-16. TypeScript does not catch this because the type accepts any string. Confirm that the installed `@stripe/react-stripe-js` works with it. Check the subscription checkout too.
- [ ] Wrap session creation in error handling. On failure, release stock and any discount hold, cancel the order, and return a clear error.
- [ ] Fix retries. `EmbeddedCheckoutClient.tsx` keeps one idempotency key for the page's life, so a retry returns the old order with no client secret. Resume a valid session, or create a fresh order with a new key when the basket or details change.
- [ ] If Stripe is not configured, refuse before creating an order or reserving stock.
- [ ] Stop the guest upsert on `customers` from overwriting an existing name and phone. Guests may create a record, never edit one. Keep the guest's details on the order.
- [ ] Add durable rate limiting (shared store, not the in-memory `ipBuckets` maps). Apply it to checkout, chat, bookings and inquiries.
- [ ] Recalculate `vat_total_gbp` after a discount code.
- [ ] Check the result of the `order_items` insert. Never continue to payment without order lines.
- [ ] Replace the order number made from the last six digits of the clock with a database sequence.
- [ ] Set the Stripe session expiry and the stock hold so they agree. Today the hold is 15 minutes, but `vercel.json` releases expired holds once a day. Run the release every few minutes, or release expired holds inside `reserve_order_stock`.

### Basket and product options

- [ ] `resolveProductVariant` in `src/lib/storefront/cart-utils.ts` returns the first in-stock variant when the chosen size has no match. It must return no match, and the UI must block the add. Test: choosing XL must never add a Small.
- [ ] Build size and colour options from the product's real variants in `PdpPage.jsx` and `QuickViewModal.jsx`. Remove the hardcoded S/M/L/XL. Show the bike height guide on bikes only.
- [ ] Disable sold-out options. Show the selected variant's price, SKU and stock. Remove the invented `PK-{id}9027` SKU.
- [ ] Cap quantity at available stock.
- [ ] Checkout summary: use `item.price`, not `item.product.price`. Show delivery as its own line. An empty basket must not show a £4.99 total.
- [ ] Handle zero-rated VAT items. The summary assumes 20% on everything.

### Email

- [ ] Build real sending through Resend. No sending code exists today; the routes only check whether a key is present.
- [ ] Send for orders: confirmation, ready to collect, dispatch, refund.
- [ ] Send for bookings: received, confirmed, reminder, estimate to approve, awaiting parts, ready to collect.
- [ ] Send for enquiries: received. Alert staff to every new order, booking and enquiry.
- [ ] Send order emails from the webhook after payment is confirmed. Send every email once per event.
- [ ] Make `NewsletterBanner.jsx` save the address with consent and double opt-in, or remove it.

**Done when:** an automated Stripe test-mode run passes for success, declined card, 3D Secure, abandoned session, retry, discount code, last item in stock, and full and partial refund. Stock, VAT and emails are correct each time. A workshop booking and a mobile booking also pass from request to confirmation, with emails received.

## Phase 2: make every claim true

Remove first; restore only with evidence from Pete.

- [ ] 0% APR and the 12, 24 and 36 month finance offer: `InfoPage.jsx`, `CartDrawer.jsx`, `HomePage.jsx`, `ExploreNavigation.tsx`, `mega-menu.ts`, `bikes-editorial.ts`, chat quick replies, legal pages.
- [ ] Novuna, PayPal and Klarna mentions. Only Stripe is integrated.
- [ ] "Save up to 42%" Cycle to Work claims, unless a scheme account exists.
- [ ] "42-point Cytech" inspection, "Cytech-certified mechanics", price match, five-year frame warranty, "DPD Pro", next-day delivery.
- [ ] `0800 123 4567` and the `peakbikes.com` email addresses. Use one confirmed phone number and one domain.
- [ ] Company number, VAT number, registered office and trading name in `src/config/legal.ts`. Do not launch with "Pending owner verification".
- [ ] "AI" labels on the assistant and builder. They are rule-based. Either describe them honestly or connect a real model with catalogue grounding, cost limits and a human handoff.
- [ ] Builder badge: do not show "Compatible — Verified" for an empty build.
- [ ] Brands: publish only those with an open trade account (see Suppliers). Hide the brand pages, menu links, builder options and filters for the rest.
- [ ] Social links: real URLs or remove. "New Season 2027": keep only if true.
- [ ] Write the six blank pages: `/info/delivery`, `/returns`, `/sizing`, `/warranty`, `/about`, `/contact`. Redirect to the matching legal page where that is enough. Unknown `/info/*` pages must return 404.

**Done when:** a list of every remaining factual claim, with its source, is approved by Pete. Finance, terms and privacy wording should also be checked by a qualified adviser.

## Phase 3: one premium design system

Direction: a confident specialist retailer. Large photography, calm layout, precise product information. The hero and `/services` set the standard. Shop and workshop pages share one system and one level of finish.

- [ ] One light storefront theme with dark used only for deliberate feature sections. Finance, help and checkout are currently near-black.
- [ ] Put colours in Tailwind tokens. There are about 1,560 raw hex values in 19 shades across components. Retire the duplicate `pb-*`, `av-*` and `rb-*` names. Note that `pb-orange` is actually green.
- [ ] ALKOTA orange stays on ALKOTA pages. Remove it from the mobile workshop navigation.
- [ ] Work Sans 200 for large hero lines only. Use 400 to 600 for product names, prices, filters, forms and buttons. No text under 12px.
- [ ] Fix contrast. `/mobile-bike-shop/book` has an ivory heading on an off-white page. Check its sibling booking and workshop pages. Target WCAG 2.2 AA.
- [ ] Desktop header: Shop categories and Workshop both visible at the top level, a permanent "Book a service" button, a proper search field, wishlist, account and basket. Workshop is currently the last item in a hidden menu. Keep the full-screen menu for mobile, with subcategories.
- [ ] Build a wishlist page. The heart icon currently goes to `/bikes`.
- [ ] Shorten the home page. It is about 13,000px tall on a phone. Order: hero with two equal actions (Shop bikes and parts; Book the workshop), shop categories, workshop services with prices and next available slot, featured products, "Fit it for me", mobile service, brands, newsletter. Hide any section with no real content.
- [ ] Replace wrong images in `src/data/media.ts`: Kids' Cycling uses a motocross racer, Electric Mountain Bikes uses the van, Road & Gravel uses a Santa Cruz brand image, and Maxxis uses an off-road vehicle tyre.
- [ ] Keep "concept visualisation" labels until real van and workshop photography exists.
- [ ] Respect reduced-motion settings. Keep animation off product and checkout pages.

**Done when:** Pete approves screenshots at 390, 768 and 1440px of home, category, product, basket, checkout, services, booking and brand pages.

## Phase 4: build both halves, then join them

Run 4A and 4B side by side. Start 4C when both work on staging.

### 4A. The shop

- [ ] Extend the CSV importer (`src/lib/admin/csv.ts`). It has no brand, barcode, image, weight or shipping class columns. Match on barcode or supplier SKU, never on name.
- [ ] Extend `supplier_products` with supplier stock level, stock timestamp, lead time, trade cost, RRP and barcode. Build one adapter per supplier behind a common interface. Start with file import; add live feeds where a supplier offers one.
- [ ] Keep own stock and supplier stock separate. Show "In stock in Chesterfield", "Available to order, usually X days" or "Unavailable". Never add supplier stock to `inventory_levels`.
- [ ] If a supplier feed is stale or fails, show availability as unconfirmed. Do not show the last known number as live.
- [ ] Raise a draft purchase order when a customer buys a supplier-stock item.
- [ ] Required per product: barcode or MPN, brand, variants, cost, RRP, price, shipping class, licensed images, specification. Refuse to publish without them.
- [ ] Move category, filter, sort, search and paging to the server. `(storefront)/layout.tsx` loads every product into every page. This will be slow, and Supabase returns 1,000 rows by default, so products will silently vanish.
- [ ] Build filters from real data for each category and keep them in the URL.
- [ ] Fix "Newest First" (it subtracts ID strings), breadcrumbs (always "Mountain Bikes") and related items (always the first four products).
- [ ] Product page: zoomable gallery, key specs, geometry, delivery estimate, click and collect, back-in-stock alert, size help, genuine reviews only.
- [ ] Delivery rules for bikes, e-bikes and batteries, plus Highlands, islands and Northern Ireland. Confirm the £50 free delivery threshold with Pete.
- [ ] Checkout: billing address, address lookup, click and collect, Apple Pay and Google Pay.

### 4B. The workshop

- [ ] Load Pete's price list from `data/workshop-price-list.csv` (129 rows). Follow "Workshop price list" below. Show price, time, what is included and what is extra on every service.
- [ ] A symptom route for people who do not know the service name: "gears slipping", "brakes squealing", "creaking". Use `symptoms_or_reasons`.
- [ ] Real availability from opening hours, mechanics, job duration and closures. Confirm instantly when a slot is free. Fall back to a request only for jobs that need assessment.
- [ ] Booking in under two minutes on a phone. No account needed. Build the photo upload: `photo_paths` exists in the database but the form has no upload.
- [ ] Job card for staff, which does not exist today: check-in condition and photos, assigned mechanic, labour, parts used, notes and time. Parts used must reduce the same stock the shop sells from.
- [ ] Add job stages: checked in, assessing, awaiting approval, awaiting parts, in progress, quality check, ready to collect, collected. The current list stops at pending, confirmed, in progress, completed, cancelled and rescheduled.
- [ ] Online approval of extra work: itemised labour and parts with photos, approve or decline per line, with a record of who approved and when. Nothing extra is done without it.
- [ ] Customer job page by secure link: current stage, estimate, photos, message the workshop, pay the balance.
- [ ] On completion, write to `bike_service_records` and create the next service reminder, with consent.
- [ ] Staff view for one day: jobs by mechanic, drop-offs, collections, parts being waited on, mobile visits by postcode.
- [ ] Mobile bookings: travel time between visits, access notes, and a rule for jobs that must go to the workshop.

### 4C. Join them: "Fit it for me"

- [ ] On fitting-eligible products, offer "Add fitting" with price, time and next slot. Map products to services by category, with overrides in admin.
- [ ] One basket and one payment for part plus fitting. Hold the part and the slot together, and release both together if payment fails or expires.
- [ ] Schedule fitting only after a supplier-stock part is due to arrive.
- [ ] Bikes: choose delivery, or collection with a set-up appointment.
- [ ] Customer bike garage: service history, fitted parts, and suggested parts and services based on recorded facts only.
- [ ] Workshop pages link to the parts used; product pages link to the matching service.
- [ ] If a customer cancels fitting but keeps the part, or returns the part after booking, handle the refund and slot correctly.

**Done when:** on staging, a customer can buy a part, buy a bike, book a service, approve extra work, and buy a part with fitting. Staff can process each one in admin. Stock, slots, money and emails agree every time.

## Phase 5: search, speed and launch

- [ ] Unique title, description, canonical and H1 on every indexable page. 41 sitemap pages use the default title. The home hero has no H1.
- [ ] One canonical host. Pages currently mix `www.peakbikes.co.uk` and `peakbikes.co.uk`.
- [ ] Real 404s for unknown products, categories and info pages.
- [ ] Sitemap: leave out noindex brand pages and empty categories. Noindex empty categories until stocked. Disallow `/admin`, `/account`, `/checkout` and `/api` in robots.
- [ ] Local search: a page per main service with price and booking, consistent name, address and phone, and genuine area information. Do not mass-produce town pages.
- [ ] Wire up the existing `buildProductJsonLd` helper. Add breadcrumb, organisation and shop schema. No ratings without real reviews.
- [ ] Remove `images.unoptimized` from `next.config.mjs`. Use `next/image`, and AVIF or WebP. Delete the 2.5 MB PNGs. The home page loaded about 7.3 MB of images.
- [ ] Cache public pages. The storefront layout is `force-dynamic`, so every visit queries the database.
- [ ] Add a content security policy and standard security headers. Test them against Stripe and Supabase.
- [ ] Add `error.tsx` pages, loading states, error monitoring and uptime checks.
- [ ] Analytics after consent only. No GA4 code exists today, despite the environment variable.
- [ ] Block indexing of preview and `vercel.app` addresses.
- [ ] Confirm that `NEXT_PUBLIC_SITE_URL` points at a domain this project serves. Stripe returns customers there after payment.

**Targets on a mid-range phone:** LCP under 2.5s, INP under 200ms, CLS under 0.1, home page images under 1 MB on first load.

**Launch gate:** all phases approved, a live £1 order and refund completed by Pete, a real workshop booking run from request to collection, backups restored once as a test, and legal details complete.

## Workshop price list

Source: `data/workshop-price-list.csv`, supplied by Pete on 23 December 2026, with the decisions below applied. He delegated those decisions; he can change any of them in admin.

**Loading it**

- The CSV is a seed. After loading, admin is the source of truth. Never hardcode a price in a component.
- Load to staging first. Map `price_confirmed` to `is_price_confirmed`. It is `no` only on hidden rows. Going live is still Pete's call at the launch gate.
- The current schema does not fit. `service_plans.tier_code` allows only four tiers, one per channel, and the new list has 10 paid packages plus a free check. Write a migration that replaces that limit and retires the old Essential, Performance, Complete and Premium Overhaul plans.
- `service_catalog` needs new fields: price type (`fixed`, `from`, `free`, `hourly`), minimum and maximum minutes, booking mode, and the product type the job fits.
- Add categories for packages, builds and upgrades, cleaning and protection, and inspections.

**Booking modes**

| Mode | Behaviour |
| --- | --- |
| `instant` | Fixed or free price. Customer picks a live slot and is confirmed |
| `assessment_first` | "From" price. Customer books an assessment, then approves a written estimate |
| `hidden_duplicate` | Same job as `duplicate_of`. Do not show. Keep the name as a search term for the main service |
| `hidden_until_capability_confirmed` | Do not show until Pete confirms tools, training and manufacturer access. Covers full fork and shock services, motor and electrical work, and bike fitting |
| `staff_only` | Hourly labour for estimates. Never sold directly |

**Rules**

- Reserve slots on `max_minutes`, plus handover time set in admin.
- Show "Parts extra" beside every price unless Pete says otherwise. Every price shown is the full price the customer pays, including any VAT.
- Lead the booking page with packages. Individual jobs come second, by symptom and category.
- Limit free health checks per day in admin, so they do not fill paid slots. Start at three a day.
- Do not charge twice for overlapping work. Apply the free fitting rule below.
- Offer the pair price when a customer picks two single jobs of the same type.
- `fits_product_type` drives "Fit it for me". Map each value to real shop categories. When a tyre is bought, offer single or pair by quantity.
- E-bike packages: ask for make and motor system, and accept only systems on an admin list.

### Decisions made

1. **Prices.** Standard £99, Performance £149, Premium Strip & Rebuild £275. Everything else is as Pete supplied.
2. **VAT.** Prices are final, whatever the VAT position. Show no VAT number or VAT breakdown until Pete confirms the business is registered. If it is, work the VAT back out of the price; never add it on top.
3. **Capability.** All nine `hidden_until_capability_confirmed` jobs stay hidden. Do not name a partner or offer send-away servicing until an agreement exists. E-bike packages cover mechanical work only: no motor, battery or firmware work.
4. **Free fitting.** `free_fitting_with` lists the packages that fit that part free. It applies only to parts bought from Peak Bikes and fitted during that service. Other packages pay the listed fitting price. Show the saving in the basket.
5. **Bleeds.** Performance does not include a hydraulic bleed. Offer one as an add-on at £45 for the pair (normally £65), because the brakes are already apart. Premium Strip & Rebuild includes it where needed.
6. **Mobile.** Workshop price plus one call-out fee per visit: £20 for S40 to S43 and S45, £35 for DE4 and DE45. Minimum £49 labour per visit. The fee is charged once, however many bikes. Store it in the existing `mobile_service_areas` travel surcharge and minimum booking fields. Offer only rows where `mobile_available` is `yes`. S44 is not covered, so make sure the site never says "S40 to S45". Keep mobile booking switched off until Pete confirms the van is running.

### Package contents

Labour only; parts extra. Pete's mechanic should read these before launch.

| Package | Included |
| --- | --- |
| Kids Bike Service, £39 | Bikes with wheels up to 24 inches. Safety inspection, bolt checks, brakes and gears adjusted, tyres and bearings checked, chain lubricated, saddle and bars set to the child's height |
| E-bike Essential, £69 | Everything in Essential, plus a visual check of battery mount, connectors, cables and speed sensor, and a check for wear caused by motor load |
| E-bike Standard, £109 | Everything in Standard, plus the E-bike Essential checks and a road test in each assist mode |
| E-bike Premium, £169 | Everything in Performance, plus the E-bike Standard checks. Mechanical work only |
| Pre-purchase Inspection, £49 | Frame, fork, wheels, bearings, brakes and drivetrain checked, with wear measured and likely repair costs explained in person. The £69 version adds a written report with photos |
| Post-crash Inspection, £59 | Frame, fork, bars, stem, seatpost, wheels and brakes checked for visible damage and alignment, with a written summary and repair estimate |

Post-crash wording must say that a visual inspection cannot rule out hidden damage, especially in carbon. If there is doubt, advise against riding and refer the customer to a specialist. Never describe a bike as certified safe.

Do not say a pre-purchase inspection guarantees a bike's condition, ownership or history.

## Suppliers

Checked in the trade press on 23 December 2026. Brand lists change, so confirm each on the supplier's trade site. Pete says there are more accounts than these.

| Supplier | Status found | Brands to consider |
| --- | --- | --- |
| Madison | Trading | Shimano, DT Swiss, Lazer, Park Tool, Vittoria |
| Ison Distribution | Trading | Renthal, Halo, Gusset, Manitou |
| Upgrade | No closure found | DMR, Kinesis, Lezyne, TRP, Tektro |
| 2Pure | Entered administration May 2023; no relaunch found | Do not build until Pete confirms |
| Paligap | Announced closure July 2022 | Do not build until Pete confirms |
| iFive | Only a skateboard distributor found | Ask Pete which company this is |

Of the 17 manufacturer brands on the site, only Shimano, DT Swiss and Renthal match a supplier confirmed as trading. Keep the others hidden until Pete confirms an account: Fox Racing, RockShox, SRAM, Hope, Maxxis, Santa Cruz, Five Ten, Endura, Peaty's, 100%, EVOC, Exposure Lights, Crankbrothers, RRP.

Trade costs and account references are confidential. Never expose them to the browser, logs or the repo.

## Needs Pete

Ask for these at the start. Do not guess.

1. Every trade account open today, and which allow online sale and use of brand images.
2. Where complete bikes and e-bikes come from. No supplier above is an obvious source for a full range.
3. Stock data for each supplier: feed, B2B export or neither. Is there a till system already?
4. VAT registration status, which of the nine hidden jobs the workshop can do, and whether the mobile van is running. Prices are decided.
5. Opening hours, number of mechanics, daily capacity and mobile days.
6. Mechanics' qualifications and the actual inspection checklist.
7. Deposit, cancellation, uncollected bike and storage rules.
8. Legal entity, company number, VAT number, registered address, phone number and email domain.
9. Who controls peakbikes.co.uk, and what is on it now?
10. Finance and Cycle to Work: provider agreements and FCA status.
11. Delivery prices for bikes, e-bikes and remote postcodes.
12. Real photography of the shop, workshop, team, van and bikes.

## First message to Claude Code

> Read CLAUDE.md in full, then inspect the code. Do not change anything yet. Confirm or correct each Phase 0 and Phase 1 finding with file and line evidence, list anything I must provide, and give me your plan for Phase 0. Wait for my approval before you start.
