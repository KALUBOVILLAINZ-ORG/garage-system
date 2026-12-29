import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { defaultSettings, migrateSettings } from './settings.ts';

test('legacy demo names migrate to KV Auto Care, custom names preserved', () => {
  for (const legacy of ['Apex Auto Care', 'Kalubovillainz']) {
    const migrated = migrateSettings({ ...defaultSettings(), name: legacy });
    assert.equal(migrated.name, 'KV Auto Care');
    assert.equal(migrated.companyName, 'Kalubovillainz');
  }
  const custom = migrateSettings({ ...defaultSettings(), name: 'Perera Motors' });
  assert.equal(custom.name, 'Perera Motors');
});

test('service worker never caches dev bundles; nav brand is config-only', () => {
  const sw = readFileSync('src/components/service-worker.tsx', 'utf8');
  assert.match(sw, /NODE_ENV !== 'production'/);
  assert.match(sw, /unregister/);
  const nav = readFileSync('src/components/app-nav.tsx', 'utf8');
  assert.match(nav, /\{garage\.name\}/);
  assert.doesNotMatch(nav, /loadSettings|localStorage/);
  const job = readFileSync('src/app/staff/[id]/job-detail-client.tsx', 'utf8');
  assert.doesNotMatch(job, /useMemo\(\(\) => \{[^}]*loadSettings/);
});
