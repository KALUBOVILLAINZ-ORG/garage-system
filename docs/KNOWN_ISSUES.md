# Known issues, failures and unverified items

Mirror of GitHub Issue #1:
https://github.com/KALUBOVILLAINZ-ORG/garage-system/issues/1

Mark whatever failed or is unverified so it can be checked
and fixed later. Only check/close an item with evidence (test, build,
HTTP check, screenshot, or live run). Keep this file and Issue #1 in
sync in both directions.

## Open — blocked / failed

- [ ] **CI workflow cannot be pushed.** The GitHub App lacks `workflows`
  permission, so `.github/workflows/ci.yml` cannot be created through
  the integration.
  Exact workflow is prepared in `docs/CI.md`. Fix: grant the permission
  or add the file manually, then confirm a green CI run. Do not retry
  the push repeatedly unless permission evidence changes.
- [ ] **Unused `src/app/page.module.css` remains.** Snapshot pushes
  cannot delete files. Harmless create-next-app leftover; delete in a
  normal git session.

## Open — unverified (not yet proven)

- [ ] **3D background + loader visual verdict.** Bokeh/rain/grain/line-art layers removed; background is now a real Three.js 3D coupe (geometry body/cabin/wheels, rim light, ground grid) behind a clean deep-blue gradient. Loader waits on KALUBOVILLAINZ until window load, then morphs to KV AUTO CARE on one line (same font/colour), holds the final frame 0.5s, then fades; every full load. Car model upgraded: sculpted profile, glasshouse pillars, tread/brake/twin-spoke wheels, DRL headlights, grille, creases, procedural environment reflections. Headless screenshots checked desktop + mobile; final intensity/framing verdict on real devices still open. Old `auto-line-art` files are re-export/comment shims (snapshot pushes cannot delete); remove in a normal git session. Pinned showcase panel still uses simple line art and may want the same upgrade.

- [x] **Hydration mismatch fixed.** Root cause: locale/storage/date
  state could differ between server HTML and first client render
  (nav label reported as server "Customer Portal" vs client "Portal").
  First render is now always the default locale/date-empty state on
  server and client; stored locale, package/settings and today's date
  apply after mount (LocaleProvider, setup, calendar, booking form).
- [x] **Separate privacy agreement dialogs.** Customer Privacy
  Agreement (booking consent, Customer Portal, /privacy) and Staff
  Privacy Agreement (Staff Portal login, mandatory acknowledgement
  gate, settings) are separate versioned texts in an accessible modal
  (native dialog, focus trap, Esc/backdrop where allowed, scrollable).
  Staff acknowledgement version/time recorded per username
  (/api/privacy-ack, migration 008); version change forces re-ack.
- [ ] **Sinhala native-speaker review required.** Segmented
  EN | සිංහල toggle plus substantially expanded translations (nav,
  landing, services, booking labels/errors/consent, Customer Portal,
  Staff Portal gate/login, privacy dialog headings/buttons, statuses).
  Copy is simple/direct draft Sinhala; a native speaker must review
  before launch, especially legal/privacy wording.

- [x] **Naming/gate:** Customer Portal / Staff Portal naming applied
  in nav, headings, metadata and login; Customer Portal button removed
  from the Staff Portal gate.
- [x] **PDPA privacy/security batch:** `/privacy` notice, explicit
  booking consent + separate marketing opt-in with stored proof,
  verified rights requests (access export, rectification, erasure
  review with legal-hold explanation, restriction, objection,
  marketing opt-out), staff privacy queue, CSRF origin checks,
  login/track lockout, HSTS/COOP/CORP, SameSite=Strict session,
  mechanic PII masking, 12+ password policy, docs/PRIVACY.md +
  docs/SECURITY.md, migration 007. Tests 52/52, build passes, HTTP
  denial checks pass (no-consent 422, wrong-phone rights 404,
  unauthenticated rights list 401, cross-origin mutation 403).
- [ ] **Legal review required.** PDPA notice, lawful bases, retention
  periods, DPO duties and breach notification timelines need review
  by a qualified Sri Lankan lawyer (and accountant for tax retention)
  before any real deployment. Controller/DPO placeholders must be
  replaced with the legal entity details.

- [x] **Portal privacy fixed.** The portal previously listed demo
  bookings and all vehicle history. It now shows nothing until
  reference + phone verify, then only that booking, its estimate,
  same phone+plate history and passport consent for that plate.
  Seed/other-customer data is never rendered customer-facing.

