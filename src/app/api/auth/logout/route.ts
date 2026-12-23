import { assertSameOrigin, errorResponse } from '@/server/http';
import { clearSessionCookieHeader, isSecureRequest } from '@/server/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try { assertSameOrigin(request); } catch (error) { return errorResponse(error); }
  return Response.json(
    { ok: true },
    { headers: { 'Set-Cookie': clearSessionCookieHeader(isSecureRequest(request)) } },
  );
}
