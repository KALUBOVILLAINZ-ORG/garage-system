import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';

/**
 * Staff session auth scaffolding — honest scope:
 * - Passwords verified against a scrypt hash from the environment
 *   (STAFF_PASSWORD_HASH, format "scrypt:<saltHex>:<hashHex>").
 * - Sessions are HMAC-signed, expiring tokens in an httpOnly cookie.
 * - A clearly-labelled demo account exists ONLY outside production, or
 *   when ALLOW_DEMO_STAFF_LOGIN=1 is set explicitly.
 * This is not a full identity system: no user table, roles, MFA, password
 * reset or audit log yet. See docs/AUTH.md before any real deployment.
 */
export const SESSION_COOKIE = 'garage_staff_session';
const SESSION_TTL_SECONDS = 8 * 60 * 60;

import { isStaffRole, type StaffRole } from '../lib/roles.ts';
export type StaffIdentity = { username: string; demo: boolean; role: StaffRole; userId?: string; displayName?: string };

export function hashPassword(password: string, saltHex = randomBytes(16).toString('hex')): string {
  const hash = scryptSync(password, Buffer.from(saltHex, 'hex'), 64).toString('hex');
  return `scrypt:${saltHex}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  try {
    const expected = Buffer.from(parts[2], 'hex');
    const actual = scryptSync(password, Buffer.from(parts[1], 'hex'), expected.length);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function demoLoginAllowed(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.ALLOW_DEMO_STAFF_LOGIN === '1' || env.NODE_ENV !== 'production';
}

const DUMMY_HASH = hashPassword('timing-equalisation-dummy', 'ffeeddccbbaa99887766554433221100');
export const DEMO_STAFF = { username: 'demo-staff', email: 'demo@kalubovillainz.example', password: 'demo-garage-2026' } as const;

export function authenticateStaff(
  username: string,
  password: string,
  env: NodeJS.ProcessEnv = process.env,
): StaffIdentity | null {
  const configuredUser = env.STAFF_USERNAME;
  const configuredHash = env.STAFF_PASSWORD_HASH;
  if (configuredUser && configuredHash) {
    // Always run scrypt so unknown usernames take the same time as a
    // wrong password (no user-enumeration timing oracle).
    const configuredEmail = env.STAFF_EMAIL?.trim().toLowerCase();
    const matches = username === configuredUser
      || (Boolean(configuredEmail) && username.trim().toLowerCase() === configuredEmail);
    const ok = verifyPassword(password, matches ? configuredHash : DUMMY_HASH);
    if (matches && ok) {
      if (env.STAFF_ROLE && !isStaffRole(env.STAFF_ROLE)) return null; // fail closed
      return { username: configuredUser, demo: false, role: isStaffRole(env.STAFF_ROLE) ? env.STAFF_ROLE : 'owner' };
    }
    return null;
  }
  if (demoLoginAllowed(env)
    && (username === DEMO_STAFF.username || username.trim().toLowerCase() === DEMO_STAFF.email)
    && verifyPassword(password, hashPassword(DEMO_STAFF.password, '00112233445566778899aabbccddeeff'))) {
    return { username: DEMO_STAFF.username, demo: true, role: 'owner' };
  }
  return null;
}

function sessionSecret(env: NodeJS.ProcessEnv): string {
  if (env.SESSION_SECRET && env.SESSION_SECRET.length >= 32) return env.SESSION_SECRET;
  if (demoLoginAllowed(env)) return 'demo-only-session-secret-do-not-use-in-production';
  throw new Error('SESSION_SECRET (32+ chars) is required in production.');
}

export function createSessionToken(
  identity: StaffIdentity,
  env: NodeJS.ProcessEnv = process.env,
  nowSeconds = Math.floor(Date.now() / 1000),
): string {
  const payload = Buffer.from(JSON.stringify({
    sub: identity.username,
    demo: identity.demo,
    role: identity.role,
    userId: identity.userId,
    displayName: identity.displayName,
    jti: randomUUID(),
    iat: nowSeconds,
    exp: nowSeconds + SESSION_TTL_SECONDS,
  })).toString('base64url');
  const signature = createHmac('sha256', sessionSecret(env)).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifySessionToken(
  token: string | undefined | null,
  env: NodeJS.ProcessEnv = process.env,
  nowSeconds = Math.floor(Date.now() / 1000),
): StaffIdentity | null {
  if (!token) return null;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return null;
  let expected: string;
  try {
    expected = createHmac('sha256', sessionSecret(env)).update(payload).digest('base64url');
  } catch {
    return null;
  }
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: unknown; demo?: unknown; exp?: unknown; role?: unknown; userId?: unknown; displayName?: unknown; jti?: unknown; iat?: unknown;
    };
    if (typeof data.sub !== 'string' || typeof data.exp !== 'number' || data.exp <= nowSeconds) {
      return null;
    }
    // Fail closed: a token without a valid role is never promoted.
    if (!isStaffRole(data.role)) return null;
    if (typeof data.jti === 'string' && revokedJtis.has(data.jti)) return null;
    if (revokedBefore.has(data.sub) && typeof data.iat === 'number'
      && data.iat <= (revokedBefore.get(data.sub) ?? 0)) return null;
    return { username: data.sub, demo: data.demo === true, role: data.role, userId: typeof data.userId === 'string' ? data.userId : undefined, displayName: typeof data.displayName === 'string' ? data.displayName : undefined };
  } catch {
    return null;
  }
}

export function sessionCookieHeader(token: string, secure: boolean): string {
  return [
    `${SESSION_COOKIE}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${SESSION_TTL_SECONDS}`,
    ...(secure ? ['Secure'] : []),
  ].join('; ');
}

export function clearSessionCookieHeader(secure: boolean): string {
  return [
    `${SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=0',
    ...(secure ? ['Secure'] : []),
  ].join('; ');
}

