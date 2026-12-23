import { consumeApprovalToken, verifyApprovalToken } from '@/server/approval-link';
import { ApiError } from '@/server/booking-service';
import { getBookingsRepository } from '@/server/bookings-repository';
import { assertSameOrigin, errorResponse, readJsonBody } from '@/server/http';
import { getOpsRepository } from '@/server/ops-repository';
import { jobTotals, setApproval } from '@/lib/job-card';
import { clientKey, rateLimit } from '@/server/rate-limit';
export const dynamic='force-dynamic';
async function load(token:string){
 const payload=verifyApprovalToken(token);
 if(!payload)throw new ApiError(404,'Approval link is invalid or expired.');
 const booking=await getBookingsRepository().get(payload.bookingId);
 if(!booking)throw new ApiError(404,'Booking not found.');
 const repo=getOpsRepository();const ops=await repo.get();const card=ops.jobCards[booking.id];
 if(!card)throw new ApiError(404,'Estimate not found.');
 const totals=jobTotals(card,ops.settings.tax);
 if(totals.totalLkr!==payload.totalLkr)
  throw new ApiError(409,'Estimate changed since this link was sent. Ask the garage for a new link.');
 return {payload,booking,repo,ops,card,totals};}
export async function GET(_request:Request,{params}:{params:Promise<{token:string}>}){
 try{const {token}=await params;const {booking,card,totals}=await load(token);
  return Response.json({reference:booking.reference,serviceId:booking.serviceId,
   vehiclePlate:booking.vehiclePlate,approval:card.approval,lines:card.lines,totals,
   demoNote:'Demo estimate. Pay at the garage; no online card payment.'},{headers:{'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}});
 }catch(e){return errorResponse(e);}}
export async function POST(request:Request,{params}:{params:Promise<{token:string}>}){
 try{assertSameOrigin(request);const limit=rateLimit(clientKey(request,'approve'),20,5*60_000);
  if(!limit.allowed)throw new ApiError(429,'Too many attempts. Try again later.');
  const {token}=await params;const {payload,booking,repo,ops,card,totals}=await load(token);
  const body=await readJsonBody(request) as Record<string,unknown>;
  const decision=body.decision;
  if(decision!=='approved'&&decision!=='declined')throw new ApiError(422,'Decision must be approved or declined.');
  let next;try{next=setApproval(card,decision);}catch(err){
   throw new ApiError(409,err instanceof Error?err.message:'Estimate cannot be decided now.');}
  await repo.put({jobCards:{...ops.jobCards,[booking.id]:next}});consumeApprovalToken(payload);
  await repo.audit({actor:'customer-link',actorRole:'customer',action:`estimate.${decision}`,
   entity:'booking',entityId:booking.id,detail:{totalLkr:totals.totalLkr}}).catch(()=>{});
  return Response.json({ok:true,approval:next.approval,reference:booking.reference});
 }catch(e){return errorResponse(e);}}
