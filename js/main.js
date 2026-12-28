import { G, view, cam } from './state.js';
import { PLAYER_COLORS, VERSION, HEROES, DEFAULT_HERO, WAVES, SPECTATE_ENABLED } from './config.js';
import { store, escapeHtml, safeColor } from './util.js';
import { Snd } from './audio.js';
import { startMatch, update, frameTimers, updateCamera } from './game.js';
import { bindInput, readPlayerInput, clearInput } from './input.js';
import { setContext, renderWorld, renderHUD, renderMenuScene, drawControlsEditor } from './render.js';
import { initUI, showScreen, hideScreens, tickUI, runLoading, currentScreen, editorState, ensureControls, toast, goBack, promptNewPlayer, autoGuest, setPlayerName } from './ui.js';
import { profile, applyMatch } from './meta.js';
import { metalPattern, cratePattern, sandbagPattern, trussPattern, hazardPattern, backdrop, glowSprite, scorchSprite } from './art.js';
import { loadMapArt } from './terrain.js';
import { loadSprites, spritesReady } from './sprites.js';
import * as Cloud from './cloud.js';
import { Music, Theme } from './music.js';
import { net, netFrame, setNetHooks, leaveMatch, netAvailable } from './net.js';
import { initOnlineUI, showOnlineScreen, startWatching, quickRoom } from './online-ui.js';
import { setSaveHook, loadProfile, touchProfile, saveLocal } from './meta.js';
import { MAPS } from './maps.js';
import { initNative, isNative, buzz, portal, onBackButton } from './native.js';

const $ = (id) => document.getElementById(id);

// CrazyGames build only: its SDK reports loading and gameplay, invites and the player's username.
let CG = null;
let cgLoading = true;
const cgReady = portal() === 'crazygames'
  ? import('./crazygames.js')
    .then((m) => m.initCrazyGames({ onName: (n) => setPlayerName(n), onJoin: (code) => inviteJoin(code) }))
    .then((c) => { if (c && c.on) { CG = c; if (cgLoading) CG.loadingStart(); } })
    .catch(() => {})
  : null;
// a friend's CrazyGames invite accepted while the game is open: leave whatever is running and join
function inviteJoin(code) {
  if (G.state === 'play' || G.state === 'end') toMenu();
  autoGuest();
  quickRoom(code);
}
let cgPlaying = false;
let cgBestAtStart = 0;

const canvas = $('game');
const ctx = canvas.getContext('2d');
setContext(ctx);

const DEFAULTS = { name: 'Player', mode: 'surv', map: '0', speed: 'normal', lighting: 'dusk', bots: '3', skill: '1', color: PLAYER_COLORS[0], hero: DEFAULT_HERO, skin: DEFAULT_HERO };
const settings = Object.assign({}, DEFAULTS, store.get('settings', {}));
if (!HEROES[settings.hero] || !HEROES[settings.hero].built) settings.hero = (HEROES[settings.skin] && HEROES[settings.skin].built) ? settings.skin : DEFAULT_HERO;
settings.skin = settings.hero;
G.settings = settings;

// ---------- sizing ----------
function measureSafe() {
  const probe = $('safe-probe');
  if (!probe) return;
  const cs = getComputedStyle(probe);
  view.safe.l = parseFloat(cs.paddingLeft) || 0;
  view.safe.r = parseFloat(cs.paddingRight) || 0;
  view.safe.t = parseFloat(cs.paddingTop) || 0;
  view.safe.b = parseFloat(cs.paddingBottom) || 0;
}