export function staffFromRequest(request: Request): StaffIdentity | null {
  const cookie = request.headers.get('cookie') ?? '';
  const match = cookie.split(';').map((c) => c.trim())
    .find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  return verifySessionToken(match?.slice(SESSION_COOKIE.length + 1));
}

export function isSecureRequest(request: Request): boolean {
  return request.headers.get('x-forwarded-proto') === 'https'
    || new URL(request.url).protocol === 'https:';
}

/** Customer tracking verification: reference + phone must both match. */
export function phoneMatches(stored: string, supplied: string): boolean {
  const digits = (v: string) => v.replace(/\D/g, '').replace(/^94/, '0');
  const a = digits(stored);
  const b = digits(supplied);
  return a.length >= 9 && a === b;
}

/**
 * Session revocation (per-process; revoked_sessions table is the
 * production shape in migration 009). Logout revokes the token id;
 * password change revokes every session issued up to now for the user.
 */
const revokedJtis = new Set<string>();
const revokedBefore = new Map<string, number>();
export function revokeSessionToken(token: string | undefined): void {
  if (!token) return;
  try {
    const data = JSON.parse(Buffer.from(token.split('.')[0], 'base64url').toString('utf8')) as { jti?: unknown };
    if (typeof data.jti === 'string') {
      if (revokedJtis.size > 10_000) revokedJtis.clear();
      revokedJtis.add(data.jti);
    }
  } catch { /* malformed token: nothing to revoke */ }
}
export function revokeAllSessions(username: string, nowSeconds = Math.floor(Date.now() / 1000)): void {
  revokedBefore.set(username, nowSeconds);
}
export function sessionTokenFromRequest(request: Request): string | undefined {
  const cookie = request.headers.get('cookie') ?? '';
  const match = cookie.split(';').map((c) => c.trim())
    .find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  return match?.slice(SESSION_COOKIE.length + 1);
}
