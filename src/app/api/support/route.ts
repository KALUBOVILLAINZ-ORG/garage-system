import { makeSupportRequest, validateSupportInput } from '@/lib/support';
import { staffFromRequest } from '@/server/auth';
import { ApiError } from '@/server/booking-service';
import { assertSameOrigin, errorResponse, readJsonBody, requirePermission } from '@/server/http';
import { getOpsRepository } from '@/server/ops-repository';
import { clientKey, rateLimit } from '@/server/rate-limit';

export const dynamic = 'force-dynamic';

/**
 * Support channels: anyone can report an issue (rate-limited, consent
 * required, contact used only for follow-up). Staff with support.view
 * read and update the inbox. No other customer's data is exposed:
 * submitters only ever receive their own support reference.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const limit = rateLimit(clientKey(request, 'support'), 5, 10 * 60_000);
    if (!limit.allowed) {
      throw new ApiError(429, `Too many support requests. Retry in ${limit.retryAfterSeconds}s, or contact us by phone.`);
    }
    const body = await readJsonBody(request) as Record<string, unknown>;
    const error = validateSupportInput(body);
    if (error) throw new ApiError(422, error);
    const record = makeSupportRequest(body);
    const ops = getOpsRepository();
    const state = await ops.get();
    await ops.put({ supportRequests: [record, ...state.supportRequests].slice(0, 500) });
    await ops.audit({
      actor: 'customer', actorRole: 'customer', action: 'support.request',
      entity: 'support', entityId: record.id,
      detail: { category: record.category, hasReference: Boolean(record.reference) },
    }).catch(() => {});
    return Response.json(
      { id: record.id, message: 'Support request received. We will follow up through our support channels.' },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function GET(request: Request) {
  try {
    requirePermission(staffFromRequest(request), 'support.view');
    const state = await getOpsRepository().get();
    return Response.json({ requests: state.supportRequests });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const staff = requirePermission(staffFromRequest(request), 'support.view');
    const body = await readJsonBody(request) as Record<string, unknown>;
    const id = typeof body.id === 'string' ? body.id.slice(0, 60) : '';
    const status = body.status;
    if (!['new', 'in-progress', 'resolved'].includes(String(status))) {
      throw new ApiError(400, 'Choose a valid status.');
    }
    const staffNote = typeof body.staffNote === 'string' ? body.staffNote.slice(0, 500) : '';
    const ops = getOpsRepository();
    const state = await ops.get();
    if (!state.supportRequests.some((r) => r.id === id)) {
      throw new ApiError(404, 'Support request not found.');
    }
    const requests = state.supportRequests.map((r) => (
      r.id === id ? { ...r, status: status as typeof r.status, staffNote } : r
    ));
    await ops.put({ supportRequests: requests });
    await ops.audit({
      actor: staff.username, actorRole: staff.role, action: 'support.update',
      entity: 'support', entityId: id, detail: { status },
    }).catch(() => {});
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
