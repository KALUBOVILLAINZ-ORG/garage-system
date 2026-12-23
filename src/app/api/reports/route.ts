import { buildReport } from '@/lib/reports';import { reportCsv,bookingsCsv } from '@/lib/csv';import { todayIso } from '@/lib/format';
import { staffFromRequest } from '@/server/auth';import { getBookingsRepository } from '@/server/bookings-repository';
import { errorResponse, requirePermission } from '@/server/http';import { getOpsRepository } from '@/server/ops-repository';
export const dynamic='force-dynamic';
export async function GET(request:Request){try{requirePermission(staffFromRequest(request),'reports.view');const bookings=await getBookingsRepository().list();const ops=await getOpsRepository().get();const report=buildReport(bookings,ops.jobCards,todayIso());
const format=new URL(request.url).searchParams.get('format');
if(format==='csv')return new Response(reportCsv(report),{headers:{'Content-Type':'text/csv;charset=utf-8','Content-Disposition':`attachment; filename="garage-report-${report.date}.csv"`}});
if(format==='bookings-csv')return new Response(bookingsCsv(bookings),{headers:{'Content-Type':'text/csv;charset=utf-8','Content-Disposition':`attachment; filename="garage-bookings-${report.date}.csv"`}});
return Response.json({report});}catch(e){return errorResponse(e);}}
