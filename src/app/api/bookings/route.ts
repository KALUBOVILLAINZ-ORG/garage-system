import { STATUS_FLOW, type BookingStatus } from '@/lib/bookings';
import { staffFromRequest } from '@/server/auth';
import { ApiError, createBookingViaApi } from '@/server/booking-service';
import { getBookingsRepository } from '@/server/bookings-repository';
import { errorResponse, maskBookingForRole, readJsonBody, requirePermission } from '@/server/http';
import { clientKey, rateLimit } from '@/server/rate-limit';
import { notificationFor } from '@/lib/notifications';
import { getOpsRepository } from '@/server/ops-repository';

export const dynamic = 'force-dynamic';

/**
 * Booking API. Listing all bookings is staff-only; creating a booking is
 * public (customer request) but rate-limited and size-limited. Customer
 * tracking goes through POST /api/track (reference + phone).
 */
export async function GET(request: Request) {
  try {
    const staff = requirePermission(staffFromRequest(request),'booking.view');
    const params = new URL(request.url).searchParams;
    const status = params.get('status') ?? undefined;
    if (status && ![...STATUS_FLOW, 'cancelled'].includes(status as BookingStatus)) {
      throw new ApiError(400, `Unknown status "${status}".`);
    }
    const query = params.get('q') ?? undefined;
    if (query && query.length > 100) throw new ApiError(400, 'Search query is too long.');
    const repo = getBookingsRepository();
    const bookings = await repo.list({
      status: status as BookingStatus | undefined,
      date: params.get('date') ?? undefined,
      query,
    });
    await getOpsRepository().audit({actor:staff.username,actorRole:staff.role,action:'booking.list.view',entity:'booking',entityId:'list',detail:{count:bookings.length,masked:staff.role==='mechanic'}}).catch(()=>{});
    return Response.json({ dataMode: repo.mode, bookings: bookings.map((b) => maskBookingForRole(b, staff.role)) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const limit = rateLimit(clientKey(request, 'booking-create'), 20, 10 * 60_000);
    if (!limit.allowed) {
      throw new ApiError(429, `Too many booking attempts. Retry in ${limit.retryAfterSeconds}s.`);
    }
    const body = await readJsonBody(request);
    const idempotencyKey =
      request.headers.get('idempotency-key')?.slice(0, 120) ??
      (body && typeof body === 'object'
        ? String((body as Record<string, unknown>).idempotencyKey ?? '').slice(0, 120) || undefined
        : undefined);
    const repo = getBookingsRepository();
    const { booking, created } = await createBookingViaApi(repo, body, idempotencyKey);
    if (created) await getOpsRepository().enqueue(notificationFor(booking, 'booking-confirmation')).catch(() => {});
    return Response.json(
      { dataMode: repo.mode, booking },
      { status: created ? 201 : 200 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
