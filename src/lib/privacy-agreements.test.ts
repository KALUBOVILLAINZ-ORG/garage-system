import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CUSTOMER_PRIVACY_AGREEMENT, STAFF_PRIVACY_AGREEMENT,
  STAFF_PRIVACY_AGREEMENT_VERSION, staffAckIsCurrent,
} from './privacy-agreements.ts';
import { PRIVACY_NOTICE_VERSION } from './privacy.ts';
import { MemoryPrivacyAckRepository } from '../server/privacy-ack.ts';

test('customer and staff agreements are separate and versioned', () => {
  assert.equal(CUSTOMER_PRIVACY_AGREEMENT.audience, 'customer');
  assert.equal(STAFF_PRIVACY_AGREEMENT.audience, 'staff');
  assert.notEqual(
    CUSTOMER_PRIVACY_AGREEMENT.version, STAFF_PRIVACY_AGREEMENT.version,
  );
  assert.equal(PRIVACY_NOTICE_VERSION, CUSTOMER_PRIVACY_AGREEMENT.version);
  const customerText = JSON.stringify(CUSTOMER_PRIVACY_AGREEMENT);
  const staffText = JSON.stringify(STAFF_PRIVACY_AGREEMENT);
  assert.match(customerText, /do not sell/i);
  assert.match(customerText, /marketing/i);
  assert.doesNotMatch(customerText, /disciplinary/i);
  assert.match(staffText, /audit/i);
  assert.match(staffText, /confidential/i);
  assert.match(staffText, /breach/i);
  // Sinhala headings present in both agreements.
  assert.ok(CUSTOMER_PRIVACY_AGREEMENT.sections.every((s) => s.headingSi));
  assert.ok(STAFF_PRIVACY_AGREEMENT.sections.every((s) => s.headingSi));
});

test('staff acknowledgement records version/time and expires on version change', async () => {
  const repo = new MemoryPrivacyAckRepository();
  assert.equal(await repo.get('demo-staff'), null);
  assert.equal(staffAckIsCurrent(null), false);
  const ack = await repo.record('Demo-Staff', STAFF_PRIVACY_AGREEMENT_VERSION);
  assert.equal(ack.username, 'demo-staff');
  assert.equal(ack.version, STAFF_PRIVACY_AGREEMENT_VERSION);
  assert.ok(ack.acknowledgedAt);
  assert.equal(staffAckIsCurrent(await repo.get('demo-staff')), true);
  assert.equal(staffAckIsCurrent(ack, '2099-01-01-staff-v99'), false);
});
