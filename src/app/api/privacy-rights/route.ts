import { verifiedVehicleHistory } from '@/lib/bookings';
import { isRightsType, makeRightsRequest } from '@/lib/privacy';
import { phoneMatches, staffFromRequest } from '@/server/auth';
import { ApiError } from '@/server/booking-service';
import { getBookingsRepository } from '@/server/bookings-repository';
import { assertSameOrigin, errorResponse, readJsonBody, requirePermission } from '@/server/http';
import { getOpsRepository } from '@/server/ops-repository';
import { clientKey, lockoutStatus, rateLimit, recordFailure, recordSuccess } from '@/server/rate-limit';

export const dynamic = 'force-dynamic';

/**
 * Privacy rights under Sri Lanka's PDPA.
 * POST: customer verified by reference + phone (same proof as
 * tracking). Access returns only that customer's own data; other
 * request types are queued for staff review — erasure is never an
 * instant delete because financial records may have a legal
 * retention duty, and staff must explain any refusal.
 * GET/PATCH: staff with privacy.rights permission (owner/manager).
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const lockKey = clientKey(request, 'rights-fail');
    const lock = lockoutStatus(lockKey);
    if (lock.locked) throw new ApiError(429, `Too many failed attempts. Retry in ${lock.retryAfterSeconds}s.`);
    const limit = rateLimit(clientKey(request, 'rights'), 10, 10 * 60_000);
    if (!limit.allowed) throw new ApiError(429, `Too many requests. Retry in ${limit.retryAfterSeconds}s.`);
    const body = await readJsonBody(request) as Record<string, unknown>;
    const reference = typeof body.reference === 'string' ? body.reference.trim().slice(0, 40) : '';
    const phone = typeof body.phone === 'string' ? body.phone.slice(0, 30) : '';
    const note = typeof body.note === 'string' ? body.note.slice(0, 500) : '';
    if (!isRightsType(body.type)) throw new ApiError(400, 'Choose a valid request type.');
    const repo = getBookingsRepository();
    const booking = await repo.get(reference);
    if (!booking || booking.source === 'seed' || booking.reference !== reference
      || !phoneMatches(booking.phone, phone)) {
      recordFailure(lockKey);
      throw new ApiError(404, 'No booking matches that reference and phone.');
    }
    recordSuccess(lockKey);
    const ops = getOpsRepository();
    const state = await ops.get();
    const requestRecord = makeRightsRequest(body.type, reference, note);
    await ops.put({ rightsRequests: [requestRecord, ...state.rightsRequests] });
    await ops.audit({
      actor: 'customer', actorRole: 'customer', action: `privacy.rights.${body.type}`,
      entity: 'privacy-rights', entityId: requestRecord.id,
      detail: { reference },
    }).catch(() => {});

    if (body.type === 'access') {
      const all = await repo.list({});
      const history = verifiedVehicleHistory(all.filter((b) => b.source !== 'seed'), booking);
      return Response.json({
        request: requestRecord,
        export: {
          exportedAt: new Date().toISOString(),
          booking,
          history,
          note: 'Your booking data held for this reference and vehicle. Job/invoice records are provided by staff review if requested.',
        },
      }, { status: 201 });
    }
    return Response.json({
      request: requestRecord,
      message: body.type === 'erasure'
        ? 'Erasure request queued for review. Records the law requires us to keep (for example invoices) may be retained for the statutory period; staff will explain what was erased and what must be kept, and why.'
        : body.type === 'marketing-opt-out'
          ? 'Marketing opt-out recorded. You will still receive messages about your own booking.'
          : 'Request queued for staff review. We will respond using the phone number on your booking.',
    }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function GET(request: Request) {
  try {
    const staff = requirePermission(staffFromRequest(request), 'privacy.rights');
    const ops = getOpsRepository();
    const state = await ops.get();
    await ops.audit({
      actor: staff.username, actorRole: staff.role, action: 'privacy.rights.list.view',
      entity: 'privacy-rights', entityId: 'list', detail: { count: state.rightsRequests.length },
    }).catch(() => {});
    return Response.json({ requests: state.rightsRequests });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const staff = requirePermission(staffFromRequest(request), 'privacy.rights');
    const body = await readJsonBody(request) as Record<string, unknown>;
    const id = typeof body.id === 'string' ? body.id : '';
    const status = body.status;
    if (!id || !['queued', 'in-review', 'completed', 'refused-with-reason'].includes(String(status))) {
      throw new ApiError(400, 'Valid id and status are required.');
    }
    const staffNote = typeof body.staffNote === 'string' ? body.staffNote.slice(0, 500) : '';
    if (status === 'refused-with-reason' && staffNote.trim().length < 10) {
      throw new ApiError(422, 'A refusal must record the reason (10+ characters) so it can be explained to the customer.');
    }
    const ops = getOpsRepository();
    const state = await ops.get();
    const existing = state.rightsRequests.find((r) => r.id === id);
    if (!existing) throw new ApiError(404, 'Rights request not found.');
    const updated = {
      ...existing,
      status: status as typeof existing.status,
      staffNote,
      completedAt: status === 'completed' || status === 'refused-with-reason'
        ? new Date().toISOString() : null,
    };
    await ops.put({
      rightsRequests: state.rightsRequests.map((r) => (r.id === id ? updated : r)),
    });
    await ops.audit({
      actor: staff.username, actorRole: staff.role, action: 'privacy.rights.update',
      entity: 'privacy-rights', entityId: id, detail: { status },
    }).catch(() => {});
    return Response.json({ request: updated });
  } catch (error) {
    return errorResponse(error);
  }
}
