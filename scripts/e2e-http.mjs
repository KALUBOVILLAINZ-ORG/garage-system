#!/usr/bin/env node
/**
 * E2E-style HTTP checks against a running server (demo mode).
 * Usage: npm run build && ALLOW_DEMO_STAFF_LOGIN=1 npm start -- -p 3100 &
 *        BASE_URL=http://localhost:3100 npm run test:e2e
 * Exits non-zero on first failure. No external services contacted.
 */
const base = (process.env.BASE_URL ?? 'http://localhost:3100').replace(/\/$/, '');
let cookie = '';
async function check(name, path, init = {}, expect = 200) {
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...init.headers },
  });
  const text = await res.text();
  let body = null;
  try { body = JSON.parse(text); } catch { /* html/csv */ }
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  if (res.status !== expect) {
    console.error(`FAIL ${name}: ${path} -> ${res.status} (expected ${expect}) ${text.slice(0, 200)}`);
    process.exit(1);
  }
  console.log(`ok ${name} (${res.status})`);
  return { res, body, text };
}
const today = new Date();
today.setDate(today.getDate() + ((8 - today.getDay()) % 7 || 1)); // next non-Sunday-ish
if (today.getDay() === 0) today.setDate(today.getDate() + 1);
const date = today.toISOString().slice(0, 10);

await check('home', '/');
await check('services', '/services');
await check('health', '/api/health');
await check('staff list denied unauthenticated', '/api/bookings', {}, 401);
await check('demo login', '/api/auth/login', {
  method: 'POST', body: JSON.stringify({ username: 'demo-staff', password: 'demo-garage-2026' }),
});
const created = await check('create booking', '/api/bookings', {
  method: 'POST',
  headers: { 'Idempotency-Key': `e2e-${Date.now()}` },
  body: JSON.stringify({
    serviceId: 'full-service', customerName: 'E2E Customer', phone: '0771234567',
    vehiclePlate: 'E2E-1234', vehicleModel: 'Test Car', date, timeSlot: '8:00 AM', notes: 'e2e', privacyConsent: true, marketingOptIn: false,
  }),
}, 201);
const booking = created.body.booking;
await check('staff users list (owner)', '/api/staff-users');
await check('reports csv', '/api/reports?format=csv');
await check('bookings csv', '/api/reports?format=bookings-csv');
await check('export backup', '/api/export');
await check('import validate rejects junk', '/api/import', {
  method: 'POST', body: JSON.stringify({ nope: true }),
}, 422);
await check('track wrong phone denied', '/api/track', {
  method: 'POST', body: JSON.stringify({ reference: booking.reference, phone: '0700000000' }),
}, 404);
console.log(`E2E HTTP checks passed against ${base} (booking ${booking.reference})`);
