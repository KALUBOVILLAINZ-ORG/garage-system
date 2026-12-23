import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seedBookings } from './bookings.ts';
import { estimateForBooking } from './estimate.ts';

test('estimate uses the booked service guide price without inventing tax/parts', () => {
  const [booking] = seedBookings('2026-12-23', '2026-12-24');
  const estimate = estimateForBooking(booking);
  assert.equal(estimate.lines.length, 1);
  assert.equal(estimate.totalLkr, 18500);
  assert.ok(estimate.notes.some((note) => note.includes('Guide estimate')));
});
