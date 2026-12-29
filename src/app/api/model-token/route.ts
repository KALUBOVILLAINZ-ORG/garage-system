import { issueModelToken, MODEL_CHUNKS, sameOrigin } from '@/server/model-delivery';
import { clientKey, rateLimit } from '@/server/rate-limit';

export const dynamic = 'force-dynamic';

/** Short-lived signed token for encrypted model chunk delivery. */
export function GET(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({ error: 'forbidden' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }
  const limit = rateLimit(clientKey(request, 'model-token'), 20, 60_000);
  if (!limit.allowed) {
    return Response.json({ error: 'rate_limited' }, { status: 429, headers: { 'Cache-Control': 'no-store', 'Retry-After': String(limit.retryAfterSeconds) } });
  }
  return Response.json(
    { token: issueModelToken(request), chunks: MODEL_CHUNKS },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
