import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceBooking,
  canCancel,
  cancelBooking,
  createBooking,
  isSlotFull,
  nextStatus,
  seedBookings,
  validateBooking,
  verifiedVehicleHistory,
  type BookingInput,
} from './bookings.ts';

const TODAY = '2026-12-23'; // Wednesday
const TOMORROW = '2026-12-24';
const SUNDAY = '2026-12-27';

const validInput: BookingInput = {
  serviceId: 'full-service',
  customerName: 'Test Customer',
  phone: '077 123 4567',
  vehiclePlate: 'CAB-4821',
  vehicleModel: 'Toyota Corolla',
  date: TOMORROW,
  timeSlot: '8:00 AM',
  notes: '',
  privacyConsent: true,
  marketingOptIn: false,
};

test('valid booking passes validation', () => {
  assert.deepEqual(validateBooking(validInput, [], TODAY), {});
});

test('rejects unknown and consultation-only services', () => {
  assert.ok(
    validateBooking({ ...validInput, serviceId: 'nope' }, [], TODAY).serviceId,
  );
  assert.ok(
    validateBooking({ ...validInput, serviceId: 'paint-services' }, [], TODAY)
      .serviceId,
  );
});

test('rejects bad phone, short plate and past or closed dates', () => {
  const errors = validateBooking(
    {
      ...validInput,
      phone: '123',
      vehiclePlate: 'AB',
      date: '2026-12-22',
    },
    [],
    TODAY,
  );
  assert.ok(errors.phone);
  assert.ok(errors.vehiclePlate);
  assert.ok(errors.date);
  assert.ok(validateBooking({ ...validInput, date: SUNDAY }, [], TODAY).date);
});

test('slot capacity blocks overbooking', () => {
  const existing = [
    createBooking(validInput, []),
    createBooking(validInput, [createBooking(validInput, [])]),
  ];
  assert.equal(isSlotFull(existing, TOMORROW, '8:00 AM'), true);
  assert.ok(validateBooking(validInput, existing, TODAY).timeSlot);
  // A cancelled booking frees the slot again.
  const freed = [cancelBooking(existing[0]), existing[1]];
  assert.equal(isSlotFull(freed, TOMORROW, '8:00 AM'), false);
});

test('status flow advances and terminates', () => {
  let booking = createBooking(validInput, []);
  assert.equal(booking.status, 'requested');
  const seen: string[] = [booking.status];
  while (nextStatus(booking.status)) {
    booking = advanceBooking(booking);
    seen.push(booking.status);
  }
  assert.deepEqual(seen, [
    'requested',
    'confirmed',
    'checked-in',
    'in-progress',
    'quality-check',
    'ready',
    'completed',
  ]);
  assert.equal(advanceBooking(booking).status, 'completed');
});

test('only early bookings can cancel', () => {
  const booking = createBooking(validInput, []);
  assert.equal(canCancel(booking.status), true);
  assert.equal(cancelBooking(booking).status, 'cancelled');
  const inProgress = { ...booking, status: 'in-progress' as const };
  assert.equal(canCancel(inProgress.status), false);
  assert.equal(cancelBooking(inProgress).status, 'in-progress');
});

test('references are dated and sequenced', () => {
  const first = createBooking(validInput, []);
  const second = createBooking(validInput, [first]);
  assert.match(first.reference, /^BK-20261224-001-[A-Z0-9]{4}$/);
  assert.match(second.reference, /^BK-20261224-002-[A-Z0-9]{4}$/);
  assert.equal(first.vehiclePlate, 'CAB-4821');
});

test('seed bookings cover portal and staff states', () => {
  const seeds = seedBookings(TODAY, TOMORROW);
  assert.equal(seeds.length, 3);
  assert.ok(seeds.every((b) => b.source === 'seed'));
  assert.ok(seeds.some((b) => b.status === 'in-progress'));
  assert.ok(seeds.some((b) => b.status === 'ready'));
});

test('portal history only includes same phone and same plate', () => {
  const seeds = seedBookings(TODAY, TOMORROW);
  const verified = { ...seeds[0], id: 'mine', phone: '+94 77 123 4567' };
  const mineOlder = { ...seeds[0], id: 'mine-older', phone: '0771234567' };
  const otherPlate = { ...seeds[0], id: 'other-plate', phone: '077 123 4567', vehiclePlate: 'WP-KX-9214' };
  const otherPhone = { ...seeds[0], id: 'other-phone', phone: '077 999 9999' };
  const history = verifiedVehicleHistory(
    [verified, mineOlder, otherPlate, otherPhone, ...seeds], verified);
  assert.deepEqual(history.map((b) => b.id), ['mine-older']);
});
