# Security

Threat model and controls for a garage booking / POS / portal system.
Attackers considered: internet scanners and credential stuffers,
malicious or curious customers, disgruntled/low-privilege staff,
competitors scraping customer data, ransomware/backup theft, and
supply-chain compromise. Sri Lanka context: Personal Data Protection
Act No. 9 of 2022 (as amended 2025), Computer Crimes Act No. 24 of
2007, Electronic Transactions Act No. 19 of 2006. This document is
engineering guidance, not legal advice; qualified Sri Lankan legal
review is required before real deployment (docs/KNOWN_ISSUES.md).

## Findings table (2026-12-24 deep audit)

| # | Threat / technique | Severity | Status |
|---|---|---|---|
| 1 | Rate-limit/lockout bypass via spoofed X-Forwarded-For | High | Fixed: forwarded IP honoured only with TRUST_PROXY=1 behind a trusted proxy |
| 2 | Ops sync mass-assignment: arbitrary job-card/inventory JSON, negative payments, forged approval, oversold stock | High | Fixed: deep allowlist validation, ranges/enums/count caps, unknown fields dropped |
| 3 | Prototype pollution / deep-nesting JSON DoS | High | Fixed: assertSafeJson on every API body and settings import |
| 4 | Session token with invalid role promoted to owner | High | Fixed: fail closed; invalid STAFF_ROLE also fails closed |
| 5 | No session revocation (stolen cookie valid 8h) | High | Fixed: jti revocation on logout, revoke-all on password change (per-process; table in migration 009) |
| 6 | User-enumeration timing (unknown user skipped scrypt) | Medium | Fixed: dummy-hash verification on every path |
| 7 | Predictable booking references enable enumeration + phone brute force | Medium | Fixed: unguessable 4-char suffix; reference+phone proof, lockout, generic 404 |
| 8 | Approval-link replay | Medium | Fixed: jti single-use after decision, total-bound, 7-day expiry, same-origin POST |
| 9 | Slot-capacity race (parallel requests take last slot) | Medium | Fixed per-process serialisation; PG advisory lock still TODO for multi-instance |
| 10 | DB pool exhaustion / runaway queries (4 unbounded pools) | Medium | Fixed: one shared bounded pool, connection/statement/query timeouts |
| 11 | App connecting as DB owner (DDL/superuser blast radius) | High | Fixed in compose: least-privilege garage_app role, DML only, audit update/delete revoked |
| 12 | Audit-log tampering | Medium | Fixed: append-only trigger + revoked grants (migration 009) |
| 13 | Customer phone plaintext at rest | Medium | Optional AES-256-GCM field encryption + HMAC blind index (DATA_ENCRYPTION_KEY); migration 009 columns |
| 14 | SQL injection | — | Audited: every query parameterised; search text never becomes SQL; list queries bounded (LIMIT) with parameterised filters |
| 15 | IDOR/BOLA on bookings/customers/reports/export | — | Audited: staff permission per route, mechanic PII masking, customer access only via reference+phone, seed data blocked |
| 16 | XSS stored/reflected | — | React escaping, no dangerouslySetInnerHTML, CSP self-only + object-src none; unsafe-inline script remains (Next/Astryx) — nonce migration is residual |
| 17 | CSRF | — | SameSite=Strict + same-origin check on all mutations incl. login/approve; JSON content-type required |
| 18 | File upload webshell/polyglot/zip-slip/path traversal | — | No upload surface exists by design; future uploads must pass lib/file-security gate (allowlist, magic bytes, size cap, outside web root, signed expiring download, AV scan hook) |
| 19 | CSV/formula injection in exports | — | Guarded (leading = + - @ tab CR neutralised), secure download headers, no-store |
| 20 | Secrets leakage / log PII | Medium | Fixed: redacted error logs, minimal health endpoint, security.txt, required compose secrets, .env never committed |
| 21 | Docker escape / root / DB exposure | Medium | Fixed: non-root app, read-only FS, cap_drop ALL, no-new-privileges, DB unpublished, app bound to localhost for reverse proxy |
| 22 | Dependency supply chain | Medium | Exact pins, npm ci --ignore-scripts in Docker, dev-only audit findings documented; lockfile review + CI audit still TODO |
| 23 | SSRF | — | No user-controlled server-side fetch exists |
| 24 | Clickjacking/cache poisoning | — | Frame denial + frame-ancestors none; private/no-store on PII downloads and approval responses |
| 25 | Marketing spam abuse | — | Separate unchecked opt-in, consent proof stored, opt-out rights flow; no sending provider connected |
| 26 | Backup theft | High residual | Exports are owner-only + audited but unencrypted; encrypt backups (age/GPG), store offline/separate account, test restores — see below |

## Database controls
- Parameterised queries only; least-privilege `garage_app` role
  (db/init/zz-app-role.sh) with DML only and no audit mutation.
- TLS to PostgreSQL with DATABASE_SSL=require (cert verification on
  unless DATABASE_SSL_NO_VERIFY=1 on a private network — documented risk).
- Bounded pool, statement_timeout 10s, query_timeout 15s.
- Constraints/length checks in migration 009 as defence in depth.
- Optional phone field encryption (AES-256-GCM) + blind index.
  Back up DATA_ENCRYPTION_KEY separately from the database; key loss
  means encrypted phones are unrecoverable.
- Migrations run as owner at init only; the app role cannot run DDL.
  Test migrations on a copy before production; keep pre-migration backup.

## File storage controls
- No public uploads. Exports: owner/reports permission, audited,
  sanitised filename, attachment + nosniff + no-store + sandbox CSP.
- Backup import is validate-only, size/depth/prototype checked,
  never partially applied. Restore must be a deliberate reviewed step.
- Future uploads (e.g. receipt photos): allowlist + magic-byte check
  (lib/file-security.ts), random server-side names, storage outside
  web root or private object storage, signed expiring download URLs,
  antivirus scan hook, PDPA purpose/retention recorded first.

## Backups
Encrypt every backup before it leaves the host (age or GPG), store in
a separate account/location from the database, keep the decryption key
offline, and rehearse a restore + integrity check on a schedule.
An untested backup is not a backup.

## Residual risks / next steps
- Independent penetration test before real customer data.
- WAF/reverse-proxy rate limiting + shared rate-limit/revocation store
  for multi-instance; PG advisory lock for slot capacity.
- MFA (TOTP) for owner/manager, password reset flow, session table.
- CSP nonce migration to remove script unsafe-inline.
- Centralised log shipping with alerting on auth/audit anomalies.
- Key management (KMS/HSM) instead of env keys at scale.
- Sri Lankan legal review: PDPA notice/retention/DPO/breach timelines,
  tax-invoice rules, consumer protection wording.
