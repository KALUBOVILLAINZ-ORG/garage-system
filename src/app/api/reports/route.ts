import { buildReport } from '@/lib/reports';import { todayIso } from '@/lib/format';
import { staffFromRequest } from '@/server/auth';import { getBookingsRepository } from '@/server/bookings-repository';
import { errorResponse, requirePermission } from '@/server/http';import { getOpsRepository } from '@/server/ops-repository';
export const dynamic='force-dynamic';
export async function GET(request:Request){try{requirePermission(staffFromRequest(request),'reports.view');const bookings=await getBookingsRepository().list();const ops=await getOpsRepository().get();return Response.json({report:buildReport(bookings,ops.jobCards,todayIso())});}catch(e){return errorResponse(e);}}
