# Garage System

A customisable garage platform template: one codebase configured per garage —
commercial website, online booking, customer portal and staff workshop
queue — as a mobile-first PWA.

> **Branch note (`dev-shank`):** this branch is autonomous Muse work at
> Shank's request (from 23 Dec 2026), extending the Day 1–2 pair-programming
> work on `main`. It is generated work for review, not code Shank wrote.
> `main` is untouched.

## What works today

Demo hero journey with typed seed data and browser persistence, plus a
server API layer:

1. **Landing** (`/`) — editorial home page driven by the garage preset.
2. **Services** (`/services`) — catalogue with guide prices and durations.
3. **Booking** (`/book?service=<id>`) — validated request form with slot
   capacity, closed-day and consultation-only rules.
4. **Customer portal** (`/portal`) — search, live job timeline, cancel
   early bookings, view guide estimate.
5. **Staff queue** (`/staff`) — stats, search/filters, status advancement,
   and a job detail page (`/staff/[id]`) with a print-friendly guide
   estimate/receipt.
6. **API** — `GET /api/health`, `GET|POST /api/bookings`,
   `GET|PATCH /api/bookings/[id]` (`action: advance|cancel`), with shared
   domain validation, idempotency keys and proper HTTP errors
   (400/404/409/422).
7. **PWA** — installable manifest and a service worker that caches only
   the public shell and an offline page. It never caches API, booking,
   portal or staff pages.

A booking made in `/book` appears immediately in `/portal` and `/staff`
(browser store, including across tabs). Demo bookings are labelled and can
be reset from the staff page. Payment is pay-at-garage only; there is no
card form and no fake payment flow.

## Demo vs production — read this

- **Browser demo data** (`localStorage`) powers the UI journey. It is not
  shared between devices and is not production storage.
- **API data modes:** with no `DATABASE_URL`, the API uses a seeded
  in-memory repository (`dataMode: "demo-memory"`, resets on restart).
  With `DATABASE_URL` set, it uses PostgreSQL (`dataMode: "postgresql"`)
  via `src/server/bookings-repository.ts`; apply
  `db/migrations/001_bookings.sql` first (Docker Compose does this on
  first database initialisation).
- **No authentication yet.** The API and staff pages are unauthenticated
  demo surfaces. Do not expose a real deployment until staff/customer
  auth, authorisation, rate limiting and audit logging are in place.
- The shipped preset "Apex Auto Care" is fictional (`isDemo: true` in
  `src/config/garage.ts`). Prices/estimates are guide demo values, not a
  real garage, tax invoice or quote.

## Configuration, not code forks

Everything garage-specific lives in `src/config/garage.ts` (exported as
`{ garage }`): name, tagline, contact, brand colour, opening hours,
booking slots/capacity/closed days and the service catalogue. Swap the
values to re-skin the whole app, including the PWA manifest.

## Architecture

- `src/lib/bookings.ts` — pure domain: types, validation, slot capacity,
  status flow, seed data. Storage-agnostic and unit-tested.
- `src/lib/estimate.ts` — guide estimate from the booked service; parts,
  extra labour and tax are never invented.
- `src/server/` — repository interface with in-memory and PostgreSQL
  implementations, plus the API service layer (input parsing, errors,
  transitions).
- `src/app/api/` — Next.js route handlers.
- Fonts are free Google Fonts (Geist/Geist Mono) downloaded at build time
  and self-hosted by `next/font/google`; no login, and visitors' browsers
  never contact Google.

## Stack

- Next.js 16.5.3 (App Router, standalone output) + React 19.3.1 +
  TypeScript (strict)
- Astryx 0.7.24 design system (exact-pinned, Beta); editorial chrome uses
  CSS modules + tokens
- PostgreSQL via `pg` when `DATABASE_URL` is set
- Deployment direction: separate self-hosted Docker Compose per garage

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # domain + estimate + API service tests (node:test)
npm run lint
npm run typecheck
npm run build
```

## Docker (self-hosted)

```bash
cp .env.example .env   # set a real POSTGRES_PASSWORD
# For PostgreSQL API mode, uncomment DATABASE_URL in .env
docker compose up --build
```

App on `http://localhost:3000`, PostgreSQL with a named volume and
healthchecks for both services. Put an HTTPS reverse proxy (e.g. Caddy)
in front for real deployments — PWA install/push require HTTPS.
Note: the migration in `db/migrations/` runs only when the database
volume is first initialised; apply later migrations manually.

CI workflow is prepared in `docs/CI.md` (install, tests, lint, typecheck,
build); it needs `workflows` permission or manual addition as
`.github/workflows/ci.yml` before it can run.

## Roadmap (proposals, not built)

- **POS core:** auth/roles, customers, vehicles, job cards, estimates,
  invoices and payment recording on PostgreSQL.
- **Modular packages:** Web Presence / Garage POS / Garage Pro as
  entitlements over one platform (module registry, server-side gating).
- **Vehicle passport:** shared owner account and consent-based service
  history across participating garages, via a small central service.
- Inventory, CRM/reminders, finance reports and multi-branch only when a
  real customer needs them.

These directions come from the 19 Dec 2026 product analysis and are not
locked decisions. Nothing in this demo should be presented as a real
garage, real prices, or a production system.