// Render at the screen's real pixel density (up to 3x) so sprites stay sharp;
// if frames run slow the cap drops once to 1.5x.
// Phones draw at most 2 device pixels per screen point: a 3x screen looks the same at 2x, and 3x
// means 2.25 times more pixels to paint every frame, the main reason phones dropped below 60 fps.
let dprCap = 2;
function resize() {
  view.W = window.innerWidth;
  view.H = window.innerHeight;
  view.DPR = Math.min(window.devicePixelRatio || 1, dprCap);
  canvas.width = Math.round(view.W * view.DPR);
  canvas.height = Math.round(view.H * view.DPR);
  canvas.style.width = view.W + 'px';
  canvas.style.height = view.H + 'px';
  measureSafe();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
resize();

// ---------- screens ----------
function show(id, on) { $(id).classList.toggle('hidden', !on); }
const saveSettings = () => { store.set('settings', settings); touchProfile(); };

function syncMute() {
  $('mute').textContent = Snd.userMuted ? 'Sound: Off' : 'Sound: On';
  if (Snd.muted) Theme.stop();
}

function toggleMute() {
  Snd.setMuted(!Snd.userMuted);
  syncMute();
}

function tryFullscreen() {
  if (isNative() || !matchMedia('(pointer: coarse)').matches) return;
  const el = document.documentElement;
  if (document.fullscreenElement || !el.requestFullscreen) return;
  el.requestFullscreen({ navigationUI: 'hide' })
    .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'))
    .catch(() => {});
}

let matchStartedAt = 0;

function activeCharacter() {
  return settings.hero || settings.skin || 'trooper';
}

function play(mode) {
  online = false;
  const m = typeof mode === 'string' ? mode : settings.mode;
  Music.play('battle');
  $('again').textContent = 'Play again';
  Snd.init();
  Snd.warcallDone = true;
  Snd.sample('start', 0.9); // dhol roll as the match begins
  tryFullscreen();
  clearInput();
  hideScreens();
  show('end', false);
  show('pause', false);
  G.touch = matchMedia('(pointer: coarse)').matches;
  settings.loadout = profile().loadout;
  // a finalist's Quick Play round is always on the Final's map
  const finalMap = m === 'surv' && amFinalist() && final.cfg.map != null ? String(final.cfg.map) : null;
  cgBestAtStart = store.get('survBest', 0);
  startMatch({ ...settings, mode: m, map: finalMap || settings.map || '0' });
  matchStartedAt = performance.now();
  Cloud.track('match_start', { mode: G.mode, map: G.map ? G.map.name : String(settings.map || '0'), character: activeCharacter() });
  $('again').textContent = m === 'train' ? 'Play a match' : 'Play again';
  show('train-skip', m === 'train');
}

// Training can always be skipped: it counts as done and a Quick Play match starts.
$('train-skip').addEventListener('click', () => {
  const P = profile();
  if (!P.trained) { P.trained = true; touchProfile(); }
  show('train-skip', false);
  settings.mode = 'surv';
  play('surv');
});

function toMenu() {
  show('train-skip', false);
  Music.play('lobby');
  const wasOnline = G.net || online;
  if (G.net) leaveMatch();
  online = false;
  G.state = 'menu';
  G.paused = false;
  Snd.silence();
  show('pause', false);
  show('end', false);
  showScreen(wasOnline && net.room ? 'online' : 'menu');
}

function setPaused(p) {
  if (G.state !== 'play') return;
  G.paused = p;
  clearInput();
  show('pause', p);
  Music.setDuck(p ? 0.45 : 1);
  $('restart').classList.toggle('hidden', !!G.net);
  if (p && !G.net) Snd.silence();
}

G.hooks.togglePause = () => setPaused(!G.paused);
G.hooks.buzz = buzz;
G.hooks.toggleMute = () => { toggleMute(); };
G.hooks.onEnd = (res) => {
  show('train-skip', false);
  Music.play('lobby');
  const you = (res.rows || []).find((r) => r.you) || { kills: 0, deaths: 0 };
  const length = matchStartedAt ? Math.max(0, Math.round((performance.now() - matchStartedAt) / 1000)) : Math.round(G.time || 0);
  matchStartedAt = 0;
  if (!G.spectate) Cloud.track('match_end', {
    mode: res.mode,
    map: res.map,
    character: activeCharacter(),
    length,
    kills: you.kills,
    deaths: you.deaths,
  });
  if (!G.spectate) applyMatch(res); // a big screen earns no XP or coins
  // CrazyGames celebration: a win, or beating your own best Quick Play score
  if (CG && !G.spectate && (res.won || res.winner === 'You win' || (res.mode === 'surv' && cgBestAtStart > 0 && res.score > cgBestAtStart))) CG.happytime();
  const newBest = cupAfterMatch(res, you);
  // Kept deliberately simple: the result, your kills and score, and the next step.
  $('end-title').textContent = res.mode === 'surv' ? (res.won ? 'You win' : `Wave ${res.wave} of ${WAVES.length}`) : res.winner;
  const num = (n, label, tag = '') => `<div class="end-num"><b>${n}</b><span>${label}</span>${tag ? `<em>${tag}</em>` : ''}</div>`;
  let nums = '';
  if (res.mode === 'surv') nums = num(you.kills, 'Kills') + num(res.score, 'Score', newBest ? 'New best' : '');
  else if (res.mode === 'tdm') nums = num(`${res.teamScore.A} : ${res.teamScore.B}`, 'Red : Blue');
  else if (res.mode === 'ffa' && res.rows.length < 2) nums = num(you.kills, 'Kills') + num(you.deaths, 'Deaths');
  $('end-nums').innerHTML = nums;
  // a ranking only matters against other players
  const multi = (res.mode === 'ffa' || res.mode === 'tdm') && res.rows.length > 1;
  $('end-table-wrap').hidden = !multi;
  $('end-table').innerHTML = multi
    ? `<thead><tr><th>#</th><th>Player</th><th>Kills</th><th>Deaths</th></tr></thead><tbody>${res.rows.map((r, i) => `
    <tr class="${r.you ? 'you' : ''}"><td>${i + 1}</td><td><span class="sw" style="background:${safeColor(r.color)}"></span>${escapeHtml(r.name)}</td><td>${r.kills}</td><td>${r.deaths}</td></tr>`).join('')}</tbody>`
    : '';
  show('end', true);
};

$('resume').addEventListener('click', () => setPaused(false));
$('restart').addEventListener('click', () => { show('pause', false); play(G.mode === 'train' ? 'train' : undefined); });
$('quit').addEventListener('click', toMenu);

$('again').addEventListener('click', () => {
  show('end', false);
  if (online) { G.state = 'menu'; showOnlineScreen(); return; }
  play();
});
$('tomenu').addEventListener('click', toMenu);
$('mute').addEventListener('click', toggleMute);
syncMute();

document.addEventListener('visibilitychange', () => {
  if (document.hidden && G.state === 'play' && !G.paused && !G.net) setPaused(true);
  if (document.hidden) { touchProfile(); Theme.stop(); }
});

// Vanveer Cup: a Quick Play score that beats the player's best goes to the leaderboard.
// If sending fails (offline), it is retried when the game next starts.
function sendCup() {
  const P = profile();
  if (!P.cupBest || P.cupBest <= P.cupSent || !Cloud.cupOpen()) return Promise.resolve(false);
  return Cloud.submitCup({ name: settings.name || 'Player', batch: P.batch === '-' ? '' : P.batch, best: P.cupBest, kills: P.cupKills })
    .then((ok) => { if (ok) { P.cupSent = P.cupBest; saveLocal(); } return ok; });
}
// Cup Final on stage. The host opens it from the admin page; each of the 8 finalists then gets one
// Quick Play round on the chosen map, and that score goes to the Final board (live.html?final).
const final = { cfg: null, uid: null, toastShown: '' };
const amFinalist = () => !!(final.cfg && final.cfg.open && final.uid && (final.cfg.finalists || []).includes(final.uid)
  && profile().finalDone !== final.cfg.round);
Cloud.watchFinal(async (cfg) => {
  final.cfg = cfg;
  Cloud.setFinalOpen(!!cfg); // once the Final has been opened, qualifying stays closed
  if (!final.uid) final.uid = await Cloud.myUid();
  if (amFinalist() && final.toastShown !== cfg.round) {
    final.toastShown = cfg.round;
    settings.mode = 'surv';
    toast('You are in the Vanveer Cup Final. Tap Quick Play when the host says go. You get one round.');
  }
});
function finalAfterMatch(res, you) {
  if (online || res.mode !== 'surv' || !amFinalist()) return false;
  const P = profile();
  P.finalDone = final.cfg.round;
  saveLocal();
  Cloud.submitFinal({ name: settings.name || 'Player', batch: P.batch === '-' ? '' : P.batch, score: res.score, kills: you.kills })
    .then((ok) => toast(ok ? `Final round recorded: ${res.score}. Watch the big screen.` : 'Could not send your Final score. Tell the host.'));
  return true;
}
function cupAfterMatch(res, you) {
  if (finalAfterMatch(res, you)) return false;
  if (online || res.mode !== 'surv' || !Cloud.cupOpen()) return false;
  const P = profile();
  if (res.score <= P.cupBest) return false;
  P.cupBest = res.score;
  P.cupKills = you.kills;
  saveLocal();
  sendCup();
  return true;
}
setTimeout(sendCup, 8000);

// Visits and time played. A new visit starts after 30 minutes away. Time counts only while the
// game is on screen; it is kept on the device every 15 seconds and sent with the next cloud save.
(function trackVisit() {
  const P = profile();
  const now = Date.now();
  if (!P.firstSeen) P.firstSeen = now;
  if (now - (P.lastSeen || 0) > 30 * 60 * 1000) P.visits = (P.visits || 0) + 1;
  P.lastSeen = now;
  P.device = (matchMedia('(pointer: coarse)').matches ? 'phone' : 'desktop') + (isNative() ? ' app' : '');
  try {
    const src = new URLSearchParams(location.search).get('src');
    if (src && !P.src) P.src = src.replace(/[^\w-]/g, '').slice(0, 20);
  } catch (e) { /* no query string */ }
  saveLocal();
})();
let activeAt = performance.now();
setInterval(() => {
  const now = performance.now();
  if (!document.hidden) {
    const P = profile();
    P.playSec = (P.playSec || 0) + Math.min(30, Math.round((now - activeAt) / 1000));
    P.lastSeen = Date.now();
    saveLocal();
  }
  activeAt = now;
}, 15000);

// ---------- loop ----------
let last = performance.now();
const STEP = 1 / 120;

// Smooth beats sharp: if frames keep missing 60 fps, give up effects first, then resolution.
// Stage 1 thins particles and clouds, stage 2 renders at 1.5x, stage 3 (slowest phones) at 1.25x.
// A frame counts as slow above 20 ms, so a phone stuck at 45-55 fps (judder) is caught too.
let slowScore = 0;
let qualityStage = 0;
function frame(now) {
  const raw = (now - last) / 1000;
  const dt = Math.min(0.05, raw);
  if (G.state === 'play' && !G.paused && qualityStage < 3 && raw < 0.25) {
    // slowScore climbs about 1 per slow frame and drains on good ones: roughly a third of frames
    // slow for two seconds steps quality down
    slowScore = raw > 0.02 ? slowScore + 1 : Math.max(0, slowScore - 0.5);
    if (slowScore > 60) {
      slowScore = 0;
      qualityStage++;
      if (qualityStage === 1) G.lowFx = true;
      else {
        dprCap = qualityStage === 2 ? 1.5 : 1.25;
        resize();
      }
    }
  }
  last = now;
  if (CG) {
    const playingNow = G.state === 'play' && !G.paused;
    if (playingNow !== cgPlaying) { cgPlaying = playingNow; CG.gameplay(playingNow); }
  }
  G.sndBudget = 8;
  // heartbeat while badly hurt, faster the lower the health
  const me = G.player;
  if (G.state === 'play' && !G.paused && me && me.alive && me.hp < me.maxHp * 0.3) {
    G.heartT = (G.heartT ?? 0) - dt;
    if (G.heartT <= 0) { Snd.play('heart', 0.9); G.heartT = 0.55 + (me.hp / me.maxHp) * 1.4; }
  } else G.heartT = 0;
  // the last minute of a timed match switches to the faster dhol track
  if (G.state === 'play' && G.clock > 0 && G.clock <= 60 && (G.mode === 'ffa' || G.mode === 'tdm' || G.net) && Music.want === 'battle') Music.play('final');

  ctx.setTransform(view.DPR, 0, 0, view.DPR, 0, 0);
  // big 4x art is drawn small: high-quality scaling keeps it crisp instead of shimmering
  ctx.imageSmoothingQuality = 'high';

  if (G.state === 'play' || G.state === 'end') {
    let look = { x: 0, y: 0 };
    if (G.state === 'play' && G.net) {
      // online: the server simulates; we send input and draw its snapshots (no pausing)
      look = readPlayerInput();
      netFrame(dt);
      frameTimers(dt);
    } else if (G.state === 'play' && !G.paused) {
      look = readPlayerInput();
      if (G.hitStop > 0) {
        // brief freeze-frame on heavy melee impacts
        G.hitStop -= dt;
      } else {
        const steps = Math.max(1, Math.ceil(dt / STEP));
        for (let i = 0; i < steps && G.state === 'play'; i++) update(dt / steps);
      }
      frameTimers(dt);
    }
    updateCamera(G.paused && !G.net ? 0 : dt, look);
    renderWorld();
    renderHUD();
  } else {
    drawMenuBackdrop(now / 1000);
  }
  requestAnimationFrame(frame);
}

function drawMenuBackdrop(t) {
  if (spritesReady()) renderMenuScene(t, MAPS[+settings.map] || MAPS[0]);
  tickUI(t);
  if (currentScreen() === 'editor' && editorState().work) {
    ctx.setTransform(view.DPR, 0, 0, view.DPR, 0, 0);
    drawControlsEditor(editorState().work, editorState().sel);
  }
}

initNative();
onBackButton(() => {
  if (G.state === 'play') { setPaused(!G.paused); return true; }
  if (G.state === 'end') { toMenu(); return true; }
  return goBack();
});
settings.loadout = profile().loadout;
ensureControls(settings);
initUI({ settings, save: saveSettings, onPlay: play, onTrain: () => play('train'), onMute: syncMute, cloud: Cloud });

// ---------- online ----------
let online = false; // the last match was an online one
initOnlineUI({ settings, loadout: () => profile().loadout });
setNetHooks({
  onStart: () => {
    online = true;
    Music.play('battle');
    Snd.init();
    Snd.warcallDone = true;
    Snd.sample('start', 0.9); // dhol roll as the match begins
    tryFullscreen();
    clearInput();
    hideScreens();
    show('end', false);
    show('pause', false);
    G.touch = matchMedia('(pointer: coarse)').matches;
    matchStartedAt = performance.now();
    Cloud.track('match_start', {
      mode: G.mode || settings.mode,
      map: G.map ? G.map.name : ((MAPS[+settings.map] && MAPS[+settings.map].name) || 'unknown'),
      character: activeCharacter(),
    });
  },
  onEnd: (res) => {
    G.hooks.onEnd(res);
    $('again').textContent = 'Back to room';
    // a big screen keeps the final standings up until the host starts the next match
    $('end').classList.toggle('watching', !!G.spectate);
  },
});

// Cloud save: push after every progress or settings change; adopt a newer cloud copy.
setSaveHook(() => Cloud.push());
Cloud.initCloud({
  version: VERSION,
  get: () => ({ profile: profile(), name: settings.name, color: settings.color, savedAt: profile().savedAt }),
  apply: (d) => {
    loadProfile(d.profile);
    if (d.name) settings.name = d.name;
    if (d.color) settings.color = d.color;
    store.set('settings', settings);
  },
  resetLocalTime: () => { profile().savedAt = 0; },
});
// make sure the canvas has the game fonts before the HUD draws any text
if (document.fonts && document.fonts.load) {
  document.fonts.load('20px Lilita').catch(() => {});
  document.fonts.load('700 20px "Barlow C"').catch(() => {});
  document.fonts.load('800 20px "Barlow C"').catch(() => {});
}
bindInput(canvas);
requestAnimationFrame(frame);

// Crash reports: the first few distinct errors of a session, sent at most once a minute.
const crashSeen = new Set();
let crashQueue = [];
let crashSentAt = 0;
function noteCrash(msg, stack) {
  if (!msg || msg === 'Script error.' || crashSeen.size >= 5) return;
  const key = String(msg).slice(0, 160);
  if (crashSeen.has(key)) return;
  crashSeen.add(key);
  crashQueue.push(`${key}\n${String(stack || '').slice(0, 600)}\nstate=${G.state} mode=${G.mode} map=${G.map ? G.map.name : '-'}`);
  flushCrashes();
}
function flushCrashes() {
  if (!crashQueue.length) return;
  const wait = 61000 - (Date.now() - crashSentAt);
  if (wait > 0) { setTimeout(flushCrashes, wait); return; }
  const text = crashQueue.join('\n---\n');
  crashQueue = [];
  crashSentAt = Date.now();
  Cloud.report('crash', text, VERSION);
}
window.addEventListener('error', (e) => noteCrash(e.message, e.error && e.error.stack));
window.addEventListener('unhandledrejection', (e) => {
  const r = e.reason;
  // network hiccups from the cloud save are not crashes
  if (r && typeof r.code === 'string' && /unavailable|network|deadline/i.test(r.code)) return;
  noteCrash(r && r.message ? r.message : String(r), r && r.stack);
});

// Browsers only allow audio after a tap: unlock on the first one and start the music then.
// The first tap also plays the War Call; the music waits until it has rung out.
// Where the platform lets audio start on its own (the Android app), the Vanveer theme plays from
// the loading screen instead: it stands in for the War Call and the lobby music follows it.
Snd.preloadBrand();
Theme.onEnd = () => { if (Snd.ac) Music.resume(); };
Theme.start();
const firstTap = () => {
  Snd.init(); Snd.preloadSfx(); Music.preload();
  if (Theme.active || Theme.played) { Snd.warcallDone = true; if (!Theme.active) Music.resume(); return; }
  if (Snd.warcall()) setTimeout(() => Music.resume(), 2800); else Music.resume();
};
document.addEventListener('pointerdown', firstTap, { passive: true });
document.addEventListener('keydown', firstTap);
const musicSeg = $('music-seg');
const syncMusicSeg = () => musicSeg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.v === Music.vol));
musicSeg.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  Snd.init();
  Music.setVolume(+b.dataset.v);
  Music.resume();
  syncMusicSeg();
});
syncMusicSeg();

