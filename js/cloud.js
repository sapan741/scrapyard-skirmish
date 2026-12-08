// Accounts and cloud save. Every player starts as a guest (anonymous Firebase account)
// so progress is backed up from the first match; signing in with Google links that
// guest to a permanent account usable on any device. Without a config the game stays
// fully offline and this module does nothing.
import { FIREBASE_CONFIG } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/10.12.2';
const listeners = new Set();

// Skip automatic Firebase sign-in and analytics during local dev runs or browser automation
// so test runs do not create anonymous player accounts or pollute metrics.
function isLocalOrAutomated() {
  if (typeof navigator !== 'undefined' && navigator.webdriver) return true;
  if (typeof location === 'undefined') return true;
  const c = globalThis.Capacitor;
  const native = !!(c && typeof c.isNativePlatform === 'function' && c.isNativePlatform());
  if (!native && (location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.hostname === '::1')) return true;
  return false;
}

const state = { enabled: !!FIREBASE_CONFIG && !isLocalOrAutomated(), ready: false, user: null, syncing: false, error: '' };
let fb = null;
let anMod = null;
let hooks = null;
let pushTimer = 0;

export const cloudState = () => state;
export const onCloud = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach((fn) => { try { fn(state); } catch (e) { /* ignore */ } });

async function loadSdk() {
  if (fb) return fb;
  const [app, auth, fs] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-auth.js`),
    import(`${SDK}/firebase-firestore.js`),
  ]);
  const a = app.initializeApp(FIREBASE_CONFIG);
  // Keep the session in localStorage first: IndexedDB sessions are not reliably kept
  // by iPhone home-screen apps between launches. IndexedDB remains the fallback.
  let au;
  try {
    au = auth.initializeAuth(a, {
      persistence: [auth.browserLocalPersistence, auth.indexedDBLocalPersistence],
      popupRedirectResolver: auth.browserPopupRedirectResolver,
    });
  } catch (e) {
    au = auth.getAuth(a);
  }
  fb = { app: a, A: auth, F: fs, auth: au, db: fs.getFirestore(a) };
  return fb;
}

// hooks: { get() -> {profile, name, color, savedAt}, apply(data), version?: string }
export async function initCloud(h) {
  hooks = h;
  if (!state.enabled) return;
  trackSession(h && h.version);
  try {
    const { A, auth } = await loadSdk();
    A.onAuthStateChanged(auth, async (u) => {
      state.user = u ? { uid: u.uid, guest: u.isAnonymous, email: u.email || '', name: u.displayName || '' } : null;
      if (u && !u.isAnonymous) { try { localStorage.setItem('ssk_google', u.email || '1'); } catch (e) { /* ignore */ } }
      state.lost = !!(u && u.isAnonymous && (() => { try { return localStorage.getItem('ssk_google'); } catch (e) { return null; } })());
      state.ready = true;
      emit();
      if (u) await pull();
      else A.signInAnonymously(auth).catch((e) => fail(e));
    });
  } catch (e) {
    fail(e);
  }
}

async function loadAnalytics() {
  if (!state.enabled) return null;
  if (anMod !== null) return anMod;
  try {
    const { app } = await loadSdk();
    const an = await import(`${SDK}/firebase-analytics.js`);
    if (typeof an.isSupported === 'function' && !(await an.isSupported())) { anMod = false; return null; }
    const inst = an.getAnalytics(app);
    if (typeof an.setAnalyticsCollectionEnabled === 'function') an.setAnalyticsCollectionEnabled(inst, true);
    anMod = { log: (name, params) => an.logEvent(inst, name, params) };
    return anMod;
  } catch (e) {
    anMod = false;
    return null;
  }
}

// Lightweight anonymous telemetry via Firebase Analytics; no personal identifiers.
export function track(event, params = {}) {
  if (!state.enabled) return;
  loadAnalytics().then((an) => {
    if (an) an.log(event, params);
  }).catch(() => {});
}

function trackSession(version) {
  track('session_begin', version ? { version: String(version).slice(0, 20) } : {});
  try {
    const d = new Date();
    const today = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    const firstRaw = localStorage.getItem('ssk_first_day');
    if (!firstRaw) { localStorage.setItem('ssk_first_day', String(today)); return; }
    const diff = today - Number(firstRaw);
    if (diff === 1 && !localStorage.getItem('ssk_d1_sent')) {
      localStorage.setItem('ssk_d1_sent', '1');
      track('day_1_return', { days_since_first: 1 });
    }
  } catch (e) { /* ignore */ }
}

function fail(e) {
  state.error = (e && (e.code || e.message)) || 'Cloud unavailable';
  state.syncing = false;
  emit();
}

const docRef = () => fb.F.doc(fb.db, 'players', fb.auth.currentUser.uid);

// Newest save wins. A fresh install (never saved) always takes the cloud copy.
async function pull() {
  if (!fb || !fb.auth.currentUser) return;
  state.syncing = true;
  emit();
  try {
    const snap = await fb.F.getDoc(docRef());
    const local = hooks.get();
    if (snap.exists()) {
      const remote = snap.data();
      if ((remote.savedAt || 0) > (local.savedAt || 0)) hooks.apply(remote);
      else if ((local.savedAt || 0) > (remote.savedAt || 0)) await push(true);
    } else {
      await push(true);
    }
    state.syncing = false;
    state.error = '';
    emit();
  } catch (e) {
    fail(e);
  }
}

export async function push(now = false) {
  if (!fb || !fb.auth.currentUser) return;
  if (!now) {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => push(true), 2500);
    return;
  }
  const d = hooks.get();
  await fb.F.setDoc(docRef(), {
    profile: d.profile, name: d.name, color: d.color, savedAt: d.savedAt || Date.now(),
    updated: fb.F.serverTimestamp(), v: 1,
  }).catch((e) => fail(e));
}

// In the Android app Google sign-in runs natively (Credential Manager through the Capacitor
// social-login plugin): web popups are blocked inside app WebViews. The plugin returns a
// Google ID token, which Firebase turns into the same account as signing in on the website.
// GOOGLE_WEB_CLIENT_ID is the project's public OAuth web client ID (not a secret).
const GOOGLE_WEB_CLIENT_ID = '687157857945-1hvaun2iq7rh0enp5plou2tgtsiqqnve.apps.googleusercontent.com';
const isNativeApp = () => {
  const c = globalThis.Capacitor;
  return !!(c && typeof c.isNativePlatform === 'function' && c.isNativePlatform());
};
const socialLogin = () => {
  const c = globalThis.Capacitor;
  return c && c.Plugins ? c.Plugins.SocialLogin : null;
};
export const canSignInWithGoogle = () => state.enabled && (!isNativeApp() || !!socialLogin());
let socialReady = null;
async function nativeGoogleCredential(A) {
  const sl = socialLogin();
  if (!sl) throw Object.assign(new Error('Google sign-in is not available in this build'), { code: 'native/unavailable' });
  if (!socialReady) socialReady = sl.initialize({ google: { webClientId: GOOGLE_WEB_CLIENT_ID, skipAuthOnlyAuthorizationAfterSignIn: true } });
  await socialReady;
  let res;
  try {
    res = await sl.login({ provider: 'google', options: {} });
  } catch (e) {
    // closing the Google account picker is not an error worth showing
    if (/cancel/i.test(String((e && (e.code || e.message)) || ''))) throw Object.assign(new Error('cancelled'), { code: 'auth/popup-closed-by-user' });
    throw e;
  }
  const token = res && res.result && res.result.idToken;
  if (!token) throw Object.assign(new Error('Google did not return an ID token'), { code: 'native/no-token' });
  return A.GoogleAuthProvider.credential(token);
}

// Link the current guest to Google. If that Google account already has a save, switch
// to it (its progress is the one the player chose to keep across devices).
export async function signInGoogle() {
  if (!state.enabled) return;
  const { A, auth } = await loadSdk();
  const native = isNativeApp();
  const provider = new A.GoogleAuthProvider();
  let nativeCred = null;
  try {
    if (native) {
      nativeCred = await nativeGoogleCredential(A);
      if (auth.currentUser && auth.currentUser.isAnonymous) await A.linkWithCredential(auth.currentUser, nativeCred);
      else await A.signInWithCredential(auth, nativeCred);
    } else if (auth.currentUser && auth.currentUser.isAnonymous) await A.linkWithPopup(auth.currentUser, provider);
    else await A.signInWithPopup(auth, provider);
    await pull();
  } catch (e) {
    if (e && e.code === 'auth/credential-already-in-use') {
      const cred = A.GoogleAuthProvider.credentialFromError(e) || nativeCred;
      if (cred) {
        hooks.resetLocalTime();
        await A.signInWithCredential(auth, cred);
        return;
      }
    }
    if (e && (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request')) return;
    fail(e);
    throw e;
  }
  const u = auth.currentUser;
  state.user = { uid: u.uid, guest: u.isAnonymous, email: u.email || '', name: u.displayName || '' };
  emit();
}

export async function signOutCloud() {
  if (!fb) return;
  await push(true);
  try { localStorage.removeItem('ssk_google'); } catch (e) { /* ignore */ }
  // forget the Google account in the app too, so the picker shows again next time
  if (isNativeApp() && socialLogin()) await socialLogin().logout({ provider: 'google' }).catch(() => {});
  await fb.A.signOut(fb.auth);
}

// Feedback and crash reports: one short note per player per minute (the security rules
// refuse a second one in the same minute), with the version and device for context.
export async function report(kind, text, version) {
  if (!state.enabled) return false;
  try {
    const { F, db, auth } = await loadSdk();
    const u = auth.currentUser;
    if (!u) return false;
    const id = `${u.uid}_${Math.floor(Date.now() / 60000)}`;
    await F.setDoc(F.doc(db, 'reports', id), {
      kind, uid: u.uid, text: String(text).slice(0, 2000), version: String(version).slice(0, 20),
      device: `${navigator.userAgent} | ${screen.width}x${screen.height}`.slice(0, 300), at: F.serverTimestamp(),
    });
    return true;
  } catch (e) {
    return false;
  }
}

// ---------- Vanveer Cup: each player's best Quick Play score, readable by everyone ----------
// Open until the end of the reunion day (13 Dec 2026, India time).
export const CUP_END = Date.UTC(2026, 11, 13, 18, 30);
// qualifying also closes the moment the owner opens the Final
let finalOpen = false;
export const setFinalOpen = (v) => { finalOpen = !!v; };
export const cupOpen = () => Date.now() < CUP_END && !finalOpen;

export async function submitCup(entry) {
  if (!state.enabled) return false;
  try {
    const { F, db, auth } = await loadSdk();
    const u = auth.currentUser;
    if (!u) return false;
    await F.setDoc(F.doc(db, 'cup', u.uid), {
      name: String(entry.name || 'Player').slice(0, 12), batch: String(entry.batch || '').slice(0, 4),
      best: Math.max(0, Math.min(9000, entry.best | 0)), kills: Math.max(0, Math.min(40, entry.kills | 0)),
      updated: F.serverTimestamp(),
    });
    return true;
  } catch (e) {
    return false;
  }
}

// Cup Final: { open, finalists: [uid], names: { uid: name }, map } or null when not set up.
export async function finalConfig() {
  if (!state.enabled) return null;
  try {
    const { F, db } = await loadSdk();
    const d = await F.getDoc(F.doc(db, 'cupFinal', 'config'));
    return d.exists() ? d.data() : null;
  } catch (e) {
    return null;
  }
}
// live updates of the Final config, so phones already open react when the host starts it
export async function watchFinal(cb) {
  if (!state.enabled) return;
  try {
    const { F, db } = await loadSdk();
    F.onSnapshot(F.doc(db, 'cupFinal', 'config'), (d) => cb(d.exists() ? d.data() : null), () => {});
  } catch (e) { /* offline: no Final */ }
}
export async function myUid() {
  if (!state.enabled) return null;
  try { const { auth } = await loadSdk(); return auth.currentUser ? auth.currentUser.uid : null; } catch (e) { return null; }
}
// one round per finalist: the entry can only be created once
export async function submitFinal(entry) {
  if (!state.enabled) return false;
  try {
    const { F, db, auth } = await loadSdk();
    const u = auth.currentUser;
    if (!u) return false;
    await F.setDoc(F.doc(db, 'cupFinal', u.uid), {
      name: String(entry.name || 'Player').slice(0, 12), batch: String(entry.batch || '').slice(0, 4),
      score: Math.max(0, Math.min(9000, entry.score | 0)), kills: Math.max(0, Math.min(40, entry.kills | 0)),
      updated: F.serverTimestamp(),
    });
    return true;
  } catch (e) {
    return false;
  }
}

export async function cupTop(n = 20) {
  if (!state.enabled) return null;
  try {
    const { F, db, auth } = await loadSdk();
    const snap = await F.getDocs(F.query(F.collection(db, 'cup'), F.orderBy('best', 'desc'), F.limit(n)));
    const me = auth.currentUser && auth.currentUser.uid;
    return snap.docs.map((d) => ({ ...d.data(), you: d.id === me }));
  } catch (e) {
    return null;
  }
}

// 1-based rank of a score (players with a strictly higher best, plus one).
export async function cupRank(best) {
  if (!state.enabled || !best) return 0;
  try {
    const { F, db } = await loadSdk();
    const c = await F.getCountFromServer(F.query(F.collection(db, 'cup'), F.where('best', '>', best)));
    return c.data().count + 1;
  } catch (e) {
    return 0;
  }
}

// Delete the player's account: the cloud save first, then the sign-in itself. A fresh
// guest account starts afterwards so the game keeps working.
export async function deleteAccount() {
  if (!state.enabled) return;
  const { A, F, db, auth } = await loadSdk();
  const u = auth.currentUser;
  if (!u) return;
  await F.deleteDoc(F.doc(db, 'players', u.uid));
  await F.deleteDoc(F.doc(db, 'cup', u.uid)).catch(() => {});
  try {
    await A.deleteUser(u);
  } catch (e) {
    if (e && e.code === 'auth/requires-recent-login' && !u.isAnonymous) {
      if (isNativeApp()) await A.reauthenticateWithCredential(u, await nativeGoogleCredential(A));
      else await A.reauthenticateWithPopup(u, new A.GoogleAuthProvider());
      await A.deleteUser(u);
    } else throw e;
  }
  try { localStorage.removeItem('ssk_google'); } catch (e) { /* ignore */ }
}
