// Google Play Integrity checks for players on the Android app.
//
// The app asks Google Play for a token when it creates or joins a room. The token is bound to
// a request hash: SHA-256 of "<challenge>:<scope>", where the challenge is a random string this
// server sends in its 'hi' message and the scope is "create" or the room code. The server asks
// Google to decode the token and checks that it came from the real Play Store build of the game,
// on a genuine Android device, for this request, just now.
//
// Browsers (vanveer.in, itch.io, CrazyGames) cannot get a token and are never turned away.
//
// Settings (environment variables, Fly secrets):
//   PLAY_INTEGRITY_SA_JSON  service account key (JSON text, or base64 of it). Without it the
//                           check is skipped entirely.
//   PLAY_INTEGRITY_MODE     off | log | enforce. Default log: record the verdict, let everyone
//                           play. enforce: turn away app players whose token fails the check.
import crypto from 'node:crypto';

export const PACKAGE_NAME = 'in.vanveer.game';
const SCOPE = 'https://www.googleapis.com/auth/playintegrity';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const API_BASE = 'https://playintegrity.googleapis.com/v1/';
const MAX_AGE_MS = 10 * 60 * 1000; // a token older than this is a replay, not a fresh join
const FUTURE_SKEW_MS = 60 * 1000;
const HTTP_TIMEOUT_MS = 4000;

// The request hash both sides compute. Must match requestHashFor() in js/integrity.js.
export function requestHashFor(challenge, scope) {
  return crypto.createHash('sha256').update(`${challenge}:${scope}`).digest('hex');
}

export function newChallenge() {
  return crypto.randomBytes(16).toString('hex');
}

function parseServiceAccount(raw) {
  if (!raw) return null;
  let text = String(raw).trim();
  if (!text.startsWith('{')) {
    try { text = Buffer.from(text, 'base64').toString('utf8'); } catch (e) { return null; }
  }
  try {
    const sa = JSON.parse(text);
    if (!sa.client_email || !sa.private_key) return null;
    return sa;
  } catch (e) {
    return null;
  }
}

const b64url = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');

// Checks one decoded payload. Returns a list of reasons it fails; empty means it passed.
export function judge(payload, { expectedHash, now = Date.now() } = {}) {
  const reasons = [];
  const p = payload || {};
  const req = p.requestDetails || {};
  if (req.requestPackageName !== PACKAGE_NAME) reasons.push('package');
  if (!expectedHash || req.requestHash !== expectedHash) reasons.push('hash');
  const ts = Number(req.timestampMillis);
  if (!Number.isFinite(ts) || now - ts > MAX_AGE_MS || ts - now > FUTURE_SKEW_MS) reasons.push('stale');
  const app = p.appIntegrity || {};
  if (app.appRecognitionVerdict !== 'PLAY_RECOGNIZED') reasons.push(`app:${app.appRecognitionVerdict || 'none'}`);
  const dev = (p.deviceIntegrity && p.deviceIntegrity.deviceRecognitionVerdict) || [];
  if (!Array.isArray(dev) || !dev.includes('MEETS_DEVICE_INTEGRITY')) reasons.push('device');
  const lic = p.accountDetails && p.accountDetails.appLicensingVerdict;
  if (lic !== 'LICENSED') reasons.push(`license:${lic || 'none'}`);
  return reasons;
}

export function createVerifier({
  saJson = process.env.PLAY_INTEGRITY_SA_JSON,
  mode = process.env.PLAY_INTEGRITY_MODE,
  fetchImpl = globalThis.fetch,
  now = () => Date.now(),
  log = (...a) => console.log(...a),
} = {}) {
  const sa = parseServiceAccount(saJson);
  const m = String(mode || 'log').trim().toLowerCase();
  const effectiveMode = !sa || m === 'off' ? 'off' : m === 'enforce' ? 'enforce' : 'log';
  if (saJson && !sa) log('play-integrity: PLAY_INTEGRITY_SA_JSON is not a valid service account key; checks are off');
  const stats = { mode: effectiveMode, passed: 0, failed: 0, errors: 0, noToken: 0 };
  let access = null; // { token, exp }
  let accessPending = null;

  async function getAccessToken() {
    if (access && access.exp - 60000 > now()) return access.token;
    if (accessPending) return accessPending;
    accessPending = (async () => {
      const iat = Math.floor(now() / 1000);
      const head = b64url({ alg: 'RS256', typ: 'JWT' });
      const claims = b64url({ iss: sa.client_email, scope: SCOPE, aud: sa.token_uri || TOKEN_URL, iat, exp: iat + 3600 });
      const sig = crypto.createSign('RSA-SHA256').update(`${head}.${claims}`).sign(sa.private_key).toString('base64url');
      const res = await fetchImpl(sa.token_uri || TOKEN_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claims}.${sig}` }).toString(),
        signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`token endpoint ${res.status}`);
      const j = await res.json();
      if (!j.access_token) throw new Error('no access_token');
      access = { token: j.access_token, exp: now() + (Number(j.expires_in) || 3600) * 1000 };
      return access.token;
    })();
    try { return await accessPending; } finally { accessPending = null; }
  }

  async function decode(token) {
    const call = async () => {
      const at = await getAccessToken();
      return fetchImpl(`${API_BASE}${PACKAGE_NAME}:decodeIntegrityToken`, {
        method: 'POST',
        headers: { authorization: `Bearer ${at}`, 'content-type': 'application/json' },
        body: JSON.stringify({ integrityToken: token }),
        signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
      });
    };
    let res = await call();
    if (res.status === 401) { access = null; res = await call(); } // revoked or expired early
    if (!res.ok) {
      const err = new Error(`decode ${res.status}`);
      err.status = res.status;
      throw err;
    }
    const j = await res.json();
    return j.tokenPayloadExternal;
  }

  // Result: { checked, ok, allow, reasons }.
  //   checked: Google was asked and answered.
  //   ok:      the token passed every check.
  //   allow:   the player may go on. Always true unless enforce mode rejected a failed token.
  // Anything that goes wrong on our side (no key, Google down, quota) lets the player in.
  async function verify(token, expectedHash) {
    if (effectiveMode === 'off') return { checked: false, ok: false, allow: true, reasons: ['off'] };
    if (!token || typeof token !== 'string') {
      stats.noToken++;
      return { checked: false, ok: false, allow: true, reasons: ['no-token'] };
    }
    if (token.length > 12000) {
      stats.failed++;
      return { checked: true, ok: false, allow: effectiveMode !== 'enforce', reasons: ['malformed'] };
    }
    let payload;
    try {
      payload = await decode(token);
    } catch (e) {
      // 400 means Google could not read the token at all: a made-up or damaged token.
      if (e.status === 400) {
        stats.failed++;
        return { checked: true, ok: false, allow: effectiveMode !== 'enforce', reasons: ['invalid-token'] };
      }
      stats.errors++;
      return { checked: false, ok: false, allow: true, reasons: [`error:${e.message}`] };
    }
    const reasons = judge(payload, { expectedHash, now: now() });
    const ok = reasons.length === 0;
    if (ok) stats.passed++; else stats.failed++;
    return { checked: true, ok, allow: ok || effectiveMode !== 'enforce', reasons };
  }

  return { mode: effectiveMode, enabled: effectiveMode !== 'off', enforce: effectiveMode === 'enforce', stats, verify };
}
