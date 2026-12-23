# Garage System

A customisable garage platform template: one codebase that can be configured
per garage — commercial website, online booking, customer portal and staff
workshop queue — as a mobile-first PWA.

> **Branch note (`dev-shank`):** this branch was built autonomously by Muse
> at Shank's request on 23 Dec 2026, extending the Day 1–2 pair-programming
> work on `main`. It is generated work for review, not code Shank wrote.
> `main` is untouched.

## Demo hero journey

The current build is a self-contained demo with typed seed data and browser
persistence (localStorage). No backend, accounts or payments are wired up yet.

1. **Landing** (`/`) — editorial home page driven by the garage preset.
2. **Services** (`/services`) — catalogue with guide prices and durations.
3. **Booking** (`/book?service=<id>`) — validated request form with slot
   capacity, closed-day and consultation-only rules.
4. **Customer portal** (`/portal`) — live job timeline; cancel early bookings.
5. **Staff queue** (`/staff`) — confirm requests and move vehicles through
   checked-in → in progress → quality check → ready → completed.

A booking made in `/book` appears immediately in `/portal` and `/staff`
(including across tabs), and staff status changes reflect in the portal.
Demo bookings are labelled, dated relative to today, and can be reset from
the staff page. Payment is pay-at-garage only; there is no card form.

## Configuration, not code forks

Everything garage-specific lives in `src/config/garage.ts` (exported as
`{ garage }`): name, tagline, contact, brand colour, opening hours, booking
slots/capacity/closed days and the service catalogue. The shipped preset,
"Apex Auto Care", is fictional demo content (`isDemo: true`) — swap the
values to re-skin the whole app, including the PWA manifest.

## Stack

- Next.js 16.5.3 (App Router) + React 19.3.1 + TypeScript (strict)
- Astryx 0.7.24 design system (exact-pinned, Beta) wired in
  `src/app/providers.tsx`; editorial chrome uses CSS modules + tokens
- PostgreSQL is the planned production database (not yet connected)
- Deployment direction: separate self-hosted Docker Compose per garage

Domain logic lives in `src/lib/bookings.ts` as pure, tested functions
(validation, slot capacity, status flow) so it can move behind a real API
and database without a rewrite. Browser persistence there is demo-only and
labelled as such.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # booking domain tests (node:test)
npm run lint
npm run typecheck
npm run build
```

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
