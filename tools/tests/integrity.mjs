// Play Integrity verifier on the game server (server/integrity.mjs), with Google's token and
// decode endpoints mocked. Part of `npm test`; no network, no packages.
// Usage: node tools/tests/integrity.mjs
import crypto from 'node:crypto';
import { createVerifier, requestHashFor, judge, PACKAGE_NAME } from '../../server/integrity.mjs';
import { requestHashFor as clientHashFor } from '../../js/integrity.js';

let failures = 0;
const check = (cond, msg) => { if (!cond) { failures++; console.error('FAIL:', msg); } };

const NOW = 1_800_000_000_000;
const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const SA = JSON.stringify({
  type: 'service_account',
  client_email: 'checker@example-project.iam.gserviceaccount.com',
  private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }),
});

const challenge = 'abc123';
const hash = requestHashFor(challenge, 'PQRS');

function payload(over = {}) {
  const base = {
    requestDetails: { requestPackageName: PACKAGE_NAME, requestHash: hash, timestampMillis: String(NOW - 2000) },
    appIntegrity: { appRecognitionVerdict: 'PLAY_RECOGNIZED', packageName: PACKAGE_NAME },
    deviceIntegrity: { deviceRecognitionVerdict: ['MEETS_DEVICE_INTEGRITY'] },
    accountDetails: { appLicensingVerdict: 'LICENSED' },
  };
  for (const [k, v] of Object.entries(over)) base[k] = { ...base[k], ...v };
  return base;
}

// A fake Google: tokens are looked up in `answers`; counts calls to each endpoint.
function fakeGoogle(answers, { tokenStatus = 200, decodeStatus = null } = {}) {
  const calls = { token: 0, decode: 0, lastAuth: '', lastBody: null, assertion: '' };
  const fetchImpl = async (url, opts) => {
    const res = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body });
    if (url === 'https://oauth2.googleapis.com/token') {
      calls.token++;
      calls.assertion = new URLSearchParams(opts.body).get('assertion');
      return res(tokenStatus, { access_token: `at-${calls.token}`, expires_in: 3600 });
    }
    if (url === `https://playintegrity.googleapis.com/v1/${PACKAGE_NAME}:decodeIntegrityToken`) {
      calls.decode++;
      calls.lastAuth = opts.headers.authorization;
      calls.lastBody = JSON.parse(opts.body);
      if (decodeStatus) return res(decodeStatus, { error: {} });
      const p = answers[calls.lastBody.integrityToken];
      if (!p) return res(400, { error: { message: 'bad token' } });
      return res(200, { tokenPayloadExternal: p });
    }
    throw new Error(`unexpected url ${url}`);
  };
  return { fetchImpl, calls };
}

const quiet = () => {};

// client and server agree on the request hash
check((await clientHashFor(challenge, 'PQRS')) === hash, 'client and server request hash differ');
check(hash === crypto.createHash('sha256').update('abc123:PQRS').digest('hex'), 'request hash is not sha256 of challenge:scope');

// judge(): each failing field is reported
check(judge(payload(), { expectedHash: hash, now: NOW }).length === 0, 'good payload should pass');
check(judge(payload({ requestDetails: { requestHash: 'x' } }), { expectedHash: hash, now: NOW }).includes('hash'), 'wrong hash');
check(judge(payload({ requestDetails: { requestPackageName: 'com.other' } }), { expectedHash: hash, now: NOW }).includes('package'), 'wrong package');
check(judge(payload({ requestDetails: { timestampMillis: String(NOW - 11 * 60 * 1000) } }), { expectedHash: hash, now: NOW }).includes('stale'), 'old token');
check(judge(payload({ requestDetails: { timestampMillis: String(NOW + 5 * 60 * 1000) } }), { expectedHash: hash, now: NOW }).includes('stale'), 'future token');
check(judge(payload({ appIntegrity: { appRecognitionVerdict: 'UNRECOGNIZED_VERSION' } }), { expectedHash: hash, now: NOW }).includes('app:UNRECOGNIZED_VERSION'), 'unrecognized app');
check(judge(payload({ deviceIntegrity: { deviceRecognitionVerdict: [] } }), { expectedHash: hash, now: NOW }).includes('device'), 'device fails');
check(judge(payload({ deviceIntegrity: { deviceRecognitionVerdict: ['MEETS_BASIC_INTEGRITY'] } }), { expectedHash: hash, now: NOW }).includes('device'), 'basic only is not enough');
check(judge(payload({ accountDetails: { appLicensingVerdict: 'UNLICENSED' } }), { expectedHash: hash, now: NOW }).includes('license:UNLICENSED'), 'unlicensed');
check(judge({}, { expectedHash: hash, now: NOW }).length >= 5, 'empty payload fails everything');

// no key: off, every player allowed, Google never called
{
  const g = fakeGoogle({});
  const v = createVerifier({ saJson: '', mode: 'enforce', fetchImpl: g.fetchImpl, now: () => NOW, log: quiet });
  check(v.mode === 'off' && !v.enabled, 'missing key should turn checks off');
  const r = await v.verify('anything', hash);
  check(r.allow && !r.checked && g.calls.decode === 0, 'off mode must allow without calling Google');
}
{
  const v = createVerifier({ saJson: '{not json', mode: 'log', fetchImpl: async () => { throw new Error('no'); }, now: () => NOW, log: quiet });
  check(v.mode === 'off', 'broken key should turn checks off');
}
{
  const v = createVerifier({ saJson: SA, mode: 'off', fetchImpl: async () => { throw new Error('no'); }, now: () => NOW, log: quiet });
  check(v.mode === 'off', 'mode off');
}
{
  const v = createVerifier({ saJson: Buffer.from(SA).toString('base64'), fetchImpl: async () => { throw new Error('no'); }, now: () => NOW, log: quiet });
  check(v.mode === 'log', 'base64 key accepted, default mode is log');
}

