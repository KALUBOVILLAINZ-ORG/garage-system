import {
  canCancel,
  nextStatus,
  validateBooking,
  type BookingInput,
  type BookingStatus,
} from '../lib/bookings.ts';
import { todayIso } from '../lib/format.ts';
import type { BookingsRepository } from './bookings-repository.ts';

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const INPUT_FIELDS = [
  'serviceId', 'customerName', 'phone', 'vehiclePlate',
  'vehicleModel', 'date', 'timeSlot', 'notes',
] as const;

export function parseBookingInput(body: unknown): BookingInput {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object.');
  }
  const record = body as Record<string, unknown>;
  const input = {} as BookingInput;
  for (const field of INPUT_FIELDS) {
    const value = record[field];
    if (value === undefined && (field === 'vehicleModel' || field === 'notes')) {
      input[field] = '';
    } else if (typeof value !== 'string') {
      throw new ApiError(400, `Field "${field}" must be a string.`);
    } else if (value.length > 500) {
      throw new ApiError(400, `Field "${field}" is too long.`);
    } else {
      input[field] = value;
    }
  }
  for (const field of ['privacyConsent', 'marketingOptIn'] as const) {
    const value = record[field];
    if (value === undefined) input[field] = false;
    else if (typeof value !== 'boolean') {
      throw new ApiError(400, `Field "${field}" must be a boolean.`);
    } else input[field] = value;
  }
  return input;
}

// Serialises check-then-create so parallel requests cannot both pass
// the capacity check for the last slot (race condition). Per-process;
// PostgreSQL deployments should also add an advisory lock per
// date+slot in the repository transaction (docs/SECURITY.md).
let createChain: Promise<unknown> = Promise.resolve();
export async function createBookingViaApi(
  repo: BookingsRepository,
  body: unknown,
  idempotencyKey?: string,
  today = todayIso(),
) {
  const run = async () => {
    const input = parseBookingInput(body);
    const existing = await repo.list({ date: input.date });
    const errors = validateBooking(input, existing, today);
    if (Object.keys(errors).length > 0) {
      const slotFull = errors.timeSlot?.includes('fully booked');
      throw new ApiError(slotFull ? 409 : 422, 'Booking validation failed.', errors);
    }
    return repo.create(input, idempotencyKey);
  };
  const result = createChain.then(run, run);
  createChain = result.catch(() => undefined);
  return result;
}

export async function transitionBooking(
  repo: BookingsRepository,
  id: string,
  action: unknown,
) {
  if (action !== 'advance' && action !== 'cancel') {
    throw new ApiError(400, 'Action must be "advance" or "cancel".');
  }
  const booking = await repo.get(id);
  if (!booking) throw new ApiError(404, 'Booking not found.');
  let status: BookingStatus | null;
  if (action === 'advance') {
    status = nextStatus(booking.status);
    if (!status) throw new ApiError(409, `Booking is ${booking.status} and cannot advance.`);
  } else {
    if (!canCancel(booking.status)) {
      throw new ApiError(409, `Booking is ${booking.status} and cannot be cancelled.`);
    }
    status = 'cancelled';
  }
  const updated = await repo.updateStatus(booking.id, status);
  if (!updated) throw new ApiError(404, 'Booking not found.');
  return updated;
}
