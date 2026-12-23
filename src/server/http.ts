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
