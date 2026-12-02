// Accounts and cloud save. Every player starts as a guest (anonymous Firebase account)
// so progress is backed up from the first match; signing in with Google links that
// guest to a permanent account usable on any device. Without a config the game stays
// fully offline and this module does nothing.
import { FIREBASE_CONFIG } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/10.12.2';
const listeners = new Set();
const state = { enabled: !!FIREBASE_CONFIG, ready: false, user: null, syncing: false, error: '' };
let fb = null;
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

// hooks: { get() -> {profile, name, color, savedAt}, apply(data) }
export async function initCloud(h) {
  hooks = h;
  if (!state.enabled) return;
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

// Link the current guest to Google. If that Google account already has a save, switch
// to it (its progress is the one the player chose to keep across devices).
export async function signInGoogle() {
  if (!state.enabled) return;
  const { A, auth } = await loadSdk();
  const provider = new A.GoogleAuthProvider();
  try {
    if (auth.currentUser && auth.currentUser.isAnonymous) await A.linkWithPopup(auth.currentUser, provider);
    else await A.signInWithPopup(auth, provider);
    await pull();
  } catch (e) {
    if (e && e.code === 'auth/credential-already-in-use') {
      const cred = A.GoogleAuthProvider.credentialFromError(e);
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

// Delete the player's account: the cloud save first, then the sign-in itself. A fresh
// guest account starts afterwards so the game keeps working.
export async function deleteAccount() {
  if (!state.enabled) return;
  const { A, F, db, auth } = await loadSdk();
  const u = auth.currentUser;
  if (!u) return;
  await F.deleteDoc(F.doc(db, 'players', u.uid));
  try {
    await A.deleteUser(u);
  } catch (e) {
    if (e && e.code === 'auth/requires-recent-login' && !u.isAnonymous) {
      await A.reauthenticateWithPopup(u, new A.GoogleAuthProvider());
      await A.deleteUser(u);
    } else throw e;
  }
  try { localStorage.removeItem('ssk_google'); } catch (e) { /* ignore */ }
}
