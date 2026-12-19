import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign, verify } from 'node:crypto';
import { restoreSession, verifyGoogle } from '../src/auth/google.ts';

const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const pem = publicKey.export({ type: 'spki', format: 'pem' });
const now = Math.floor(Date.now() / 1000);
const claims = { sub: 'subject', iss: 'https://accounts.google.com', aud: 'app', nonce: 'attempt', iat: now, exp: now + 3600 };
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
function token(changes = {}, alg = 'RS256') {
  const message = encode({ alg, kid: 'test' }) + '.' + encode({ ...claims, ...changes });
  return message + '.' + sign('sha256', Buffer.from(message), privateKey).toString('base64url');
}
function check(jwt) {
  return verifyGoogle(jwt, 'app', 'attempt', async (key, message, signature) =>
    verify('sha256', Buffer.from(message), key, Buffer.from(signature, 'base64url')));
}

test('Google identity uses subject even without email and restores only until expiry', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ test: pem }));
  const session = await check(token({ name: 'Renée' }));
  assert.deepEqual(session, { subject: 'subject', label: 'Renée', audience: 'app', expires: claims.exp * 1000 });
  assert.deepEqual(restoreSession(JSON.stringify(session), 'app'), session);
  assert.equal(restoreSession(JSON.stringify(session), 'other'), null);
  assert.equal(restoreSession(JSON.stringify({ ...session, expires: Date.now() }), 'app'), null);
  assert.equal(restoreSession('bad json', 'app'), null);
  assert.equal(restoreSession(null, 'app'), null);
});

test('Rejects wrong claims, another attempt, altered payload and unsupported algorithm', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ test: pem }));
  for (const changes of [{ iss: 'elsewhere' }, { aud: 'other' }, { sub: '' }, { nonce: 'previous' },
    { nonce: undefined }, { exp: now }, { iat: now + 300 }]) await assert.rejects(check(token(changes)));
  await assert.rejects(check(token().replace(encode(claims), encode({ ...claims, sub: 'altered' }))), /signature/);
  await assert.rejects(check(token({}, 'none')));
});

test('Missing Google keys and offline verification fail closed', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
  await assert.rejects(check(token()));
  request.mock.mockImplementation(async () => { throw Error('Offline'); });
  await assert.rejects(check(token()));
});
