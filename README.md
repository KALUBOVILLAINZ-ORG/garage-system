# Garage System

A customisable garage platform template: one codebase configured per garage —
commercial website, online booking, Customer Portal and Staff Portal
queue — as a mobile-first PWA.

> **Branch note:** this branch extends the Day 1–2 work on `main`
> (from 23 Dec 2026) and is under review before merging.
> `main` is untouched.

## What works today

Demo hero journey with typed seed data and browser persistence, plus a
server API layer, staff auth scaffolding, job cards and inventory-lite.
Known failures/unverified items are tracked in
[`docs/KNOWN_ISSUES.md`](docs/KNOWN_ISSUES.md) and
[GitHub Issue #1](https://github.com/KALUBOVILLAINZ-ORG/garage-system/issues/1)
— check there before trusting any surface as production-ready:

1. **Landing** (`/`) — editorial home page driven by the garage preset.
2. **Services** (`/services`) — catalogue with guide prices and durations.
3. **Booking** (`/book?service=<id>`) — validated request form with slot
   capacity, closed-day and consultation-only rules.
4. **Customer Portal** (`/portal`) — private by design: no account and
   no public booking list. Nothing is shown until reference + phone
   verify; then only that booking, its estimate approval/decline,
   cancel option, and history for the same phone + plate are visible.
   Seed/demo bookings and other customers are never listed.
5. **Staff queue** (`/staff`, sign-in required) — stats, search/filters,
   status advancement, and a job card page (`/staff/[id]`) with
   labour/parts lines, estimate approval state, invoice totals with
   configured tax, payment recording (pay-at-garage/bank transfer) and
   print-friendly estimate/invoice.
6. **Inventory-lite** (`/staff/inventory`) — demo parts catalogue, stock
   movements tied to job lines, reorder flags.
7. **Settings preview** (`/staff/settings`) — garage profile/branding/
   services/booking rules/tax editable in the browser with JSON
   export/import.
8. **Customers/vehicles** (`/staff/customers`) — records derived from
   bookings with per-vehicle service history and search (staff-only);
   the Customer Portal shows history only for a verified phone + plate.
9. **Reports** (`/staff/reports`) — daily sales, collected/pending
   payments, status counts, service mix, 7-day sales bars (no chart deps).
10. **Notification outbox** (`/staff/outbox`) — booking confirmation and
    status-change WhatsApp templates queued on API events. Nothing sends
    without a provider + worker; status stays `queued`, never faked.
11. **Setup preview** (`/staff/setup`) — garage-type presets and
    Web/POS/Pro package toggles (proposals) gating staff modules in demo.
12. **API** — `GET /api/health`, staff auth (`/api/auth/login|logout|me`),
   `GET|POST /api/bookings`, `GET|PATCH /api/bookings/[id]`
   (`action: advance|cancel`), `POST /api/track` (reference + phone), staff-only `GET|PUT /api/ops`
   (job cards/inventory/settings sync), `GET /api/customers`,
   `GET /api/reports`, `GET /api/notifications`.
   Booking list and advance are staff-only; create/track are
   rate-limited; bodies are size-limited. UI is API-first with graceful
   local demo fallback, labelled in the UI.
9. **PWA** — installable manifest and a service worker that caches only
   the public shell and an offline page. It never caches API, booking,
   portal or staff pages.

A booking made in `/book` can be tracked in `/portal` after reference +
phone verification, and appears in the staff queue. Demo seed bookings
are staff-side only and never appear in the Customer Portal. Payment is pay-at-garage only; there is no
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
- **Auth is scaffolding.** Single env-configured staff account with
  scrypt-hashed password and signed session cookie; demo account only
  outside production or with `ALLOW_DEMO_STAFF_LOGIN=1`. No user table,
  roles, MFA, password reset or audit writes yet — see `docs/AUTH.md`.
  Do not expose a real deployment until those are in place.
- **Job cards / inventory / settings sync to the ops API**
  (`/api/ops`, staff-only) with browser storage as labelled fallback.
  Server mode is demo-memory without `DATABASE_URL`; PostgreSQL mode
  stores them via `ops_documents` JSONB (migration 003) as a bridge to
  the normalized schema in migration 002. Live PostgreSQL unverified.
- The shipped demo brand is "KV Auto Care" by Kalubovillainz (demo preset) (`isDemo: true` in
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
- `src/lib/job-card.ts` / `inventory.ts` / `settings.ts` — pure tested
  domains for job lines/approval/totals/payments, stock movements and
  settings validation/export.
- `src/server/auth.ts` — scrypt password verification, signed staff
  sessions, customer phone verification; `rate-limit.ts`/`http.ts` —
  API guards.
- `src/lib/customers.ts` / `reports.ts` / `notifications.ts` /
  `modules.ts` — derived customer/vehicle records, tested report
  aggregation, outbox templates/dedupe, package entitlements.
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
npm test        # domain + API + auth tests (node:test)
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


## Batch: roles, audit, invoices, calendar, passport preview, export

- Roles/permissions (owner/manager/receptionist/mechanic) are a
  **proposal** enforced server-side with deny-by-default tests;
  `STAFF_ROLE` sets the configured account's role.
- Audit log writes for login (incl. denied), booking transitions, ops
  updates, invoice issue and data export; view at `/staff/audit`
  (owner/manager). Owner-only backup at `GET /api/export`.
- Invoice numbering `INV-YYYY-NNNN` (`POST /api/invoices`, sequence
  table in migration 004); printable layout is a tax invoice only when
  tax registration is configured — otherwise labelled demo/guide.
- Booking calendar/bay schedule at `/staff/calendar`.
- Customer Portal vehicle-passport consent is a **proposal preview**
  saved in the browser only; no cross-garage network exists.
- PostgreSQL ops repository is row-level where feasible with JSONB
  fallback for orphan demo cards; live PostgreSQL remains unverified
  (see `docs/KNOWN_ISSUES.md` / Issue #1).


## Batch 2026-12-23 (dev-shank, autonomous)

- Staff user accounts (`/staff/users`): owner creates users, hashed
  passwords, role enforcement, password change; demo labelled.
- Suppliers, purchase orders and GRN receiving in inventory (demo
  browser store; migration 006 for PostgreSQL).
- Signed customer estimate approval links (`/approve/[token]`) binding
  the exact total, plus print/PDF polish.
- Sinhala/English i18n foundation for key strings (language toggle in
  nav; native-speaker review still needed).
- Report/bookings CSV downloads, deep backup import validation
  (`POST /api/import`, validate-only), and `npm run test:e2e` HTTP
  checks against a running demo server.
- Tests 46/46 at this batch; see `docs/KNOWN_ISSUES.md` / Issue #1
  for failed/unverified items. Main untouched; no merge.


## Privacy and security (Sri Lanka PDPA)

Two separate privacy agreements in accessible modal dialogues:
the Customer Privacy Agreement (booking consent, Customer Portal,
`/privacy`) and the Staff Privacy Agreement (Staff Portal login,
mandatory acknowledgement gate, settings; acknowledgement version/time
recorded, re-acknowledgement on version change). Booking consent is
explicit and separate from optional marketing opt-in; verified
customers can exercise data rights in the Customer Portal and staff
review them at `/staff/privacy`. Segmented EN | සිංහල language toggle
with expanded Sinhala translations (native-speaker review pending).
See `docs/PRIVACY.md` and `docs/SECURITY.md`.
Legal review by a qualified Sri Lankan lawyer is required before a
real deployment — this is not legal advice.

## Support and staff sign-in

- Issues are reported through support channels: the `/support` page
  (form queued to the staff support inbox at `/staff/support`) plus
  configured phone/WhatsApp/email in `src/config/garage.ts`
  (`support` block — phone shown masked as +94********* with call/WhatsApp coming soon until a real number is set).
- Staff sign in at `/login` with email or username + password
  (`/staff/login` redirects there). There is no staff tab/link in the
  commercial site; `/staff` remains the Staff Portal path after login.
- Demo brand is KV Auto Care by Kalubovillainz (`isDemo: true`); palette is
  soft bluish slate/ice/steel-blue with AA-checked contrast tokens in
  `src/app/globals.css`.
