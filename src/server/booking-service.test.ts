import assert from 'node:assert/strict';
import { test } from 'node:test';
import { garage } from '../config/garage.ts';
import { ApiError, createBookingViaApi, transitionBooking } from './booking-service.ts';
import { MemoryBookingsRepository } from './bookings-repository.ts';

const valid = {
  serviceId: 'full-service',
  customerName: 'Test Customer',
  phone: '077 123 4567',
  vehiclePlate: 'cab-1234',
  vehicleModel: 'Toyota Corolla',
  date: '2026-12-28', // Monday
  timeSlot: garage.booking.timeSlots[0],
  notes: '',
  privacyConsent: true,
  marketingOptIn: false,
};

test('creates a booking through the API service', async () => {
  const repo = new MemoryBookingsRepository(false);
  const { booking, created } = await createBookingViaApi(repo, valid, undefined, '2026-12-23');
  assert.equal(created, true);
  assert.equal(booking.status, 'requested');
  assert.equal(booking.vehiclePlate, 'CAB-1234');
  assert.match(booking.reference, /^BK-20261228-001-[A-Z0-9]{4}$/);
});

test('idempotency key returns the same booking instead of duplicating', async () => {
  const repo = new MemoryBookingsRepository(false);
  const first = await createBookingViaApi(repo, valid, 'key-1', '2026-12-23');
  const second = await createBookingViaApi(repo, valid, 'key-1', '2026-12-23');
  assert.equal(second.created, false);
  assert.equal(second.booking.id, first.booking.id);
  assert.equal((await repo.list()).length, 1);
});

test('validation failures are 422 with field details', async () => {
  const repo = new MemoryBookingsRepository(false);
  await assert.rejects(
    createBookingViaApi(repo, { ...valid, phone: 'x' }, undefined, '2026-12-23'),
    (error: unknown) => error instanceof ApiError && error.status === 422,
  );
});

test('full slot is a 409 conflict', async () => {
  const repo = new MemoryBookingsRepository(false);
  for (let i = 0; i < garage.booking.capacityPerSlot; i += 1) {
    await createBookingViaApi(repo, valid, undefined, '2026-12-23');
  }
  await assert.rejects(
    createBookingViaApi(repo, valid, undefined, '2026-12-23'),
    (error: unknown) => error instanceof ApiError && error.status === 409,
  );
});

test('malformed input is a 400', async () => {
  const repo = new MemoryBookingsRepository(false);
  await assert.rejects(
    createBookingViaApi(repo, { serviceId: 42 }, undefined, '2026-12-23'),
    (error: unknown) => error instanceof ApiError && error.status === 400,
  );
});

test('advance and cancel enforce the status flow', async () => {
  const repo = new MemoryBookingsRepository(false);
  const { booking } = await createBookingViaApi(repo, valid, undefined, '2026-12-23');
  const confirmed = await transitionBooking(repo, booking.reference, 'advance');
  assert.equal(confirmed.status, 'confirmed');
  const cancelled = await transitionBooking(repo, booking.id, 'cancel');
  assert.equal(cancelled.status, 'cancelled');
  await assert.rejects(
    transitionBooking(repo, booking.id, 'advance'),
    (error: unknown) => error instanceof ApiError && error.status === 409,
  );
  await assert.rejects(
    transitionBooking(repo, 'missing', 'advance'),
    (error: unknown) => error instanceof ApiError && error.status === 404,
  );
});
