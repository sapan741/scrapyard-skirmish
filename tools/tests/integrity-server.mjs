// Play Integrity on a real local game server, with Google mocked: older clients and browsers
// join as before, an app token that passes joins, and in enforce mode a failing one is turned away.
// Needs the server's packages: (cd server && npm install)
// Usage: node tools/tests/integrity-server.mjs
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../../server/package.json', import.meta.url));
const WebSocket = require('ws');

const PORT = 18000 + Math.floor(Math.random() * 1000);
const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
process.env.PORT = String(PORT);
process.env.PLAY_INTEGRITY_MODE = 'enforce';
process.env.PLAY_INTEGRITY_SA_JSON = JSON.stringify({ client_email: 'checker@example.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) });

// Fake Google: a token "pass|<hash>" or "fail|<hash>" decodes to a payload for that request hash.
let decodeCalls = 0;
globalThis.fetch = async (url, opts) => {
  const res = (status, body) => ({ status, ok: status < 300, json: async () => body });
  if (url.startsWith('https://oauth2.googleapis.com/')) return res(200, { access_token: 'at', expires_in: 3600 });
  decodeCalls++;
  const [kind, hash] = JSON.parse(opts.body).integrityToken.split('|');
  if (!hash) return res(400, {});
  return res(200, { tokenPayloadExternal: {
    requestDetails: { requestPackageName: 'in.vanveer.game', requestHash: hash, timestampMillis: String(Date.now()) },
    appIntegrity: { appRecognitionVerdict: 'PLAY_RECOGNIZED' },
    deviceIntegrity: { deviceRecognitionVerdict: kind === 'pass' ? ['MEETS_DEVICE_INTEGRITY'] : [] },
    accountDetails: { appLicensingVerdict: 'LICENSED' },
  } });
};
const realLog = console.log;
console.log = () => {}; // keep the server quiet
await import('../../server/index.mjs');
await new Promise((r) => setTimeout(r, 300));

let failures = 0;
const check = (cond, msg) => { if (!cond) { failures++; console.error('FAIL:', msg); } };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

function client() {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}`, { origin: 'https://vanveer.in' });
  const inbox = [];
  const waiters = [];
  ws.on('message', (d) => {
    const m = JSON.parse(d);
    if (m.t === 'pong') return;
    inbox.push(m);
    for (const w of waiters.splice(0)) w();
  });
  const next = async (t, ms = 2000) => {
    const end = Date.now() + ms;
    for (;;) {
      const i = inbox.findIndex((m) => m.t === t || m.t === 'err');
      if (i >= 0) return inbox.splice(i, 1)[0];
      if (Date.now() > end) return null;
      await new Promise((r) => { waiters.push(r); setTimeout(r, 50); });
    }
  };
  const open = new Promise((r) => ws.on('open', r));
  return { ws, next, open, send: (m) => ws.send(JSON.stringify(m)) };
}

// an older client: no challenge read, no token sent
const host = client();
await host.open;
host.send({ t: 'hello', name: 'Old' });
const hi = await host.next('hi');
check(hi && hi.t === 'hi' && typeof hi.ic === 'string' && hi.ic.length >= 16, 'hi carries a challenge');
host.send({ t: 'create' });
const room = await host.next('room');
check(room && room.t === 'room' && room.code, 'old client creates a room');
const code = room && room.code;

const browser = client();
await browser.open;
browser.send({ t: 'hello', name: 'Web' });
await browser.next('hi');
browser.send({ t: 'join', code });
const r2 = await browser.next('room');
check(r2 && r2.t === 'room' && r2.players.length === 2, 'browser without token joins in enforce mode');

// app with a passing token bound to its challenge and the room code
const app = client();
await app.open;
app.send({ t: 'hello', name: 'App' });
const ahi = await app.next('hi');
app.send({ t: 'join', code, it: `pass|${sha(`${ahi.ic}:${code}`)}` });
const r3 = await app.next('room');
check(r3 && r3.t === 'room' && r3.players.length === 3, 'app with a good token joins');

// app with a token for someone else's challenge (a replay) is turned away
const replay = client();
await replay.open;
replay.send({ t: 'hello', name: 'Replay' });
await replay.next('hi');
replay.send({ t: 'join', code, it: `pass|${sha(`${ahi.ic}:${code}`)}` });
const r4 = await replay.next('room');
check(r4 && r4.t === 'err' && /verified/.test(r4.msg), 'replayed token rejected in enforce mode');

// app on a device that fails the check is turned away from creating a room
const rooted = client();
await rooted.open;
rooted.send({ t: 'hello', name: 'Rooted' });
const rhi = await rooted.next('hi');
rooted.send({ t: 'create', it: `fail|${sha(`${rhi.ic}:create`)}` });
const r5 = await rooted.next('room');
check(r5 && r5.t === 'err', 'failing device cannot create a room in enforce mode');

const health = await new Promise((resolve) => {
  require('node:http').get(`http://127.0.0.1:${PORT}/health`, (res) => {
    let b = '';
    res.on('data', (c) => { b += c; });
    res.on('end', () => resolve(JSON.parse(b)));
  });
});
check(health.integrity && health.integrity.mode === 'enforce' && health.integrity.passed === 1 && health.integrity.failed === 2, `health ${JSON.stringify(health.integrity)}`);
check(decodeCalls === 3, `one Google call per token, got ${decodeCalls}`);

console.log = realLog;
if (failures) { console.error(`${failures} server integrity check(s) failed`); process.exit(1); }
console.log('play integrity on the game server: all checks passed');
process.exit(0);
