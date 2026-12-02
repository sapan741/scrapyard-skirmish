// Bump CACHE on every release so clients pick up new files.
const CACHE = 'scrapyard-v3.33.0';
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
  './js/training.js',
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
  './js/sprites.js',
  './assets/sprites/guns/assault.png',
  './assets/sprites/guns/flamer.png',
  './assets/sprites/guns/nade_frag.png',
  './assets/sprites/guns/nade_gas.png',
  './assets/sprites/guns/nade_prox.png',
  './assets/sprites/guns/pistol.png',
  './assets/sprites/guns/rail.png',
  './assets/sprites/guns/rocket.png',
  './assets/sprites/guns/shotgun.png',
  './assets/sprites/guns/smg.png',
  './assets/sprites/guns/sniper.png',
  './assets/sprites/fx/flame.png',
  './assets/sprites/fx/smoke_0.png',
  './assets/sprites/fx/smoke_1.png',
  './assets/sprites/fx/smoke_2.png',
  './assets/sprites/fx/smoke_3.png',
  './assets/sprites/fx/smoke_4.png',
  './assets/sprites/chars/trooper/arm.png',
  './assets/sprites/chars/trooper/body_front.png',
  './assets/sprites/chars/trooper/hand.png',
  './assets/sprites/chars/trooper/head.png',
  './assets/sprites/chars/trooper/head_focus.png',
  './assets/sprites/chars/trooper/head_hurt.png',
  './assets/sprites/chars/trooper/leg.png',
  './assets/sprites/chars/robo_cyan/arm.png',
  './assets/sprites/chars/robo_cyan/body_front.png',
  './assets/sprites/chars/robo_cyan/hand.png',
  './assets/sprites/chars/robo_cyan/head.png',
  './assets/sprites/chars/robo_cyan/head_focus.png',
  './assets/sprites/chars/robo_cyan/head_hurt.png',
  './assets/sprites/chars/robo_cyan/leg.png',
  './assets/sprites/chars/robo_lime/arm.png',
  './assets/sprites/chars/robo_lime/body_front.png',
  './assets/sprites/chars/robo_lime/hand.png',
  './assets/sprites/chars/robo_lime/head.png',
  './assets/sprites/chars/robo_lime/head_focus.png',
  './assets/sprites/chars/robo_lime/head_hurt.png',
  './assets/sprites/chars/robo_lime/leg.png',
  './assets/sprites/chars/robo_pink/arm.png',
  './assets/sprites/chars/robo_pink/body_front.png',
  './assets/sprites/chars/robo_pink/hand.png',
  './assets/sprites/chars/robo_pink/head.png',
  './assets/sprites/chars/robo_pink/head_focus.png',
  './assets/sprites/chars/robo_pink/head_hurt.png',
  './assets/sprites/chars/robo_pink/leg.png',
  './assets/sprites/chars/robo_amber/arm.png',
  './assets/sprites/chars/robo_amber/body_front.png',
  './assets/sprites/chars/robo_amber/hand.png',
  './assets/sprites/chars/robo_amber/head.png',
  './assets/sprites/chars/robo_amber/head_focus.png',
  './assets/sprites/chars/robo_amber/head_hurt.png',
  './assets/sprites/chars/robo_amber/leg.png',
  './assets/sprites/chars/nova/arm.png',
  './assets/sprites/chars/nova/body_front.png',
  './assets/sprites/chars/nova/hand.png',
  './assets/sprites/chars/nova/head.png',
  './assets/sprites/chars/nova/head_focus.png',
  './assets/sprites/chars/nova/head_hurt.png',
  './assets/sprites/chars/nova/leg.png',
  './assets/sprites/chars/brute/arm.png',
  './assets/sprites/chars/brute/body_front.png',
  './assets/sprites/chars/brute/hand.png',
  './assets/sprites/chars/brute/head.png',
  './assets/sprites/chars/brute/head_focus.png',
  './assets/sprites/chars/brute/head_hurt.png',
  './assets/sprites/chars/brute/leg.png',
  './assets/sprites/chars/ghost/arm.png',
  './assets/sprites/chars/ghost/body_front.png',
  './assets/sprites/chars/ghost/hand.png',
  './assets/sprites/chars/ghost/head.png',
  './assets/sprites/chars/ghost/head_focus.png',
  './assets/sprites/chars/ghost/head_hurt.png',
  './assets/sprites/chars/ghost/leg.png',
  './assets/sprites/chars/cyber/arm.png',
  './assets/sprites/chars/cyber/body_front.png',
  './assets/sprites/chars/cyber/hand.png',
  './assets/sprites/chars/cyber/head.png',
  './assets/sprites/chars/cyber/head_focus.png',
  './assets/sprites/chars/cyber/head_hurt.png',
  './assets/sprites/chars/cyber/leg.png',
  './assets/sprites/chars/ranger/arm.png',
  './assets/sprites/chars/ranger/body_front.png',
  './assets/sprites/chars/ranger/hand.png',
  './assets/sprites/chars/ranger/head.png',
  './assets/sprites/chars/ranger/head_focus.png',
  './assets/sprites/chars/ranger/head_hurt.png',
  './assets/sprites/chars/ranger/leg.png',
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
