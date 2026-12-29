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

test('privacy dialog cannot nest inside a paragraph (hydration regression)', async () => {
  const { readFile, readdir } = await import('node:fs/promises');
  const dialog = await readFile(
    new URL('../components/privacy-agreement-dialog.tsx', import.meta.url), 'utf8',
  );
  // Dialog renders only after mount, portalled to document.body.
  assert.match(dialog, /createPortal\(/);
  assert.match(dialog, /document\.body/);
  assert.match(dialog, /if \(!mounted\) return null;/);
  // No usage wraps the trigger/dialog in a <p> anywhere in src.
  async function walk(dir: URL): Promise<string[]> {
    const entries = await readdir(dir, { withFileTypes: true });
    const files: string[] = [];
    for (const entry of entries) {
      const child = new URL(entry.name + (entry.isDirectory() ? '/' : ''), dir);
      if (entry.isDirectory()) files.push(...await walk(child));
      else if (entry.name.endsWith('.tsx')) files.push(child.pathname);
    }
    return files;
  }
  const srcDir = new URL('../', import.meta.url);
  for (const file of await walk(srcDir)) {
    const text = await readFile(file, 'utf8');
    for (const match of text.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)) {
      assert.doesNotMatch(
        match[1],
        /<(div|h[1-6]|section|dialog|ul|ol|table|form)\b|<PrivacyAgreement/,
        `${file}: block content nested inside <p>`,
      );
    }
  }
});
