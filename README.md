# Peak Bikes

A UK bike shop and workshop: online store, workshop and mobile bookings, customer accounts and a staff admin area.

Built with Next.js 16 (App Router), React 18, Tailwind CSS 3, Supabase (Postgres, Auth, Storage) and Stripe. Hosted on Vercel.

**Read [CLAUDE.md](CLAUDE.md) first.** It holds the product decisions, hard rules and phased plan. Reports in `docs/archive/` are history and often wrong.

## Set up

You need Node 22.15 or newer.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Fill in `.env.local` with the **staging** Supabase project and Stripe **test** keys. The site runs at http://localhost:3000. Without Supabase details it still starts, but has no products and cannot take orders or bookings.

### Production is blocked locally

`scripts/guard-production.mjs` stops `dev`, `build`, `start`, the seed script and the database-backed browser tests if they are given the production Supabase project or live Stripe keys. Vercel previews are blocked too. Only the live Vercel deployment is allowed. There is no override.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Unit tests, and database tests on an in-memory Postgres. Needs no keys |
| `npm run test:buying` | Builds the site and tests buying, booking, refunds and emails against local stand-ins for Supabase, Stripe and Resend. Needs no keys. First run `npx playwright install chromium`. It does not replace a run against Stripe test mode, and does not test row-level security |
| `npm run demo` | The shop and admin with 81 example products, on this computer only. Needs no keys. The products are in `demo/`: they are made up and are never for the live shop |
| `npx playwright test` | Browser tests. Run `npm run build` first. Some create and delete records in the configured database |
| `npm run seed:supabase` | Adds brands and categories to the configured database |

GitHub Actions runs lint, typecheck, unit tests and a build on every pull request and on `main`.

## Database

`supabase/migrations/` is the full schema, run in file-name order. See its [README](supabase/migrations/README.md) for what each file does and how to create the first owner account.

Never run migrations or seeds against production without the owner's explicit approval.

## Layout

| Path | Contents |
| --- | --- |
| `src/app/(storefront)` | Shop, workshop and content pages |
| `src/app/(account)` | Customer accounts |
| `src/app/(admin)` | Staff admin |
| `src/app/api` | API routes, including checkout, bookings and Stripe webhooks |
| `src/views`, `src/components` | Page bodies and shared components |
| `src/lib` | Business logic and its unit tests |
| `data/` | Workshop price list used to seed the services |
| `tests/` | Unit fixtures and browser tests |

## Deployment

Merging to `main` deploys to production on Vercel.

Private project. All rights reserved.

## Email

Orders, bookings, enquiries and the newsletter queue their emails in `email_outbox`; Resend delivers them. The scheduled job retries failures. An email is dropped if it cannot be sent within 48 hours.

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Without it no email is sent and the newsletter form says it is unavailable |
| `EMAIL_FROM` | Sender, on a domain verified in Resend |
| `EMAIL_REPLY_TO` | Where customer replies go. Estimates are approved by reply, so set it |
| `STAFF_ALERT_EMAIL` | Receives an alert for every order, booking and enquiry |
| `EMAIL_TEST_RECIPIENT` | Required outside the live site: every email goes here instead of to the customer |

## Cloudflare

Cloudflare builds and deploys the `cloudflare-deploy` branch to the Worker `peak-bikes` on every push.

- Build command `npm run build:cloudflare`, deploy command `npx wrangler deploy`. Run it locally with `npm run preview:cloudflare`.
- It uses the production Supabase project, because there is no staging project. Live Stripe keys are refused, and `workers.dev` addresses are hidden from search.
- Workshop booking is closed until `WORKSHOP_BOOKING_OPEN` is `true`.
- `NEXT_PUBLIC_*` values are fixed when the site is built, so add them under Settings → Builds. Add every other key under Settings → Variables and secrets.
- The daily job runs at 03:00 UTC once `CRON_SECRET` is set.
