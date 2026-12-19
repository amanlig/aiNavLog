import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pickAndroidAccount } from '../src/auth/androidGoogle.ts';

test('Android cancellation is visible and an alternate chooser requires a new tap', async () => {
  const calls = [];
  const sdk = {
    async presentExplicitSignIn() { calls.push('button'); return { type: 'cancelled', data: null }; },
    async createAccount() { calls.push('sheet'); return { type: 'success', data: { idToken: 'fixture' } }; },
  };
  const result = await pickAndroidAccount(sdk, false);
  assert.match(result.message, /closed/);
  assert.equal(result.offerSheet, true);
  assert.deepEqual(calls, ['button']);
  assert.deepEqual(await pickAndroidAccount(sdk, true), { token: 'fixture' });
  assert.deepEqual(calls, ['button', 'sheet']);
});

test('Android errors expose no credential data and do not grant a session', async () => {
  for (const code of ['DEVELOPER_ERROR', 'SIGN_IN_CANCELLED', 'ONE_TAP_START_FAILED']) {
    const fail = async () => { throw Object.assign(Error('sensitive account data'), { code }); };
    const result = await pickAndroidAccount({ createAccount: fail }, true);
    assert.ok(result.message);
    assert.equal(result.offerSheet, false);
    assert.equal(result.token, undefined);
    assert.doesNotMatch(result.message, /sensitive/);
    if (code === 'DEVELOPER_ERROR') assert.match(result.message, /registration/);
  }
});
