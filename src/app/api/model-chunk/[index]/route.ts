import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { MODEL_CHUNKS, sameOrigin, verifyModelToken } from '@/server/model-delivery';
import { clientKey, rateLimit } from '@/server/rate-limit';

export const dynamic = 'force-dynamic';

/**
 * Serves one AES-GCM encrypted model chunk. No token, wrong origin,
 * expired token or rate-limit excess = no bytes. Response is an
 * opaque binary container with no-store caching; it is not a usable
 * model file on its own. See docs/ASSETS.md.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ index: string }> },
) {
  const noStore = { 'Cache-Control': 'no-store' };
  if (!sameOrigin(request)) {
    return Response.json({ error: 'forbidden' }, { status: 403, headers: noStore });
  }
  const token = new URL(request.url).searchParams.get('t');
  if (!verifyModelToken(request, token)) {
    return Response.json({ error: 'unauthorized' }, { status: 401, headers: noStore });
  }
  const limit = rateLimit(clientKey(request, 'model-chunk'), 60, 60_000);
  if (!limit.allowed) {
    return Response.json({ error: 'rate_limited' }, { status: 429, headers: { ...noStore, 'Retry-After': String(limit.retryAfterSeconds) } });
  }
  const { index } = await params;
  const i = Number(index);
  if (!Number.isInteger(i) || i < 0 || i >= MODEL_CHUNKS.length) {
    return Response.json({ error: 'not_found' }, { status: 404, headers: noStore });
  }
  // Encrypted chunks are stored base64-encoded server-side only.
  const file = path.join(process.cwd(), 'src/server/model-data', `chunk-${i}.b64`);
  const data = Buffer.from(await readFile(file, 'utf8'), 'base64');
  return new Response(new Uint8Array(data), {
    headers: {
      ...noStore,
      'Content-Type': 'application/octet-stream',
      'Content-Length': String(data.length),
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline',
    },
  });
}
