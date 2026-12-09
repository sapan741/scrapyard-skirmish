// Native app integration (Capacitor). Every call is optional: in a normal browser
// window.Capacitor is absent and these functions do nothing.

const cap = () => globalThis.Capacitor;
const plugin = (name) => {
  const c = cap();
  return c && c.Plugins ? c.Plugins[name] : null;
};

export const isNative = () => {
  const c = cap();
  return !!(c && typeof c.isNativePlatform === 'function' && c.isNativePlatform());
};

// Web game portals (itch.io, CrazyGames) get a build with <html data-portal="...">.
// There the game runs inside the portal's frame: no Google sign-in, no offline cache.
export const portal = () => document.documentElement.dataset.portal || '';

let lastBuzz = 0;

export function initNative() {
  if (!isNative()) return;
  document.documentElement.classList.add('native');
  const sb = plugin('StatusBar');
  if (sb && sb.hide) sb.hide().catch(() => {});
  const so = plugin('ScreenOrientation');
  if (so && so.lock) so.lock({ orientation: 'landscape' }).catch(() => {});
}

export function onBackButton(handler) {
  if (!isNative()) return;
  const app = plugin('App');
  if (!app || !app.addListener) return;
  app.addListener('backButton', ({ canGoBack }) => {
    if (handler && handler()) return;
    if (!canGoBack && app.minimizeApp) app.minimizeApp();
  });
}

// style: 'light' | 'medium' | 'heavy'
export function buzz(style = 'light', minGapMs = 70) {
  if (!isNative()) return;
  const now = Date.now();
  if (now - lastBuzz < minGapMs) return;
  lastBuzz = now;
  const h = plugin('Haptics');
  if (h && h.impact) h.impact({ style: style.toUpperCase() }).catch(() => {});
}
