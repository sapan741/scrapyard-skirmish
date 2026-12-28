export const TAU = Math.PI * 2;

export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];
export const approach = (v, t, d) => (v < t ? Math.min(v + d, t) : Math.max(v - d, t));

export function angDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const HTML_ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => HTML_ESC[c]);

const HEX_COLOR = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
export const safeColor = (c, fallback = '#9aa3ad') => (typeof c === 'string' && HEX_COLOR.test(c) ? c : fallback);

export function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// localStorage wrapper that never throws (private mode, sandboxed frames, quota).
// `mirror`, when a portal sets it, also receives every write (key with prefix, JSON text).
export const store = {
  mirror: null,
  get(key, fallback) {
    try {
      const v = globalThis.localStorage && localStorage.getItem('ssk_' + key);
      return v == null ? fallback : JSON.parse(v);
    } catch (e) {
      return fallback;
    }
  },
  set(key, value) {
    try {
      if (globalThis.localStorage) localStorage.setItem('ssk_' + key, JSON.stringify(value));
    } catch (e) {
      /* ignore */
    }
    if (store.mirror) {
      try { store.mirror('ssk_' + key, JSON.stringify(value)); } catch (e) { /* ignore */ }
    }
  },
};
