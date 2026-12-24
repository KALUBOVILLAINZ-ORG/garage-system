import { ApiError } from './booking-service.ts';
import { assertSafeJson, downloadHeaders } from '../lib/file-security.ts';
export { downloadHeaders };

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
  // Reject non-JSON content types on mutations (form-post CSRF/smuggling).
  const contentType = request.headers.get('content-type') ?? '';
  if (text && !contentType.toLowerCase().includes('application/json')) {
    throw new ApiError(415, 'Content-Type must be application/json.');
  }
  try {
    const value = JSON.parse(text) as unknown;
    assertSafeJson(value); // prototype-pollution keys / deep nesting
    return value;
  } catch (error) {
    if (error instanceof Error && /forbidden|nested|too large/.test(error.message)) {
      throw new ApiError(400, error.message);
    }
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
  // Redacted server log: never write tokens, passwords or phone numbers.
  console.error(redactForLog(error instanceof Error ? error.message : String(error)));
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

export function redactForLog(text: string): string {
  return text
    .replace(/(password|token|secret|authorization)[^\s]*/gi, '$1=[redacted]')
    .replace(/\b(?:\+?94|0)7\d{8}\b/g, '[phone]')
    .slice(0, 500);
}
