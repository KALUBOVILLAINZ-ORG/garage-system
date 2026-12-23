import { verifiedVehicleHistory } from '@/lib/bookings';
import { phoneMatches } from '@/server/auth';
import { ApiError } from '@/server/booking-service';
import { getBookingsRepository } from '@/server/bookings-repository';
import { errorResponse, readJsonBody } from '@/server/http';
import { clientKey, lockoutStatus, rateLimit, recordFailure, recordSuccess } from '@/server/rate-limit';

export const dynamic = 'force-dynamic';

/**
 * Customer tracking: reference + phone must both match. Wrong pairs get
 * the same 404 as unknown references so the endpoint cannot be used to
 * enumerate bookings.
 */
export async function POST(request: Request) {
  try {
    const lockKey = clientKey(request, 'track-fail');
    const lock = lockoutStatus(lockKey);
    if (lock.locked) throw new ApiError(429, `Too many failed tracking attempts. Retry in ${lock.retryAfterSeconds}s.`);
    const limit = rateLimit(clientKey(request, 'track'), 20, 5 * 60_000);
    if (!limit.allowed) {
      throw new ApiError(429, `Too many tracking attempts. Retry in ${limit.retryAfterSeconds}s.`);
    }
    const body = await readJsonBody(request) as Record<string, unknown>;
    const reference = typeof body.reference === 'string' ? body.reference.trim().slice(0, 40) : '';
    const phone = typeof body.phone === 'string' ? body.phone.slice(0, 30) : '';
    if (!reference || !phone) {
      throw new ApiError(400, 'Reference and phone are required.');
    }
    const repo = getBookingsRepository();
    const booking = await repo.get(reference);
    if (!booking || booking.source === 'seed' || booking.reference !== reference || !phoneMatches(booking.phone, phone)) {
      recordFailure(lockKey);
      throw new ApiError(404, 'No booking matches that reference and phone.');
    }
    recordSuccess(lockKey);
    const all = await repo.list({});
    const history = verifiedVehicleHistory(all.filter((b) => b.source !== 'seed'), booking);
    return Response.json({ dataMode: repo.mode, booking, history });
  } catch (error) {
    return errorResponse(error);
  }
}
