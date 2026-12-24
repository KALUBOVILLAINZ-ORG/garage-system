export const dynamic = 'force-dynamic';
/** Liveness only: no version/mode/clock fingerprinting for attackers. */
export function GET() {
  return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
}
