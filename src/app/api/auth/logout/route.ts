import { clearSessionCookieHeader, isSecureRequest } from '@/server/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  return Response.json(
    { ok: true },
    { headers: { 'Set-Cookie': clearSessionCookieHeader(isSecureRequest(request)) } },
  );
}
