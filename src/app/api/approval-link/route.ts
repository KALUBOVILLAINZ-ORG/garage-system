import { staffFromRequest } from '@/server/auth';
import { createApprovalToken } from '@/server/approval-link';
import { ApiError } from '@/server/booking-service';
import { getBookingsRepository } from '@/server/bookings-repository';
import { assertSameOrigin, errorResponse, readJsonBody, requirePermission } from '@/server/http';
import { getOpsRepository } from '@/server/ops-repository';
import { jobTotals } from '@/lib/job-card';
export const dynamic='force-dynamic';
/** Staff creates a signed customer approval link for a sent estimate. */
export async function POST(request:Request){try{assertSameOrigin(request);
 const staff=requirePermission(staffFromRequest(request),'jobcard.edit');
 const body=await readJsonBody(request) as Record<string,unknown>;
 const bookingId=String(body.bookingId??'');
 const booking=await getBookingsRepository().get(bookingId);
 if(!booking)throw new ApiError(404,'Booking not found on the server. Sync/create it via the API first.');
 const ops=await getOpsRepository().get();const card=ops.jobCards[booking.id];
 if(!card)throw new ApiError(422,'No job card on the server yet. Save/sync the job card first.');
 if(card.approval!=='sent')throw new ApiError(422,'Send the estimate for approval before creating the link.');
 const total=jobTotals(card,ops.settings.tax).totalLkr;
 const token=createApprovalToken(booking.id,total);
 await getOpsRepository().audit({actor:staff.username,actorRole:staff.role,action:'estimate.approval-link',entity:'booking',entityId:booking.id,detail:{totalLkr:total}}).catch(()=>{});
 return Response.json({url:`/approve/${token}`,totalLkr:total,expiresInDays:7});
}catch(e){return errorResponse(e);}}
