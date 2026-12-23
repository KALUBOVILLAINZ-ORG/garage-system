import { STATUS_FLOW, type BookingStatus } from '@/lib/bookings';
import { ApiError, createBookingViaApi } from '@/server/booking-service';
import { getBookingsRepository } from '@/server/bookings-repository';

export const dynamic = 'force-dynamic';

/**
 * Demo API: unauthenticated. Before exposing a real deployment, staff
 * mutations and customer data must sit behind real authentication and
 * authorisation. See README "Demo vs production".
 */
function errorResponse(error: unknown) {
  if (error instanceof ApiError) {
    return Response.json(
      { error: error.message, details: error.details ?? null },
      { status: error.status },
    );
  }
  console.error(error);
  return Response.json({ error: 'Internal server error.' }, { status: 500 });
}

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const status = params.get('status') ?? undefined;
    if (status && ![...STATUS_FLOW, 'cancelled'].includes(status as BookingStatus)) {
      throw new ApiError(400, `Unknown status "${status}".`);
    }
    const repo = getBookingsRepository();
    const bookings = await repo.list({
      status: status as BookingStatus | undefined,
      date: params.get('date') ?? undefined,
      query: params.get('q') ?? undefined,
    });
    return Response.json({ dataMode: repo.mode, bookings });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ApiError(400, 'Request body must be valid JSON.');
    }
    const idempotencyKey =
      request.headers.get('idempotency-key') ??
      (body && typeof body === 'object'
        ? String((body as Record<string, unknown>).idempotencyKey ?? '') || undefined
        : undefined);
    const repo = getBookingsRepository();
    const { booking, created } = await createBookingViaApi(repo, body, idempotencyKey);
    return Response.json(
      { dataMode: repo.mode, booking },
      { status: created ? 201 : 200 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
