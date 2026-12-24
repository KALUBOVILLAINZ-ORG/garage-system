import { phoneMatches, staffFromRequest } from '@/server/auth';
import { ApiError, transitionBooking } from '@/server/booking-service';
import { getBookingsRepository } from '@/server/bookings-repository';
import { assertSameOrigin, errorResponse, maskBookingForRole, readJsonBody, requirePermission } from '@/server/http';
import { clientKey, rateLimit } from '@/server/rate-limit';
import { notificationFor } from '@/lib/notifications';
import { getOpsRepository } from '@/server/ops-repository';

export const dynamic = 'force-dynamic';

/** Staff-only read (masked by role). Customers use POST /api/track so no phone ever travels in a URL. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const repo = getBookingsRepository();
    const booking = await repo.get(decodeURIComponent(id));
    if (!booking) throw new ApiError(404, 'Booking not found.');
    const staff = requirePermission(staffFromRequest(request), 'booking.view');
    await getOpsRepository().audit({actor:staff.username,actorRole:staff.role,action:'booking.view',entity:'booking',entityId:booking.reference,detail:{masked:staff.role==='mechanic'}}).catch(()=>{});
    return Response.json({ dataMode: repo.mode, booking: maskBookingForRole(booking, staff.role) });
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * Body: { "action": "advance" | "cancel", "phone"?: string }
 * advance is staff-only. cancel is staff, or the customer proving
 * reference + phone.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const limit = rateLimit(clientKey(request, 'booking-patch'), 60, 10 * 60_000);
    if (!limit.allowed) {
      throw new ApiError(429, `Too many updates. Retry in ${limit.retryAfterSeconds}s.`);
    }
    const { id } = await params;
    const body = await readJsonBody(request) as Record<string, unknown>;
    const action = body.action;
    const staff = staffFromRequest(request);
    const repo = getBookingsRepository();
    if (action === 'advance') {
      requirePermission(staff,'booking.advance');
    } else if (action === 'cancel' && !staff) {
      const booking = await repo.get(decodeURIComponent(id));
      const phone = typeof body.phone === 'string' ? body.phone : '';
      if (!booking || booking.source === 'seed' || !phoneMatches(booking.phone, phone)) {
        throw new ApiError(404, 'Booking not found.');
      }
    }
    const booking = await transitionBooking(repo, decodeURIComponent(id), action);
    if (staff) await getOpsRepository().audit({actor:staff.username,actorRole:staff.role,action:`booking.${String(action)}`,entity:'booking',entityId:booking.reference,detail:{status:booking.status}}).catch(()=>{});
    await getOpsRepository().enqueue(notificationFor(booking, booking.status === 'ready' ? 'ready-for-collection' : 'status-change')).catch(() => {});
    return Response.json({ dataMode: repo.mode, booking: staff ? maskBookingForRole(booking, staff.role) : booking });
  } catch (error) {
    return errorResponse(error);
  }
}
