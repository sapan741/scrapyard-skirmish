// Bump CACHE on every release so clients pick up new files.
const CACHE = 'scrapyard-v3.22.0';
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
  './js/sprites.js',
  './css/kenney-ui.css',
  './assets/ui/bar-fill.png',
  './assets/ui/bar-track.png',
  './assets/ui/btn-blue.png',
  './assets/ui/btn-green.png',
  './assets/ui/btn-grey.png',
  './assets/ui/btn-red.png',
  './assets/ui/btn-yellow.png',
  './assets/ui/panel-blue.png',
  './assets/ui/panel-grey.png',
  './assets/ui/panel-white.png',
  './assets/ui/tab-on.png',
  './assets/sprites/fx/explosion_0.png',
  './assets/sprites/fx/explosion_1.png',
  './assets/sprites/fx/explosion_2.png',
  './assets/sprites/fx/explosion_3.png',
  './assets/sprites/fx/explosion_4.png',
  './assets/sprites/fx/explosion_5.png',
  './assets/sprites/fx/explosion_6.png',
  './assets/sprites/fx/explosion_7.png',
  './assets/sprites/fx/explosion_8.png',
  './assets/sprites/fx/flame.png',
  './assets/sprites/fx/muzzle.png',
  './assets/sprites/fx/muzzle_b.png',
  './assets/sprites/fx/smoke_0.png',
  './assets/sprites/fx/smoke_1.png',
  './assets/sprites/fx/smoke_2.png',
  './assets/sprites/fx/smoke_3.png',
  './assets/sprites/fx/smoke_4.png',
  './assets/sprites/fx/trace.png',
  './assets/sprites/bg/clouds.png',
  './assets/sprites/bg/far.png',
  './assets/sprites/bg/mid.png',
  './assets/sprites/bg/sky.png',
  './assets/sprites/chars/adventurer/arm.png',
  './assets/sprites/chars/adventurer/body_front.png',
  './assets/sprites/chars/adventurer/hand.png',
  './assets/sprites/chars/adventurer/head.png',
  './assets/sprites/chars/adventurer/head_focus.png',
  './assets/sprites/chars/adventurer/head_hurt.png',
  './assets/sprites/chars/adventurer/leg.png',
  './assets/sprites/chars/female/arm.png',
  './assets/sprites/chars/female/body_front.png',
  './assets/sprites/chars/female/hand.png',
  './assets/sprites/chars/female/head.png',
  './assets/sprites/chars/female/head_focus.png',
  './assets/sprites/chars/female/head_hurt.png',
  './assets/sprites/chars/female/leg.png',
  './assets/sprites/chars/player/arm.png',
  './assets/sprites/chars/player/body_front.png',
  './assets/sprites/chars/player/hand.png',
  './assets/sprites/chars/player/head.png',
  './assets/sprites/chars/player/head_focus.png',
  './assets/sprites/chars/player/head_hurt.png',
  './assets/sprites/chars/player/leg.png',
  './assets/sprites/chars/soldier/arm.png',
  './assets/sprites/chars/soldier/body_front.png',
  './assets/sprites/chars/soldier/hand.png',
  './assets/sprites/chars/soldier/head.png',
  './assets/sprites/chars/soldier/head_focus.png',
  './assets/sprites/chars/soldier/head_hurt.png',
  './assets/sprites/chars/soldier/leg.png',
  './assets/sprites/chars/zombie/arm.png',
  './assets/sprites/chars/zombie/body_front.png',
  './assets/sprites/chars/zombie/hand.png',
  './assets/sprites/chars/zombie/head.png',
  './assets/sprites/chars/zombie/head_focus.png',
  './assets/sprites/chars/zombie/head_hurt.png',
  './assets/sprites/chars/zombie/leg.png',
  './assets/sprites/props/block_planks.png',
  './assets/sprites/props/bush.png',
  './assets/sprites/props/cactus.png',
  './assets/sprites/props/fence_broken.png',
  './assets/sprites/props/grass.png',
  './assets/sprites/props/mushroom_brown.png',
  './assets/sprites/props/mushroom_red.png',
  './assets/sprites/props/rock.png',
  './assets/sprites/terrain/dirt.png',
  './assets/sprites/terrain/grass_top.png',
  './assets/sprites/terrain/metal_top.png',
  './assets/sprites/terrain/rock.png',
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
