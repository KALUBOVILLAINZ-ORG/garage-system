import { staffFromRequest } from '@/server/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const staff = staffFromRequest(request);
  if (!staff) return Response.json({ staff: null }, { status: 401 });
  return Response.json({ staff });
}
