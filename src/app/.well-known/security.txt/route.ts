export const dynamic = 'force-dynamic';
/** RFC 9116 security contact. Set SECURITY_CONTACT to a real mailbox. */
export function GET() {
  const contact = process.env.SECURITY_CONTACT || process.env.DPO_EMAIL || '';
  const body = [
    contact ? `Contact: mailto:${contact}` : '# Contact: set SECURITY_CONTACT in the deployment environment',
    'Preferred-Languages: en, si',
    'Policy: Responsible disclosure welcome. Do not access other customers\' data; report and stop.',
    '',
  ].join('\n');
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' },
  });
}
