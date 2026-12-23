# Known issues, failures and unverified items

Mirror of GitHub Issue #1:
https://github.com/KALUBOVILLAINZ-ORG/garage-system/issues/1

Shank's instruction: mark whatever failed or is unverified so he can
check/fix later. Only check/close an item with evidence (test, build,
HTTP check, screenshot, or live run). Keep this file and Issue #1 in
sync in both directions.

## Open — blocked / failed

- [ ] **CI workflow cannot be pushed.** The GitHub App lacks `workflows`
  permission, so `.github/workflows/ci.yml` cannot be created by Muse.
  Exact workflow is prepared in `docs/CI.md`. Fix: grant the permission
  or add the file manually, then confirm a green CI run. Do not retry
  the push repeatedly unless permission evidence changes.
- [ ] **Unused `src/app/page.module.css` remains.** Snapshot pushes
  cannot delete files. Harmless create-next-app leftover; delete in a
  normal git session.

## Open — unverified (not yet proven)

- [ ] **Docker runtime unverified.** `Dockerfile`/`docker-compose.yml`
  are written but no `docker compose up --build` run has been verified
  in this environment.
- [ ] **PostgreSQL live mode unverified.** Repository + migrations
  (`db/migrations/001`, `002`, `003`) exist, but no live PostgreSQL run
  (booking create/list/advance against a real database) has been
  verified. API verified only in `demo-memory` mode.
- [ ] **Visual check unverified.** No desktop/mobile screenshots of the
  new surfaces (staff login, job card lines/payments, inventory,
  settings, portal tracking) have been reviewed. Verification so far:
  tests, lint, typecheck, production build, HTTP route/auth checks; calendar/audit/export/invoice routes HTTP-checked 2026-12-23.
- [ ] **PWA install/offline unverified on a real device.** Manifest +
  service worker exist; install prompt, offline shell and iOS behaviour
  need a real phone over HTTPS.
- [x] **Astryx doctor run** 2026-12-23: `npx astryx doctor --built .next`
  pass 16, warn 0, fail 0 (info: source purity not inspected from build dir).

## Open — demo limits (by design, not production)

- [ ] Row-level PostgreSQL ops repository implemented (settings,
  parts/stock ledger, job cards/lines/payments when booking row exists,
  customers/vehicles sync, audit_log, invoice_sequences; migration 004)
  with ops_documents JSONB fallback for orphan demo job cards.
  Live PostgreSQL verification remains open — code is unverified
  against a real database.
- [ ] Staff auth is scaffolding: single env-configured account with a
  role (STAFF_ROLE; owner/manager/receptionist/mechanic PROPOSAL,
  denied-case tests), audit writes for login/booking/ops/invoice/export.
  No staff_users login flow yet (table in migration 004), no MFA or
  password reset. See `docs/AUTH.md`. Demo account is off in
  production unless `ALLOW_DEMO_STAFF_LOGIN=1`.
- [ ] Invoice numbering + tax-invoice layout preview exist; a document
  is a tax invoice only with TAX_REGISTERED=1, configured rate and
  non-demo preset. Accountant/legal validation still required.
- [ ] Vehicle passport consent UI is a browser-only proposal preview;
  no customer accounts or cross-garage network exist.
- [ ] Rate limiting is in-memory per process; multi-instance needs a
  shared store or proxy limiting.
- [ ] Settings preview does not re-skin the whole app yet (booking form
  and job-card tax read saved settings; landing/nav still read
  `src/config/garage.ts`).
- [ ] Notifications queue in outbox only; no provider sending worker
  (WhatsApp/SMS/email), payment gateway,
  customer accounts. Payments
  are recorded pay-at-garage/bank-transfer only.
- [ ] Modular packages and vehicle passport are proposals only
  (README roadmap), not built or locked.

## Verified (evidence recorded)

- [x] Tests 39/39, lint clean, typecheck clean, production build passes
  with routes `/`, `/services`, `/book`, `/portal`, `/staff`,
  `/staff/login`, `/staff/settings`, `/staff/inventory`,
  `/staff/[id]`, API auth/bookings/track/health, manifest, offline.
- [x] HTTP: unauthenticated booking list/advance = 401; demo login
  denied in production without opt-in; with opt-in, login + session +
  authorised list/advance work; customer track reference+phone works,
  wrong phone = 404; security headers present; unknown route = 404.
- [x] No runtime Google Fonts requests: zero
  `fonts.googleapis.com`/`fonts.gstatic.com` references in source and
  built output (free fonts self-hosted at build time).
