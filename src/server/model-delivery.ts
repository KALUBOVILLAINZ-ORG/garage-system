import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Protected delivery for the licensed 3D background model.
 *
 * The optimized model is stored server-side only, split into
 * AES-256-GCM encrypted chunks (src/server/model-data/*.b64, custom
 * binary container, no model file extension, never in public/).
 * Chunks are served only with a short-lived HMAC-signed token bound
 * to the requesting user agent, same-origin/referer checks, rate
 * limits and no-store headers. The browser decrypts in memory and
 * parses directly — no downloadable model URL ever exists.
 *
 * Honest limit: anything rendered client-side can be recovered by a
 * determined attacker with devtools/memory inspection. This raises
 * the bar to "no direct download and no usable stand-alone file in
 * the network tab"; it is not absolute extraction-proofing.
 * See docs/ASSETS.md.
 */
export const MODEL_CHUNKS = [
  { iv: 'VF72OpowPY8dkt+j', bytes: 262160 },
  { iv: 'HvWEyWCNFvtTtsMS', bytes: 262160 },
  { iv: 'xIcblxiwhGRT6oI+', bytes: 262160 },
  { iv: 'WVeZsMUSDgqytQOd', bytes: 262160 },
  { iv: 'EFh85n7KW86l2MJT', bytes: 262160 },
  { iv: 'Jt8WXVPr5CuFoNrq', bytes: 262160 },
  { iv: 'kFQ5QIhomemcd9uO', bytes: 262160 },
  { iv: 'PWKYydFpPtzbCoDl', bytes: 262160 },
  { iv: 'W6QwGXEphyYLOeOI', bytes: 262160 },
  { iv: '7knaDZaRAo7mgrKx', bytes: 200072 },
] as const;

const TOKEN_TTL_MS = 60_000;

function secret(): string {
  return (
    process.env.MODEL_TOKEN_SECRET ||
    process.env.SESSION_SECRET ||
    'dev-only-model-token-secret-change-in-production'
  );
}

function uaHash(request: Request): string {
  return createHmac('sha256', secret())
    .update(request.headers.get('user-agent') || '')
    .digest('base64url')
    .slice(0, 16);
}

export function issueModelToken(request: Request, now = Date.now()): string {
  const payload = `${now + TOKEN_TTL_MS}.${uaHash(request)}`;
  const sig = createHmac('sha256', secret()).update(payload).digest('base64url');
  return `${Buffer.from(payload).toString('base64url')}.${sig}`;
}

export function verifyModelToken(
  request: Request,
  token: string | null,
  now = Date.now(),
): boolean {
  if (!token) return false;
  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) return false;
  let payload: string;
  try {
    payload = Buffer.from(payloadB64, 'base64url').toString('utf8');
  } catch {
    return false;
  }
  const expected = createHmac('sha256', secret()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  const [exp, ua] = payload.split('.');
  if (!exp || Number(exp) < now) return false;
  return ua === uaHash(request);
}

/** Same-origin fetch check: Sec-Fetch-Site when present, else referer host. */
export function sameOrigin(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site');
  if (site) return site === 'same-origin' || site === 'same-site';
  const referer = request.headers.get('referer');
  if (!referer) return false;
  try {
    return new URL(referer).host === new URL(request.url).host;
  } catch {
    return false;
  }
}
