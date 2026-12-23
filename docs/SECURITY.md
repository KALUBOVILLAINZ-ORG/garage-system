# Security controls

- Staff auth: scrypt-hashed passwords, 12+ character policy,
  HMAC-signed expiring session in an httpOnly, SameSite=Strict cookie
  (Secure over HTTPS), generic sign-in errors, demo account labelled
  and off in production unless explicitly allowed.
- Authorisation: deny-by-default role permissions enforced server-side;
  mechanic role receives masked customer name/phone and no notes
  (`customer.contact.view` gates full contact details).
- CSRF: SameSite=Strict cookie plus same-origin (Origin/Referer host)
  check on cookie-authenticated mutations.
- Rate limiting and failure lockout with exponential backoff on
  sign-in, customer tracking and rights requests (per-process;
  multi-instance needs a shared store or proxy limiting).
- Headers: CSP (self-hosted only; unsafe-eval in development only),
  HSTS, COOP/CORP same-origin, frame denial, nosniff, referrer and
  permissions policies. HTTPS required in production.
- Privacy by design: no public booking list, reference+phone proof,
  no personal data in URLs, audit log for staff PII views, exports,
  rights decisions and login attempts (success and denied).
- Input limits/sanitisation: body size caps, field length caps,
  control-character stripping, parameterised SQL.
- Known gaps: no MFA, password reset, session revocation list, or
  shared rate-limit store yet; live PostgreSQL/Docker/PWA device
  verification still open (docs/KNOWN_ISSUES.md).
