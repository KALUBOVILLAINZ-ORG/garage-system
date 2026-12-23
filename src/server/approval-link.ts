import { createHmac, timingSafeEqual } from 'node:crypto';
import { demoLoginAllowed } from './auth.ts';

/** Signed, expiring customer estimate-approval links. Token binds booking
 * id + estimate total, so editing lines after sending invalidates approval
 * for the old total. No token is stored. Demo secret only outside prod. */
export type ApprovalTokenPayload = { bookingId: string; totalLkr: number; exp: number };
function secret(env: NodeJS.ProcessEnv): string {
  if (env.SESSION_SECRET && env.SESSION_SECRET.length >= 32) return env.SESSION_SECRET;
  if (demoLoginAllowed(env)) return 'demo-only-session-secret-do-not-use-in-production';
  throw new Error('SESSION_SECRET (32+ chars) is required in production.');
}
export function createApprovalToken(
  bookingId: string, totalLkr: number,
  env: NodeJS.ProcessEnv = process.env,
  nowSeconds = Math.floor(Date.now() / 1000), ttlSeconds = 7 * 24 * 3600,
): string {
  const payload = Buffer.from(JSON.stringify({
    bookingId, totalLkr, exp: nowSeconds + ttlSeconds,
  } satisfies ApprovalTokenPayload)).toString('base64url');
  const sig = createHmac('sha256', secret(env)).update(`approve:${payload}`).digest('base64url');
  return `${payload}.${sig}`;
}
export function verifyApprovalToken(
  token: string, env: NodeJS.ProcessEnv = process.env,
  nowSeconds = Math.floor(Date.now() / 1000),
): ApprovalTokenPayload | null {
  const [payload, sig, extra] = token.split('.');
  if (!payload || !sig || extra) return null;
  let expected: string;
  try {
    expected = createHmac('sha256', secret(env)).update(`approve:${payload}`).digest('base64url');
  } catch { return null; }
  const a = Buffer.from(sig); const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as ApprovalTokenPayload;
    if (typeof data.bookingId !== 'string' || !Number.isInteger(data.totalLkr)
      || typeof data.exp !== 'number' || data.exp <= nowSeconds) return null;
    return data;
  } catch { return null; }
}