// log mode: verdicts recorded, everyone allowed
{
  const g = fakeGoogle({ good: payload(), rooted: payload({ deviceIntegrity: { deviceRecognitionVerdict: [] } }) });
  const v = createVerifier({ saJson: SA, mode: 'log', fetchImpl: g.fetchImpl, now: () => NOW, log: quiet });
  const a = await v.verify('good', hash);
  check(a.checked && a.ok && a.allow, 'log: good token passes');
  check(g.calls.lastBody.integrityToken === 'good', 'token sent to Google as integrityToken');
  check(g.calls.lastAuth === 'Bearer at-1', 'decode uses the access token');
  const b = await v.verify('rooted', hash);
  check(b.checked && !b.ok && b.allow && b.reasons.includes('device'), 'log: failed token still allowed');
  const c = await v.verify(null, null);
  check(!c.checked && c.allow, 'log: browser without token allowed');
  const d = await v.verify('made-up', hash);
  check(d.checked && !d.ok && d.allow && d.reasons.includes('invalid-token'), 'log: invalid token noted, allowed');
  check(g.calls.token === 1, `access token should be cached, fetched ${g.calls.token} times`);
  check(v.stats.passed === 1 && v.stats.failed === 2 && v.stats.noToken === 1, `stats ${JSON.stringify(v.stats)}`);

  // the signed assertion is a valid RS256 JWT for the play integrity scope
  const [h, cl, sig] = g.calls.assertion.split('.');
  const claims = JSON.parse(Buffer.from(cl, 'base64url').toString());
  check(claims.scope === 'https://www.googleapis.com/auth/playintegrity' && claims.aud === 'https://oauth2.googleapis.com/token', 'jwt claims');
  const pub = crypto.createPublicKey(JSON.parse(SA).private_key);
  check(crypto.verify('RSA-SHA256', Buffer.from(`${h}.${cl}`), pub, Buffer.from(sig, 'base64url')), 'jwt signature');
}

// enforce mode: failed tokens rejected, Google trouble still lets players in
{
  const g = fakeGoogle({ good: payload(), sideload: payload({ appIntegrity: { appRecognitionVerdict: 'UNRECOGNIZED_VERSION' } }), replay: payload({ requestDetails: { requestHash: 'other' } }) });
  const v = createVerifier({ saJson: SA, mode: 'enforce', fetchImpl: g.fetchImpl, now: () => NOW, log: quiet });
  check(v.enforce, 'enforce mode on');
  check((await v.verify('good', hash)).allow, 'enforce: good token allowed');
  check(!(await v.verify('sideload', hash)).allow, 'enforce: unrecognized app rejected');
  check(!(await v.verify('replay', hash)).allow, 'enforce: token for another request rejected');
  check(!(await v.verify('made-up', hash)).allow, 'enforce: invalid token rejected');
  check(!(await v.verify('x'.repeat(20000), hash)).allow, 'enforce: oversized token rejected');
  check((await v.verify(undefined, null)).allow, 'enforce: browser without token allowed');
}
{
  const g = fakeGoogle({}, { decodeStatus: 503 });
  const v = createVerifier({ saJson: SA, mode: 'enforce', fetchImpl: g.fetchImpl, now: () => NOW, log: quiet });
  const r = await v.verify('good', hash);
  check(r.allow && !r.checked && v.stats.errors === 1, 'enforce: Google outage lets the player in');
}
{
  const g = fakeGoogle({}, { tokenStatus: 403 });
  const v = createVerifier({ saJson: SA, mode: 'enforce', fetchImpl: g.fetchImpl, now: () => NOW, log: quiet });
  check((await v.verify('good', hash)).allow, 'enforce: key problem lets the player in');
}
{
  const v = createVerifier({ saJson: SA, mode: 'enforce', fetchImpl: async () => { throw new Error('network down'); }, now: () => NOW, log: quiet });
  check((await v.verify('good', hash)).allow, 'enforce: network error lets the player in');
}

// access token refresh: expired cache and a 401 both fetch a new one
{
  let t = NOW;
  const g = fakeGoogle({ good: payload() });
  const v = createVerifier({ saJson: SA, mode: 'log', fetchImpl: g.fetchImpl, now: () => t, log: quiet });
  await v.verify('good', hash);
  t += 3600 * 1000;
  await v.verify('good', hash);
  check(g.calls.token === 2, 'expired access token refreshed');
  let first = true;
  const v2 = createVerifier({
    saJson: SA, mode: 'log', now: () => NOW, log: quiet,
    fetchImpl: async (url, opts) => {
      if (url.includes(':decodeIntegrityToken') && first) { first = false; return { status: 401, ok: false, json: async () => ({}) }; }
      return g.fetchImpl(url, opts);
    },
  });
  const r = await v2.verify('good', hash);
  check(r.ok, 'retry after 401 with a fresh access token');
}

if (failures) {
  console.error(`${failures} play integrity check(s) failed`);
  process.exit(1);
}
console.log('play integrity verifier: all checks passed');
