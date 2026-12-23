import assert from 'node:assert/strict';
import test from 'node:test';
import {
  authenticateStaff, createSessionToken, hashPassword, phoneMatches,
  verifyPassword, verifySessionToken, DEMO_STAFF,
} from './auth.ts';
import { rateLimit } from './rate-limit.ts';

const prodEnv = {
  NODE_ENV: 'production',
  SESSION_SECRET: 'x'.repeat(40),
} as NodeJS.ProcessEnv;

test('scrypt password hashing verifies and rejects wrong passwords', () => {
  const stored = hashPassword('correct horse', '00112233445566778899aabbccddeeff');
  assert.equal(verifyPassword('correct horse', stored), true);
  assert.equal(verifyPassword('wrong', stored), false);
  assert.equal(verifyPassword('correct horse', 'garbage'), false);
});

test('demo login is denied in production without explicit opt-in', () => {
  assert.equal(authenticateStaff(DEMO_STAFF.username, DEMO_STAFF.password, prodEnv), null);
  const optedIn = { ...prodEnv, ALLOW_DEMO_STAFF_LOGIN: '1' } as NodeJS.ProcessEnv;
  assert.equal(authenticateStaff(DEMO_STAFF.username, DEMO_STAFF.password, optedIn)?.demo, true);
  assert.equal(authenticateStaff(DEMO_STAFF.username, 'wrong', optedIn), null);
});

test('configured staff credentials authenticate; others are denied', () => {
  const env = {
    ...prodEnv,
    STAFF_USERNAME: 'owner',
    STAFF_PASSWORD_HASH: hashPassword('s3cret-pass', 'ffeeddccbbaa99887766554433221100'),
  } as NodeJS.ProcessEnv;
  assert.equal(authenticateStaff('owner', 's3cret-pass', env)?.demo, false);
  assert.equal(authenticateStaff('owner', 'nope', env), null);
  assert.equal(authenticateStaff('demo-staff', DEMO_STAFF.password, env), null);
});

test('session tokens verify, expire and reject tampering', () => {
  const token = createSessionToken({ username: 'owner', demo: false, role: 'owner' }, prodEnv, 1000);
  assert.equal(verifySessionToken(token, prodEnv, 1001)?.username, 'owner');
  assert.equal(verifySessionToken(token, prodEnv, 1000 + 9 * 60 * 60), null);
  assert.equal(verifySessionToken(`${token}x`, prodEnv, 1001), null);
  assert.equal(verifySessionToken(undefined, prodEnv, 1001), null);
  assert.equal(verifySessionToken('a.b.c', prodEnv, 1001), null);
});

test('customer phone verification normalises Sri Lankan formats', () => {
  assert.equal(phoneMatches('077 123 4567', '+94 77 123 4567'), true);
  assert.equal(phoneMatches('077 123 4567', '077 999 9999'), false);
  assert.equal(phoneMatches('077 123 4567', ''), false);
});

test('rate limiter allows up to the limit then blocks', () => {
  const key = `test-${Date.now()}`;
  assert.equal(rateLimit(key, 2, 60_000, 1000).allowed, true);
  assert.equal(rateLimit(key, 2, 60_000, 1001).allowed, true);
  const blocked = rateLimit(key, 2, 60_000, 1002);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds > 0);
  assert.equal(rateLimit(key, 2, 60_000, 1000 + 60_001).allowed, true);
});