- [ ] **npm audit: 4 high, dev-only.** domutils via htmlparser2/linkedom
  under @astryxdesign/cli (devDependency). Not in production runtime.
  `npm audit fix --force` would downgrade the CLI to 0.7.11 (breaking);
  do not run it. Revisit when a newer CLI ships a fixed chain.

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

- [ ] **Deep security batch 2026-12-24:** threat model + findings table
  in docs/SECURITY.md. Fixed: X-Forwarded-For spoofing, ops mass
  assignment, prototype pollution, role fail-open, session revocation,
  auth timing, reference enumeration, approval replay, capacity race
  (per-process), bounded DB pool/timeouts/TLS config, least-privilege
  garage_app role + append-only audit (migration 009), optional phone
  field encryption, secure downloads, redacted logs, container
  hardening, security.txt. Residual: penetration test, WAF/shared
  stores, MFA, CSP nonce, encrypted offsite backups + restore drills,
  key management, live Docker/PostgreSQL verification of 009 + role
  script, Sri Lankan legal review.

## Open — demo limits (by design, not production)

- [ ] Row-level PostgreSQL ops repository implemented (settings,
  parts/stock ledger, job cards/lines/payments when booking row exists,
  customers/vehicles sync, audit_log, invoice_sequences; migration 004)
  with ops_documents JSONB fallback for orphan demo job cards.
  Live PostgreSQL verification remains open — code is unverified
  against a real database.
- [ ] Staff user accounts exist (2026-12-23): owner creates users at
  `/staff/users`, scrypt-hashed passwords, role enforcement
  (owner/manager/receptionist/mechanic PROPOSAL), password change,
  last-owner protection, demo-memory seeded owner labelled;
  PostgreSQL `staff_users` mode implemented (migrations 004+005) but
  live PG unverified. Still no MFA, password reset or session
  revocation. See `docs/AUTH.md`.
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

- [x] Tests 46/46, lint clean, typecheck clean, production build passes
  with routes `/`, `/services`, `/book`, `/portal`, `/staff`,
  `/staff/login`, `/staff/settings`, `/staff/inventory`,
  `/staff/[id]`, API auth/bookings/track/health, manifest, offline.
- [x] HTTP: unauthenticated booking list/advance = 401; demo login
  denied in production without opt-in; with opt-in, login + session +
  authorised list/advance work; customer track reference+phone works,
  wrong phone = 404; security headers present; unknown route = 404.
- [x] HTTP 2026-12-23 batch: staff user create/login, mechanic denied
  staff.manage (403), password change, signed approval link
  approve (200) + repeat decision denied (409), reports/bookings CSV,
  backup export + import-validate rejection; `npm run test:e2e`
  script passes against production server (demo mode).
- [ ] Suppliers/PO/GRN, Sinhala/English i18n foundation, CSV exports
  and backup import validation are demo/foundation depth: purchasing
  is browser-store, i18n covers key strings only and Sinhala copy
  needs native-speaker review, import is validate-only (restore not
  applied). Estimate approval link is server-verified in demo-memory;
  live PostgreSQL approval recording unverified.
- [x] No runtime Google Fonts requests: zero
  `fonts.googleapis.com`/`fonts.gstatic.com` references in source and
  built output (free fonts self-hosted at build time).

- [ ] **Support channels are demo placeholders** (`support@example.invalid`,
  masked +94********* phone, call/WhatsApp coming soon in `src/config/garage.ts`). Configure real support
  email/phone/WhatsApp and response-time expectations before launch.
  Support inbox at `/staff/support`; migration 010 adds the table.
- [ ] **Softer palette needs a visual check** on desktop + phone
  (bluish slate/ice/steel-blue + 3D car background, AA-checked tokens). Confirm
  it reads premium and is easier on the eyes; Sinhala support/login
  strings need native-speaker review like the rest.
- [ ] **3D car model visual check**: background model is a Sketchfab
  Free Standard asset by Negitropic, credited on `/credits`
  (footer links there; see `docs/ASSETS.md`). Optimized derivative
  only (~2.5 MB GLB, near-original triangle count, smooth normals —
  do not reintroduce mesh simplification, it deforms panels); never serve or redistribute the original FBX/source
  textures. Visual framing check on real desktop + phone still needed.
