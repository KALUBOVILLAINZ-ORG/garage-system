import { providerConfigured } from '@/lib/notifications';import { staffFromRequest } from '@/server/auth';
import { errorResponse, requirePermission } from '@/server/http';import { getOpsRepository } from '@/server/ops-repository';
export const dynamic='force-dynamic';
/** Outbox view. Sending requires provider config + worker; not implemented, never faked. */
export async function GET(request:Request){try{requirePermission(staffFromRequest(request),'booking.view');const ops=await getOpsRepository().get();return Response.json({providerConfigured:providerConfigured(process.env),outbox:ops.outbox});}catch(e){return errorResponse(e);}}
