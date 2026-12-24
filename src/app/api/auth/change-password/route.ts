import { clearSessionCookieHeader, isSecureRequest, revokeAllSessions, staffFromRequest } from '@/server/auth';
import { ApiError } from '@/server/booking-service';
import { assertSameOrigin, errorResponse, readJsonBody, requireStaff } from '@/server/http';
import { getOpsRepository } from '@/server/ops-repository';
import { getStaffUsersRepository } from '@/server/staff-users';

export const dynamic = 'force-dynamic';
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const staff = staffFromRequest(request);
    requireStaff(staff);
    const body = await readJsonBody(request) as Record<string, unknown>;
    let ok = false;
    try {
      ok = await getStaffUsersRepository().changePassword(
        staff!.username, String(body.currentPassword ?? ''), String(body.newPassword ?? ''));
    } catch (err) { throw new ApiError(422, err instanceof Error ? err.message : 'Invalid password.'); }
    if (!ok) throw new ApiError(401, 'Current password is incorrect (env/demo accounts cannot change password here).');
    await getOpsRepository().audit({
      actor: staff!.username, actorRole: staff!.role, action: 'auth.password-change',
      entity: 'staff', entityId: staff!.username, detail: {},
    }).catch(() => {});
    revokeAllSessions(staff!.username); // every other session must sign in again
    return Response.json({ ok: true }, { headers: { 'Set-Cookie': clearSessionCookieHeader(isSecureRequest(request)) } });
  } catch (e) { return errorResponse(e); }
}
