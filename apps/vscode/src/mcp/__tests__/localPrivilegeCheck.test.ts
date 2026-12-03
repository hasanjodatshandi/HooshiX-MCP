import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalPrivilegeCheck, SUDO_EXECUTABLE, SUDO_IDENTITY_ARGV } from '../localPrivilegeCheck';

test('local user approval is required; a second concurrent request cannot open a terminal', async () => {
  let openCount = 0;
  let approve!: (approved: boolean) => void;
  const check = createLocalPrivilegeCheck({
    canRequest: () => true,
    confirm: () => new Promise(resolve => { approve = resolve; }),
    openIdentityTerminal: () => { openCount += 1; },
  });
  const signal = new AbortController().signal;
  const pending = check(signal, () => true);
  assert.equal(openCount, 0);
  assert.equal(await check(signal, () => true), 'busy');
  approve(true);
  assert.equal(await pending, 'opened');
  assert.equal(openCount, 1);
  assert.equal(SUDO_EXECUTABLE, '/usr/bin/sudo');
  assert.deepEqual(SUDO_IDENTITY_ARGV, ['-k', '-u', 'root', '--', '/usr/bin/id', '-u']);
});

test('cancellation, unsupported host and a lost eligibility check never open a terminal', async () => {
  let eligible = false;
  let approved = false;
  let count = 0;
  const controller = new AbortController();
  const check = createLocalPrivilegeCheck({
    canRequest: () => eligible,
    confirm: async () => approved,
    openIdentityTerminal: () => { count += 1; },
  });
  assert.equal(await check(controller.signal, () => true), 'unavailable');
  eligible = true;
  assert.equal(await check(controller.signal, () => true), 'declined');
  approved = true;
  const pending = check(controller.signal, () => true);
  eligible = false;
  assert.equal(await pending, 'unavailable');
  eligible = true;
  const abortPending = check(controller.signal, () => true);
  controller.abort();
  assert.equal(await abortPending, 'declined');
  assert.equal(count, 0);
});

test('tool permission revoked while the local dialog is open prevents launch', async () => {
  let allowed = true;
  let approve!: (approved: boolean) => void;
  let count = 0;
  const check = createLocalPrivilegeCheck({
    canRequest: () => true,
    confirm: () => new Promise(resolve => { approve = resolve; }),
    openIdentityTerminal: () => { count += 1; },
  });
  const result = check(new AbortController().signal, () => allowed);
  allowed = false;
  approve(true);
  assert.equal(await result, 'unavailable');
  assert.equal(count, 0);
});
