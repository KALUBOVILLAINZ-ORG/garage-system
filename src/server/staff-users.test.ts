import assert from 'node:assert/strict';
import test from 'node:test';
import { MemoryStaffUsersRepository, validateNewStaffUser } from './staff-users.ts';

test('owner creates user, login enforces role, password change works', async () => {
  const repo = new MemoryStaffUsersRepository();
  const created = await repo.create({
    username: 'Nimal.Mech', displayName: 'Nimal', role: 'mechanic', password: 'long-password-1',
  });
  assert.equal(created.username, 'nimal.mech');
  assert.equal('passwordHash' in created, false);
  const identity = await repo.authenticate('nimal.mech', 'long-password-1');
  assert.equal(identity?.role, 'mechanic');
  assert.equal(await repo.authenticate('nimal.mech', 'wrong-password'), null);
  assert.equal(await repo.changePassword('nimal.mech', 'long-password-1', 'new-password-22'), true);
  assert.equal(await repo.authenticate('nimal.mech', 'long-password-1'), null);
  assert.ok(await repo.authenticate('nimal.mech', 'new-password-22'));
});

test('duplicate, weak password and last-owner protections denied', async () => {
  const repo = new MemoryStaffUsersRepository();
  await assert.rejects(() => repo.create({
    username: 'demo-staff', role: 'manager', password: 'long-password-1',
  }), /already exists/);
  assert.match(validateNewStaffUser({ username: 'ok-user', role: 'manager', password: 'short' }) ?? '', /10/);
  const [owner] = await repo.list();
  await assert.rejects(() => repo.setActive(owner.id, false), /last active owner/);
  await assert.rejects(() => repo.setRole(owner.id, 'manager'), /last active owner/);
});

test('deactivated user cannot sign in', async () => {
  const repo = new MemoryStaffUsersRepository(false);
  const user = await repo.create({
    username: 'reception1', role: 'receptionist', password: 'long-password-1',
  });
  await repo.setActive(user.id, false);
  assert.equal(await repo.authenticate('reception1', 'long-password-1'), null);
});
