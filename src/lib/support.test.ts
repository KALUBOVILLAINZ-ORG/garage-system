import assert from 'node:assert/strict';
import test from 'node:test';
import { makeSupportRequest, validateSupportInput } from './support.ts';
import { MemoryStaffUsersRepository } from '../server/staff-users.ts';
import { authenticateStaff } from '../server/auth.ts';
import { can } from './roles.ts';

test('support validation requires category, detail and consent', () => {
  assert.match(validateSupportInput({ category: 'x', description: 'long enough text', consent: true }) ?? '', /issue type/);
  assert.match(validateSupportInput({ category: 'booking', description: 'short', consent: true }) ?? '', /more detail/);
  assert.match(validateSupportInput({ category: 'booking', description: 'long enough text', consent: false }) ?? '', /agree/);
  assert.equal(validateSupportInput({
    category: 'portal', description: 'Cannot track my booking at all', consent: true,
  }), null);
  const r = makeSupportRequest({
    category: 'portal', description: '  Cannot track my booking  ', contact: 'a@b.lk', consent: true,
  });
  assert.equal(r.status, 'new');
  assert.match(r.id, /^SUP-/);
});

test('staff sign-in accepts email or username, rejects wrong password', async () => {
  const repo = new MemoryStaffUsersRepository();
  assert.equal((await repo.authenticate('demo-staff', 'demo-garage-2026'))?.username, 'demo-staff');
  assert.equal((await repo.authenticate('DEMO@kalubovillainz.example', 'demo-garage-2026'))?.username, 'demo-staff');
  assert.equal(await repo.authenticate('demo@kalubovillainz.example', 'wrong-password'), null);
  assert.equal(authenticateStaff('demo@kalubovillainz.example', 'demo-garage-2026', {} as NodeJS.ProcessEnv)?.username, 'demo-staff');
  const created = await repo.create({
    username: 'nimal', email: 'nimal@example.lk', role: 'receptionist', password: 'long-enough-password',
  });
  assert.equal(created.email, 'nimal@example.lk');
  assert.equal((await repo.authenticate('nimal@example.lk', 'long-enough-password'))?.role, 'receptionist');
  await assert.rejects(
    repo.create({ username: 'other', email: 'nimal@example.lk', role: 'mechanic', password: 'long-enough-password' }),
    /Email already exists/,
  );
});

test('support inbox permission is role-gated', () => {
  assert.equal(can('owner', 'support.view'), true);
  assert.equal(can('manager', 'support.view'), true);
  assert.equal(can('receptionist', 'support.view'), true);
  assert.equal(can('mechanic', 'support.view'), false);
  assert.equal(can('nobody', 'support.view'), false);
});
