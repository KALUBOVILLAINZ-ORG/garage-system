import { staffFromRequest } from '@/server/auth';import { errorResponse, requirePermission } from '@/server/http';
import { getOpsRepository } from '@/server/ops-repository';
export const dynamic='force-dynamic';
export async function GET(request:Request){try{requirePermission(staffFromRequest(request),'audit.view');
 const limit=Math.min(500,Math.max(1,Number(new URL(request.url).searchParams.get('limit')??100)||100));
 return Response.json({audit:await getOpsRepository().listAudit(limit)});}catch(e){return errorResponse(e);}}
