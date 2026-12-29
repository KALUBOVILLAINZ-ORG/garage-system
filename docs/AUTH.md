# Authentication — current state and production requirements

## What exists on `dev-shank`

- **Staff session login** (`/login` (old `/staff/login` redirects)): username + password verified
  against a scrypt hash from the environment. Sessions are HMAC-signed,
  expiring (8h) tokens in an `httpOnly`, `SameSite=Lax` cookie (`Secure`
  on HTTPS).
- **Protected surfaces:** staff queue/job detail/inventory/settings UI is
  gated client-side, and the API enforces it server-side:
  `GET /api/bookings` and `PATCH advance` require a staff session.
- **Customer tracking:** `POST /api/track` requires booking reference +
  matching phone. Wrong pairs return the same 404 as unknown references.
  Customer cancel requires the same proof; staff can cancel with session.
- **Demo account:** `demo-staff` exists only outside production, or with
  `ALLOW_DEMO_STAFF_LOGIN=1`. It is labelled in the UI. Never enable it on
  a real deployment.
- **Guards:** login/track/booking rate limits (in-memory, per process),
  16 KB body limit, field length limits, security headers + CSP.

## Configure a real staff login

```bash
# Generate a scrypt hash (Node):
node -e "const{scryptSync,randomBytes}=require('node:crypto');const s=randomBytes(16);console.log('scrypt:'+s.toString('hex')+':'+scryptSync(process.argv[1],s,64).toString('hex'))" 'your-strong-password'
```

Set in `.env` (never commit):

```bash
STAFF_USERNAME=owner
STAFF_PASSWORD_HASH=scrypt:<saltHex>:<hashHex>
SESSION_SECRET=<at least 32 random characters>
# ALLOW_DEMO_STAFF_LOGIN must stay unset in production.
```

## What this is NOT yet

Staff user accounts now exist: owner creates per-person accounts at
`/staff/users` (scrypt hashes, roles owner/manager/receptionist/mechanic
as a PROPOSAL, server-side permission checks, password change,
last-owner protection). Demo-memory mode seeds a labelled demo owner;
PostgreSQL mode uses `staff_users` (migrations 004+005) but is not yet
verified against a live database. Still missing: MFA, password reset,
session revocation list. Rate limiting is per-process memory. Before
exposing a real garage deployment:

1. Verify PostgreSQL staff_users login live; seed first owner with a
   hashed password (never plaintext); disable demo login.
2. Audit log writes for status, estimate, payment and stock changes
   (schema in `db/migrations/002_job_cards_inventory.sql`).
3. HTTPS reverse proxy, `Secure` cookies, shared rate limiting.
4. PostgreSQL mode (`DATABASE_URL`) with backups and restore tests.
5. Privacy/terms review for customer phone/vehicle data.
