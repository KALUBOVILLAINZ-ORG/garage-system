import { staffFromRequest } from '@/server/auth';
import { ApiError } from '@/server/booking-service';
import { assertSameOrigin, errorResponse, readJsonBody, requirePermission } from '@/server/http';
import { validateExport } from '@/lib/export';
export const dynamic='force-dynamic';
/** Validate-only backup import check (owner). Applying a restore is a
 * deliberate separate step; nothing is mutated here. */
export async function POST(request:Request){try{assertSameOrigin(request);
 requirePermission(staffFromRequest(request),'data.export');
 const body=await readJsonBody(request,1_048_576);
 const result=validateExport(body);
 if(!result.ok)throw new ApiError(422,result.error);
 return Response.json({ok:true,counts:result.counts,dataMode:result.payload.dataMode,
  exportedAt:result.payload.exportedAt,
  note:'Validated only — restore not applied. Review counts before any restore.'});
}catch(e){return errorResponse(e);}}
