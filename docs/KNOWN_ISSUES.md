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
  tests, lint, typecheck, production build, HTTP route/auth checks.
- [ ] **PWA install/offline unverified on a real device.** Manifest +
  service worker exist; install prompt, offline shell and iOS behaviour
  need a real phone over HTTPS.
- [ ] **Astryx doctor not run.** AGENTS.md asks for
  `astryx doctor --built <dir>` before delivering a build; not yet run
  for this branch's builds.

## Open — demo limits (by design, not production)

- [ ] Job cards/inventory/settings now sync to staff-only `/api/ops`
  (demo-memory or PostgreSQL `ops_documents` JSONB bridge, migration
  003) with browser fallback. Row-level repositories over migration
  002 tables and live PostgreSQL verification remain open.
- [ ] Staff auth is scaffolding: single env-configured account, no user
  table/roles/MFA/password reset/audit writes. See `docs/AUTH.md`.
  Demo account is off in production unless `ALLOW_DEMO_STAFF_LOGIN=1`.
- [ ] Rate limiting is in-memory per process; multi-instance needs a
  shared store or proxy limiting.
- [ ] Settings preview does not re-skin the whole app yet (booking form
  and job-card tax read saved settings; landing/nav still read
  `src/config/garage.ts`).
- [ ] Notifications queue in outbox only; no provider sending worker
  (WhatsApp/SMS/email), payment gateway,
  invoice numbering/tax registration, or customer accounts. Payments
  are recorded pay-at-garage/bank-transfer only.
- [ ] Modular packages and vehicle passport are proposals only
  (README roadmap), not built or locked.

## Verified (evidence recorded)

- [x] Tests 26/26, lint clean, typecheck clean, production build passes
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
