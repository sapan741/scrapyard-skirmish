// Google Play Integrity in the Android app. When the app creates or joins an online room it asks
// Google Play for a token that proves it is the real Play Store build on a genuine device; the
// game server checks the token with Google. Browsers and the iPhone app have no such check: there
// every function here returns null at once and online play works as before.
//
// Nothing here may block play: any failure or a slow answer gives null, and the room is joined
// without a token.

const TIMEOUT_MS = 2500;

const plugin = () => {
  const c = globalThis.Capacitor;
  if (!c || typeof c.getPlatform !== 'function' || c.getPlatform() !== 'android') return null;
  if (typeof c.isPluginAvailable === 'function' && !c.isPluginAvailable('PlayIntegrity')) return null;
  return c.Plugins ? c.Plugins.PlayIntegrity || null : null;
};

export const integrityAvailable = () => {
  try { return !!plugin(); } catch (e) { return false; }
};

// The request hash both sides compute. Must match requestHashFor() in server/integrity.mjs.
export async function requestHashFor(challenge, scope) {
  const data = new TextEncoder().encode(`${challenge}:${scope}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const withTimeout = (p, ms) => Promise.race([p, new Promise((resolve) => setTimeout(() => resolve(null), ms))]);

// Warm up the token provider (the app also does this by itself at start).
export function prepareIntegrity() {
  const pl = plugin();
  if (!pl || typeof pl.prepare !== 'function') return;
  try { pl.prepare().catch(() => {}); } catch (e) { /* ignore */ }
}

// A token for this challenge and scope ("create" or the room code), or null.
export async function integrityToken(challenge, scope) {
  try {
    const pl = plugin();
    if (!pl || !challenge || typeof pl.requestToken !== 'function') return null;
    const requestHash = await requestHashFor(challenge, scope);
    const res = await withTimeout(pl.requestToken({ requestHash }).catch(() => null), TIMEOUT_MS);
    const token = res && typeof res.token === 'string' ? res.token : null;
    return token || null;
  } catch (e) {
    return null;
  }
}
