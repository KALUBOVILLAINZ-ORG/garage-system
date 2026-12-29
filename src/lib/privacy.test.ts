import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBooking, validateBooking, type BookingInput } from './bookings.ts';
import { garage } from '../config/garage.ts';
import {
  isRightsType, makeConsent, makeRightsRequest, maskName, maskPhone,
  PRIVACY_NOTICE_VERSION,
} from './privacy.ts';
import { can } from './roles.ts';
import { assertSameOrigin, maskBookingForRole } from '../server/http.ts';
import { lockoutStatus, recordFailure, recordSuccess } from '../server/rate-limit.ts';

const input: BookingInput = {
  serviceId: 'full-service', customerName: 'Test Customer',
  phone: '077 123 4567', vehiclePlate: 'CAB-4821', vehicleModel: '',
  date: '2026-12-24', timeSlot: garage.booking.timeSlots[0], notes: '',
  privacyConsent: true, marketingOptIn: false,
};

test('booking requires explicit privacy consent; marketing stays optional', () => {
  assert.ok(validateBooking({ ...input, privacyConsent: false }, [], '2026-12-23').privacyConsent);
  assert.deepEqual(validateBooking(input, [], '2026-12-23'), {});
  const booking = createBooking(input, []);
  assert.equal(booking.consent?.privacyVersion, PRIVACY_NOTICE_VERSION);
  assert.equal(booking.consent?.purpose, 'booking');
  assert.equal(booking.consent?.marketingOptIn, false);
  assert.equal(booking.consent?.marketingConsentAt, null);
  assert.ok(makeConsent(true).marketingConsentAt);
});

test('rights requests validate type and store no phone', () => {
  assert.equal(isRightsType('erasure'), true);
  assert.equal(isRightsType('delete-everything'), false);
  const req = makeRightsRequest('access', 'BK-20261224-001', 'copy please');
  assert.equal(req.status, 'queued');
  assert.equal('phone' in req, false);
});

test('mechanic masking hides contact details; receptionist keeps them', () => {
  const booking = createBooking({ ...input, notes: 'private note' }, []);
  const masked = maskBookingForRole(booking, 'mechanic');
  assert.equal(masked.customerName, 'T. C.');
  assert.ok(!masked.phone.includes('123'));
  assert.equal(masked.notes, '');
  assert.equal(maskBookingForRole(booking, 'receptionist').phone, booking.phone);
  assert.equal(can('mechanic', 'privacy.rights'), false);
  assert.equal(can('manager', 'privacy.rights'), true);
  assert.equal(maskPhone('077 123 4567'), '••• ••• 567');
  assert.equal(maskName('Nimal Perera'), 'N. P.');
});

test('CSRF origin check refuses cross-origin mutations only', () => {
  const cross = new Request('http://localhost:3000/api/ops', {
    method: 'PUT',
    headers: { host: 'localhost:3000', origin: 'https://evil.example' },
  });
  assert.throws(() => assertSameOrigin(cross), /Cross-origin/);
  const same = new Request('http://localhost:3000/api/ops', {
    method: 'PUT',
    headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
  });
  assert.doesNotThrow(() => assertSameOrigin(same));
  const get = new Request('http://localhost:3000/api/ops', {
    headers: { host: 'localhost:3000', origin: 'https://evil.example' },
  });
  assert.doesNotThrow(() => assertSameOrigin(get));
});

test('failure lockout backs off and clears on success', () => {
  const key = `test-${Date.now()}`;
  for (let i = 0; i < 5; i += 1) recordFailure(key, 5, 30_000);
  assert.equal(lockoutStatus(key).locked, true);
  recordSuccess(key);
  assert.equal(lockoutStatus(key).locked, false);
});

test('public contact is masked and header brand is KV Auto Care', () => {
  assert.equal(garage.name, 'KV Auto Care');
  assert.equal(garage.companyName, 'Kalubovillainz');
  assert.equal(garage.phoneDisplay, '+94*********');
  assert.equal(garage.phoneHref, null);
  assert.equal(garage.support.phoneHref, null);
  assert.equal(garage.support.whatsappHref, null);
  assert.ok(!JSON.stringify(garage).includes('77 123 4567'));
});
