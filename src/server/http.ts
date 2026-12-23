import { ApiError } from './booking-service.ts';

export const MAX_BODY_BYTES = 16_384;

export async function readJsonBody(request: Request, maxBytes = MAX_BODY_BYTES): Promise<unknown> {
  const length = Number(request.headers.get('content-length') ?? 0);
  if (length > maxBytes) {
    throw new ApiError(413, 'Request body is too large.');
  }
  const text = await request.text();
  if (text.length > maxBytes) {
    throw new ApiError(413, 'Request body is too large.');
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApiError(400, 'Request body must be valid JSON.');
  }
}

export function errorResponse(error: unknown): Response {
  if (error instanceof ApiError) {
    return Response.json(
      { error: error.message, details: error.details ?? null },
      { status: error.status },
    );
  }
  console.error(error);
  return Response.json({ error: 'Internal server error.' }, { status: 500 });
}

export function requireStaff(identity: unknown): asserts identity {
  if (!identity) throw new ApiError(401, 'Staff sign-in required.');
}

import { can, type Permission } from '../lib/roles.ts';
import type { StaffIdentity } from './auth.ts';
export function requirePermission(identity: StaffIdentity | null, permission: Permission): StaffIdentity {
  requireStaff(identity);
  if (!can(identity.role, permission)) throw new ApiError(403, `Your role (${identity.role}) cannot do this (${permission}). Roles are a proposal pending validation.`);
  return identity;
}

/**
 * CSRF defence for cookie-authenticated mutations: the session cookie
 * is SameSite=Lax, and state-changing staff requests must also come
 * from the same origin (Origin/Referer host must match Host when sent).
 * Requests with no Origin/Referer (non-browser clients) are allowed;
 * browsers always send Origin on POST/PATCH/PUT/DELETE fetches.
 */
export function assertSameOrigin(request: Request): void {
  if (request.method === 'GET' || request.method === 'HEAD') return;
  const host = request.headers.get('host');
  const origin = request.headers.get('origin') ?? request.headers.get('referer');
  if (!host || !origin) return;
  let originHost: string;
  try { originHost = new URL(origin).host; } catch {
    throw new ApiError(403, 'Cross-origin request refused.');
  }
  if (originHost !== host) throw new ApiError(403, 'Cross-origin request refused.');
}

import { maskName, maskPhone } from '../lib/privacy.ts';
import type { Booking } from '../lib/bookings.ts';

/**
 * Data minimisation for staff lists: roles without
 * customer.contact.view (e.g. mechanic) see plate/job/status with
 * masked name and phone. The full record stays server-side.
 */
export function maskBookingForRole(booking: Booking, role: string): Booking {
  if (can(role, 'customer.contact.view')) return booking;
  return {
    ...booking,
    customerName: maskName(booking.customerName),
    phone: maskPhone(booking.phone),
    notes: '',
  };
}
