import { deriveCustomers, searchCustomers } from '@/lib/customers';import { staffFromRequest } from '@/server/auth';
import { ApiError } from '@/server/booking-service';import { getBookingsRepository } from '@/server/bookings-repository';
import { errorResponse, requireStaff } from '@/server/http';
export const dynamic='force-dynamic';
export async function GET(request:Request){try{requireStaff(staffFromRequest(request));const q=new URL(request.url).searchParams.get('q')??'';if(q.length>100)throw new ApiError(400,'Search query is too long.');const bookings=await getBookingsRepository().list();return Response.json({customers:searchCustomers(deriveCustomers(bookings),q)});}catch(e){return errorResponse(e);}}
