import { staffFromRequest } from '@/server/auth';
import { ApiError } from '@/server/booking-service';
import { assertSameOrigin, errorResponse, readJsonBody, requirePermission } from '@/server/http';
import { getOpsRepository } from '@/server/ops-repository';
import { getStaffUsersRepository } from '@/server/staff-users';
import { isStaffRole } from '@/lib/roles';

export const dynamic = 'force-dynamic';

/** Owner-only (staff.manage) staff account management. Demo-labelled. */
export async function GET(request: Request) {
  try {
    requirePermission(staffFromRequest(request), 'staff.manage');
    const repo = getStaffUsersRepository();
    return Response.json({ dataMode: repo.mode, users: await repo.list() });
  } catch (e) { return errorResponse(e); }
}
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const staff = requirePermission(staffFromRequest(request), 'staff.manage');
    const body = await readJsonBody(request) as Record<string, unknown>;
    const repo = getStaffUsersRepository();
    let user;
    try {
      user = await repo.create({
        username: String(body.username ?? ''), displayName: String(body.displayName ?? ''),
        role: body.role as never, password: String(body.password ?? ''),
      });
    } catch (err) { throw new ApiError(422, err instanceof Error ? err.message : 'Invalid user.'); }
    await getOpsRepository().audit({
      actor: staff.username, actorRole: staff.role, action: 'staff-user.create',
      entity: 'staff_user', entityId: user.id, detail: { username: user.username, role: user.role },
    }).catch(() => {});
    return Response.json({ dataMode: repo.mode, user }, { status: 201 });
  } catch (e) { return errorResponse(e); }
}
export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const staff = requirePermission(staffFromRequest(request), 'staff.manage');
    const body = await readJsonBody(request) as Record<string, unknown>;
    const id = String(body.id ?? '');
    if (!id) throw new ApiError(422, 'User id is required.');
    const repo = getStaffUsersRepository();
    let user = null;
    try {
      if (typeof body.active === 'boolean') user = await repo.setActive(id, body.active);
      if (body.role !== undefined) {
        if (!isStaffRole(body.role)) throw new ApiError(422, 'Choose a valid role.');
        user = await repo.setRole(id, body.role);
      }
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(422, err instanceof Error ? err.message : 'Update failed.');
    }
    if (!user) throw new ApiError(404, 'Staff user not found.');
    await getOpsRepository().audit({
      actor: staff.username, actorRole: staff.role, action: 'staff-user.update',
      entity: 'staff_user', entityId: user.id, detail: { active: user.active, role: user.role },
    }).catch(() => {});
    return Response.json({ dataMode: repo.mode, user });
  } catch (e) { return errorResponse(e); }
}
