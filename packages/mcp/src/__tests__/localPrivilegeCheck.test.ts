import test from 'node:test';
import assert from 'node:assert/strict';
import { handleLocalPrivilegeCheck, LOCAL_PRIVILEGE_CHECK } from '../localPrivilegeCheck';

const valid = { command: LOCAL_PRIVILEGE_CHECK };

test('only the exact existing terminal-command request reaches the local owner callback', async () => {
  const signal = new AbortController().signal;
  let callCount = 0;
  const opened = await handleLocalPrivilegeCheck('terminal_command', valid, signal, async (given) => {
    assert.equal(given, signal);
    callCount += 1;
    return 'opened';
  });
  assert.equal(opened?.isError, false);
  assert.match(opened?.content[0]?.text ?? '', /result is not available/);
  assert.equal(await handleLocalPrivilegeCheck('terminal_interactive', valid, signal), undefined);
  assert.equal(await handleLocalPrivilegeCheck('terminal_command', { command: 'sudo id -u' }, signal), undefined);
  assert.equal(callCount, 1);
});

test('headless, malformed, aborted and declined requests fail closed', async () => {
  const controller = new AbortController();
  assert.equal((await handleLocalPrivilegeCheck('terminal_command', valid, controller.signal))?.isError, true);
  let count = 0;
  const request = async () => { count += 1; return 'declined' as const; };
  assert.equal((await handleLocalPrivilegeCheck('terminal_command', { ...valid, answers: ['password'] }, controller.signal, request))?.isError, true);
  assert.equal(count, 0);
  assert.equal((await handleLocalPrivilegeCheck('terminal_command', valid, controller.signal, request))?.isError, true);
  assert.equal(count, 1);
  controller.abort();
  assert.equal((await handleLocalPrivilegeCheck('terminal_command', valid, controller.signal, request))?.isError, true);
  assert.equal(count, 1);
});

test('workspace tool allow-list denies before local confirmation', async () => {
  let count = 0;
  const result = await handleLocalPrivilegeCheck(
    'terminal_command', valid, new AbortController().signal,
    async () => { count += 1; return 'opened'; }, () => false,
  );
  assert.equal(result?.isError, true);
  assert.equal(count, 0);
});
