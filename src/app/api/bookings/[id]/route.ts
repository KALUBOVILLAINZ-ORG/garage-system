import { ApiError, transitionBooking } from '@/server/booking-service';
import { getBookingsRepository } from '@/server/bookings-repository';

export const dynamic = 'force-dynamic';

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

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const repo = getBookingsRepository();
    const booking = await repo.get(decodeURIComponent(id));
    if (!booking) throw new ApiError(404, 'Booking not found.');
    return Response.json({ dataMode: repo.mode, booking });
  } catch (error) {
    return errorResponse(error);
  }
}

/** Body: { "action": "advance" | "cancel" } — demo-only, unauthenticated. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ApiError(400, 'Request body must be valid JSON.');
    }
    const action =
      body && typeof body === 'object'
        ? (body as Record<string, unknown>).action
        : undefined;
    const repo = getBookingsRepository();
    const booking = await transitionBooking(repo, decodeURIComponent(id), action);
    return Response.json({ dataMode: repo.mode, booking });
  } catch (error) {
    return errorResponse(error);
  }
}
