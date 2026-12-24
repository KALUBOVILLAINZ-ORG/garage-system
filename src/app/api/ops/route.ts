import { staffFromRequest } from '@/server/auth';import { ApiError } from '@/server/booking-service';
import { assertSameOrigin, errorResponse, readJsonBody, requirePermission } from '@/server/http';
import { getOpsRepository, validateOpsPatch } from '@/server/ops-repository';
export const dynamic='force-dynamic';
export async function GET(request:Request){try{requirePermission(staffFromRequest(request),'booking.view');const repo=getOpsRepository();return Response.json({dataMode:repo.mode,ops:await repo.get()});}catch(e){return errorResponse(e);}}
export async function PUT(request:Request){try{assertSameOrigin(request);const staff=staffFromRequest(request);const body=await readJsonBody(request,262_144);let patch;try{patch=validateOpsPatch(body);}catch(err){throw new ApiError(422,err instanceof Error?err.message:'Invalid ops payload.');}
 if(patch.settings)requirePermission(staff,'settings.edit');
 if(patch.inventory)requirePermission(staff,'inventory.edit');
 if(patch.jobCards)requirePermission(staff,'jobcard.edit');
 const repo=getOpsRepository();const ops=await repo.put(patch);
 await repo.audit({actor:staff!.username,actorRole:staff!.role,action:'ops.update',entity:'ops',entityId:Object.keys(patch).join(','),detail:{keys:Object.keys(patch)}}).catch(()=>{});
 return Response.json({dataMode:repo.mode,ops});}catch(e){return errorResponse(e);}}
