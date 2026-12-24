import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSessionToken, revokeAllSessions, revokeSessionToken, verifySessionToken } from './auth.ts';
import { clientKey } from './rate-limit.ts';
import { validateOpsPatch } from './ops-repository.ts';
import { assertSafeJson, downloadHeaders, parseSafeJson, safeFilename, validateUpload } from '../lib/file-security.ts';
import { decryptField, encryptField, phoneBlindIndex } from './field-crypto.ts';
import { poolConfig } from './db.ts';
import { consumeApprovalToken, createApprovalToken, verifyApprovalToken } from './approval-link.ts';
import { redactForLog } from './http.ts';
import { csvCell } from '../lib/csv.ts';

test('session revocation: logout and password-change kill tokens', () => {
  const id = { username: 'sec-user', demo: true, role: 'mechanic' as const };
  const token = createSessionToken(id);
  assert.ok(verifySessionToken(token));
  revokeSessionToken(token);
  assert.equal(verifySessionToken(token), null);
  const token2 = createSessionToken({ ...id, username: 'sec-user-2' });
  revokeAllSessions('sec-user-2', Math.floor(Date.now() / 1000) + 5);
  assert.equal(verifySessionToken(token2), null);
});

test('rate-limit identity ignores spoofed X-Forwarded-For by default', () => {
  delete process.env.TRUST_PROXY;
  const req = new Request('http://x/api/track', { headers: { 'x-forwarded-for': '1.2.3.4' } });
  assert.equal(clientKey(req, 'track'), 'track:local');
});

test('ops patch rejects forged/negative/prototype payloads (mass assignment)', () => {
  assert.throws(() => validateOpsPatch(JSON.parse('{"jobCards":{"__proto__":{"polluted":true}}}')));
  assert.throws(() => validateOpsPatch({ jobCards: { b1: { bookingId: 'b1', approval: 'approved', discountLkr: -5, lines: [], payments: [] } } }));
  assert.throws(() => validateOpsPatch({ jobCards: { b1: { bookingId: 'b1', approval: 'draft', discountLkr: 0, lines: [], payments: [{ id: 'p', method: 'cash', amountLkr: -100, note: '', recordedAt: 'x' }] } } }));
  assert.throws(() => validateOpsPatch({ inventory: { parts: [{ id: 'p', sku: 's', name: 'n', unit: 'pcs', costLkr: 0, priceLkr: 0, stock: -1, reorderAt: 0 }], movements: [] } }));
  const ok = validateOpsPatch({ jobCards: { b1: { bookingId: 'b1', approval: 'draft', discountLkr: 0, lines: [], payments: [], evil: 'drop-me' } } });
  assert.equal((ok.jobCards!.b1 as unknown as Record<string, unknown>).evil, undefined);
});

test('file gate: magic bytes, traversal-safe names, download headers', () => {
  assert.equal(validateUpload(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1]), 'image/png').ok, true);
  assert.equal(validateUpload(new TextEncoder().encode('<?php system($_GET);'), 'image/png').ok, false);
  assert.equal(validateUpload(new Uint8Array([1, 2]), 'application/x-php').ok, false);
  assert.equal(safeFilename('../../etc/passwd'), 'etc-passwd');
  assert.equal(safeFilename('a/b\\c:d.csv'), 'a-b-c-d.csv');
  const h = downloadHeaders('../../x.csv', 'text/csv');
  assert.match(h['Content-Disposition'], /filename="x\.csv"/);
  assert.equal(h['X-Content-Type-Options'], 'nosniff');
});

test('safe JSON rejects prototype pollution and deep nesting', () => {
  assert.throws(() => parseSafeJson('{"__proto__":{"a":1}}'));
  assert.throws(() => assertSafeJson(JSON.parse('{"a":{"constructor":{"prototype":{}}}}')));
  let deep: unknown = 1;
  for (let i = 0; i < 20; i += 1) deep = { a: deep };
  assert.throws(() => assertSafeJson(deep));
});

test('field encryption roundtrip, tamper fails, blind index stable', () => {
  const env = { DATA_ENCRYPTION_KEY: 'a'.repeat(64) } as unknown as NodeJS.ProcessEnv;
  const enc = encryptField('0771234567', env)!;
  assert.ok(!enc.includes('0771234567'));
  assert.equal(decryptField(enc, env), '0771234567');
  assert.throws(() => decryptField(`${enc.slice(0, -2)}AA`, env));
  assert.equal(phoneBlindIndex('+94 77 123 4567', env), phoneBlindIndex('0771234567', env));
  assert.equal(encryptField('x', {} as unknown as NodeJS.ProcessEnv), null);
});

test('pool config bounds connections and requires TLS when configured', () => {
  const cfg = poolConfig({ DATABASE_URL: 'postgres://u:p@db/garage', DATABASE_SSL: 'require' } as unknown as NodeJS.ProcessEnv);
  assert.ok(cfg.max <= 20 && cfg.statement_timeout > 0);
  assert.deepEqual(cfg.ssl, { rejectUnauthorized: true });
});

test('approval link is single-use after decision', () => {
  const token = createApprovalToken('booking-sec', 1000);
  const payload = verifyApprovalToken(token);
  assert.ok(payload);
  consumeApprovalToken(payload!);
  assert.equal(verifyApprovalToken(token), null);
});

test('log redaction and CSV formula guard', () => {
  assert.ok(!redactForLog('password=hunter2 phone 0771234567').includes('hunter2'));
  assert.ok(!redactForLog('call 0771234567').includes('0771234567'));
  assert.equal(csvCell('=2+5'), "'=2+5");
  assert.equal(csvCell('@SUM(A1)'), "'@SUM(A1)");
});