// Warm up generated art (textures, backdrop, sprites) behind the loading screen.
runLoading([
  () => loadSprites(),
  () => metalPattern(ctx),
  () => cratePattern(ctx),
  () => sandbagPattern(ctx),
  () => trussPattern(ctx),
  () => hazardPattern(ctx),
  () => loadMapArt(MAPS[+settings.map] || MAPS[0]),
  () => backdrop(MAPS[+settings.map] || MAPS[0]),
  () => { ['255,190,110', '255,150,60', '255,230,190', '120,240,255', '255,200,140'].forEach(glowSprite); },
  () => scorchSprite(),
], () => (cgReady ? cgReady.then(afterLoading, afterLoading) : afterLoading()));

function afterLoading() {
  cgLoading = false;
  if (CG) CG.loadingStop();
  // vanveer.in/?watch=ABCD opens straight into a room as a big-screen viewer
  let watch = '';
  try { watch = (new URLSearchParams(location.search).get('watch') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); } catch (e) { /* no query */ }
  if (SPECTATE_ENABLED && watch.length === 4) { startWatching(watch); return; }
  showScreen('menu');
  Music.play('lobby');
  initWebPromo();
  // On game portals a new player lands straight in the training match (skippable), not on a form
  if (CG) {
    // a friend's invite or the CrazyGames Multiplayer page goes straight into a room, no training
    const launch = CG.launch();
    if (launch && netAvailable()) { autoGuest(); quickRoom(launch.code); return; }
  }
  if (portal() && !profile().trained && !profile().matches) { autoGuest(); play('train'); return; }
  promptNewPlayer();
}

