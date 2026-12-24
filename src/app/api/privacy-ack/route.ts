import { staffFromRequest } from '@/server/auth';
import { ApiError } from '@/server/booking-service';
import {
  assertSameOrigin, errorResponse, readJsonBody, requireStaff,
} from '@/server/http';
import { getOpsRepository } from '@/server/ops-repository';
import {
  getPrivacyAckRepository, staffPrivacyAckStatus,
} from '@/server/privacy-ack';
import { STAFF_PRIVACY_AGREEMENT_VERSION } from '@/lib/privacy-agreements';

export const dynamic = 'force-dynamic';

/** Staff-only: current Staff Privacy Agreement version + own ack status. */
export async function GET(request: Request) {
  try {
    const staff = staffFromRequest(request);
    requireStaff(staff);
    return Response.json(await staffPrivacyAckStatus(staff!.username));
  } catch (error) {
    return errorResponse(error);
  }
}

/** Staff-only: record acknowledgement of the exact current version. */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const staff = staffFromRequest(request);
    requireStaff(staff);
    const body = await readJsonBody(request) as Record<string, unknown>;
    if (body.version !== STAFF_PRIVACY_AGREEMENT_VERSION) {
      throw new ApiError(
        409,
        'Agreement version has changed. Reload and read the current Staff Privacy Agreement.',
      );
    }
    const ack = await getPrivacyAckRepository().record(
      staff!.username, STAFF_PRIVACY_AGREEMENT_VERSION,
    );
    await getOpsRepository().audit({
      actor: staff!.username, actorRole: staff!.role,
      action: 'privacy.staff-agreement.acknowledge',
      entity: 'staff', entityId: staff!.username,
      detail: { version: ack.version, acknowledgedAt: ack.acknowledgedAt },
    }).catch(() => {});
    return Response.json({ ack, required: false, version: ack.version });
  } catch (error) {
    return errorResponse(error);
  }
}
