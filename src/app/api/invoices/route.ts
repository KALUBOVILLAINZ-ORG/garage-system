import { buildInvoice } from '@/lib/invoice';import { staffFromRequest } from '@/server/auth';
import { ApiError } from '@/server/booking-service';import { getBookingsRepository } from '@/server/bookings-repository';
import { assertSameOrigin, errorResponse, readJsonBody, requirePermission } from '@/server/http';import { getOpsRepository } from '@/server/ops-repository';
export const dynamic='force-dynamic';
/** Issue an invoice number for a job card. Body {bookingId}. Tax-invoice
 * status only when settings tax rate >0 and TAX_REGISTERED=1. */
export async function POST(request:Request){try{assertSameOrigin(request);const staff=requirePermission(staffFromRequest(request),'payment.record');
 const body=await readJsonBody(request) as Record<string,unknown>;
 const bookingId=typeof body.bookingId==='string'?body.bookingId:'';
 const booking=await getBookingsRepository().get(bookingId);if(!booking)throw new ApiError(404,'Booking not found.');
 const opsRepo=getOpsRepository();const ops=await opsRepo.get();const card=ops.jobCards[booking.id];
 if(!card||card.lines.length===0)throw new ApiError(422,'Add job lines before issuing an invoice.');
 const year=new Date().getFullYear();const number=await opsRepo.nextInvoiceNumber(year,[]);
 const invoice=buildInvoice(card,booking,number,ops.settings.tax,{taxRegistered:process.env.TAX_REGISTERED==='1'&&!ops.settings.isDemo});
 await opsRepo.audit({actor:staff.username,actorRole:staff.role,action:'invoice.issue',entity:'invoice',entityId:number,detail:{booking:booking.reference,totalLkr:invoice.totals.totalLkr,isTaxInvoice:invoice.isTaxInvoice}});
 return Response.json({invoice},{status:201});}catch(e){return errorResponse(e);}}
