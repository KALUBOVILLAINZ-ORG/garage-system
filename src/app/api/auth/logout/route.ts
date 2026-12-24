import { assertSameOrigin, errorResponse } from '@/server/http';
import { clearSessionCookieHeader, isSecureRequest, revokeSessionToken, sessionTokenFromRequest } from '@/server/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try { assertSameOrigin(request); } catch (error) { return errorResponse(error); }
  revokeSessionToken(sessionTokenFromRequest(request)); // stolen cookie dies at logout
  return Response.json(
    { ok: true },
    { headers: { 'Set-Cookie': clearSessionCookieHeader(isSecureRequest(request)) } },
  );
}
