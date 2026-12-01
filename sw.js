// Bump CACHE on every release so clients pick up new files.
const CACHE = 'scrapyard-v3.20.0';
const ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './css/lobby.css',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './js/main.js',
  './js/state.js',
  './js/config.js',
  './js/maps.js',
  './js/util.js',
  './js/physics.js',
  './js/audio.js',
  './js/fx.js',
  './js/combat.js',
  './js/ai.js',
  './js/game.js',
  './js/input.js',
  './js/render.js',
  './js/native.js',
  './js/art.js',
  './js/meta.js',
  './js/ui.js',
  './js/terrain.js',
  './js/guns.js',
  './js/cloud.js',
  './js/firebase-config.js',
  './js/net.js',
  './js/net-config.js',
  './js/online-ui.js',
  './js/music.js',
  './assets/fonts/lilita-one.woff2',
  './assets/fonts/barlow-condensed-600.woff2',
  './assets/fonts/barlow-condensed-700.woff2',
  './assets/fonts/barlow-condensed-800.woff2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Network first (fresh deploys win), cache fallback for offline play.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('./index.html'))),
  );
});
