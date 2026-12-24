import assert from 'node:assert/strict';
import test from 'node:test';
import { seedBookings } from './bookings.ts';
import {
  addJobLine, emptyJobCard, jobTotals, recordPayment, setApproval,
} from './job-card.ts';
import { applyMovement, issuePartToJob, needsReorder, seedInventory } from './inventory.ts';
import { defaultSettings, validateSettings } from './settings.ts';

const booking = seedBookings('2026-12-23', '2026-12-24')[0];

test('job card starts with the booked service guide line', () => {
  const card = emptyJobCard(booking);
  assert.equal(card.lines.length, 1);
  assert.equal(jobTotals(card).totalLkr, 18500);
  assert.equal(jobTotals(card).balanceLkr, 18500);
});

test('totals apply discount, configured tax, payments and balance', () => {
  let card = emptyJobCard(booking);
  card = addJobLine(card, { kind: 'labour', description: 'Brake labour', quantity: 2, unitPriceLkr: 2500 });
  card = { ...card, discountLkr: 1000 };
  const totals = jobTotals(card, { label: 'VAT', ratePercent: 18 });
  assert.equal(totals.subtotalLkr, 23500);
  assert.equal(totals.taxLkr, 4050);
  assert.equal(totals.totalLkr, 26550);
  card = recordPayment(card, { method: 'bank-transfer', amountLkr: 10000, note: 'Deposit' });
  // jobTotals uses garage tax (0% demo) unless overridden:
  assert.equal(jobTotals(card).paidLkr, 10000);
  assert.throws(
    () => recordPayment(card, { method: 'cash', amountLkr: 999999, note: '' }),
    /exceeds/,
  );
});

test('estimate approval flow is guarded and edits reset approval', () => {
  let card = emptyJobCard(booking);
  assert.throws(() => setApproval(card, 'approved'), /cannot move/);
  card = setApproval(card, 'sent');
  card = setApproval(card, 'approved');
  card = addJobLine(card, { kind: 'other', description: 'Extra work', quantity: 1, unitPriceLkr: 1000 });
  assert.equal(card.approval, 'draft');
});

test('inventory issue decrements stock and blocks oversell', () => {
  const state = seedInventory();
  const { state: next, line } = issuePartToJob(state, 'part-oil-filter', 2, booking.id);
  assert.equal(next.parts.find((p) => p.id === 'part-oil-filter')?.stock, 20);
  assert.equal(line.unitPriceLkr, 1800);
  assert.throws(() => issuePartToJob(next, 'part-oil-filter', 999, booking.id), /Not enough stock/);
  assert.equal(needsReorder(next.parts.find((p) => p.id === 'part-air-filter')!), true);
  const adjusted = applyMovement(next, { partId: 'part-air-filter', delta: 10, reason: 'received', note: 'GRN demo' });
  assert.equal(needsReorder(adjusted.parts.find((p) => p.id === 'part-air-filter')!), false);
});

test('settings validation accepts defaults and rejects bad imports', () => {
  assert.equal(validateSettings(defaultSettings()).ok, true);
  assert.equal(validateSettings({ name: 'x' }).ok, false);
  assert.equal(validateSettings('nope').ok, false);
  const bad = defaultSettings();
  bad.brandColor = 'red';
  assert.equal(validateSettings(bad).ok, false);
});
