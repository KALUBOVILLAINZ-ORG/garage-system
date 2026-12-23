import { getBookingsRepository } from '@/server/bookings-repository';

export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({
    ok: true,
    service: 'garage-system',
    dataMode: getBookingsRepository().mode,
    time: new Date().toISOString(),
  });
}
