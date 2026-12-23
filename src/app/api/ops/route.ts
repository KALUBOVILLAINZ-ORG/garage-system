import { staffFromRequest } from '@/server/auth';import { ApiError } from '@/server/booking-service';
import { errorResponse, readJsonBody, requireStaff } from '@/server/http';
import { getOpsRepository, validateOpsPatch } from '@/server/ops-repository';
export const dynamic='force-dynamic';
export async function GET(request:Request){try{requireStaff(staffFromRequest(request));const repo=getOpsRepository();return Response.json({dataMode:repo.mode,ops:await repo.get()});}catch(e){return errorResponse(e);}}
export async function PUT(request:Request){try{requireStaff(staffFromRequest(request));const body=await readJsonBody(request,262_144);let patch;try{patch=validateOpsPatch(body);}catch(err){throw new ApiError(422,err instanceof Error?err.message:'Invalid ops payload.');}const repo=getOpsRepository();return Response.json({dataMode:repo.mode,ops:await repo.put(patch)});}catch(e){return errorResponse(e);}}
