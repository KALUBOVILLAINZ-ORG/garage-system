import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_LOCALE, MESSAGES, SERVICE_MESSAGE_KEYS, STATUS_MESSAGE_KEYS, t,
} from './i18n.ts';

test('dictionary coverage: every English key has a Sinhala translation', () => {
  const enKeys = Object.keys(MESSAGES.en).sort();
  const siKeys = Object.keys(MESSAGES.si).sort();
  assert.deepEqual(siKeys, enKeys);
  for (const key of enKeys) {
    assert.ok(MESSAGES.si[key as keyof typeof MESSAGES.si].trim().length > 0, key);
  }
  assert.ok(enKeys.length >= 80, `expected substantial dictionary, got ${enKeys.length}`);
});

test('toggling locale changes visible strings; fallback is English', () => {
  assert.equal(DEFAULT_LOCALE, 'en');
  assert.equal(t('en', 'portal'), 'Customer Portal');
  assert.notEqual(t('si', 'portal'), t('en', 'portal'));
  assert.notEqual(t('si', 'bookService'), t('en', 'bookService'));
  assert.notEqual(t('si', 'privacyRights'), t('en', 'privacyRights'));
  // Unknown locale falls back safely.
  assert.equal(t('xx' as never, 'portal'), 'Customer Portal');
});

test('service and status keys resolve in both languages', () => {
  for (const keys of Object.values(SERVICE_MESSAGE_KEYS)) {
    assert.ok(t('en', keys.name));
    assert.ok(t('si', keys.name));
    assert.ok(t('si', keys.desc));
  }
  for (const key of Object.values(STATUS_MESSAGE_KEYS)) {
    assert.ok(t('en', key));
    assert.ok(t('si', key));
  }
});
