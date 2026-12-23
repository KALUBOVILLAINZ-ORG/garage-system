import { deriveCustomers } from '@/lib/customers';import { buildExport } from '@/lib/export';
import { staffFromRequest } from '@/server/auth';import { getBookingsRepository } from '@/server/bookings-repository';
import { errorResponse, requirePermission } from '@/server/http';import { getOpsRepository } from '@/server/ops-repository';
export const dynamic='force-dynamic';
/** Owner-only full data export/backup JSON. */
export async function GET(request:Request){try{const staff=requirePermission(staffFromRequest(request),'data.export');
 const bookings=await getBookingsRepository().list();const opsRepo=getOpsRepository();const ops=await opsRepo.get();
 await opsRepo.audit({actor:staff.username,actorRole:staff.role,action:'data.export',entity:'export',entityId:'full',detail:{bookings:bookings.length}});
 const payload=buildExport({dataMode:opsRepo.mode,bookings,ops,customers:deriveCustomers(bookings),audit:await opsRepo.listAudit(200)});
 return new Response(JSON.stringify(payload,null,2),{headers:{'Content-Type':'application/json','Content-Disposition':`attachment; filename="garage-export-${payload.exportedAt.slice(0,10)}.json"`}});
 }catch(e){return errorResponse(e);}}