// Show the Google Play download button + Official Trailer popup on the web (vanveer.in) only.
// Never shown inside the Android/iOS app or on web game portals (itch.io / CrazyGames).
let webPromoInit = false;
function initWebPromo() {
  if (webPromoInit || isNative() || portal()) return;
  webPromoInit = true;
  const bar = $('web-play-bar');
  if (!bar) return;
  bar.classList.remove('hidden');
  const closeBar = $('web-play-close');
  if (closeBar) closeBar.addEventListener('click', () => bar.classList.add('hidden'));
  const openTrailer = $('web-trailer-btn');
  const pop = $('trailer-pop');
  const frame = $('trailer-frame');
  const closeTrailer = () => {
    if (pop) pop.classList.add('hidden');
    if (frame) frame.src = '';
  };
  if (openTrailer && pop && frame) {
    openTrailer.addEventListener('click', () => {
      Theme.stop();
      frame.src = 'https://www.youtube.com/embed/jSczL9y2-cI?autoplay=1&rel=0';
      pop.classList.remove('hidden');
    });
  }
  if ($('trailer-close')) $('trailer-close').addEventListener('click', closeTrailer);
  if (pop) pop.addEventListener('click', (e) => { if (e.target === pop) closeTrailer(); });
}

// ---------- PWA ----------
if (!isNative() && !portal() && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
