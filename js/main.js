import { G, view, cam } from './state.js';
import { PLAYER_COLORS, VERSION } from './config.js';
import { store, escapeHtml } from './util.js';
import { Snd } from './audio.js';
import { startMatch, update, frameTimers, updateCamera } from './game.js';
import { bindInput, readPlayerInput, clearInput } from './input.js';
import { setContext, renderWorld, renderHUD, renderMenuScene, drawHero } from './render.js';
import { MAPS } from './maps.js';
import { initNative, isNative, buzz } from './native.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');
setContext(ctx);

const DEFAULTS = { name: 'Player', mode: 'ffa', map: '0', speed: 'normal', bots: '3', skill: '1', color: PLAYER_COLORS[0] };
const settings = Object.assign({}, DEFAULTS, store.get('settings', {}));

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

function resize() {
  view.W = window.innerWidth;
  view.H = window.innerHeight;
  // Phones render at up to 1.5x for smoother frame rates; desktops up to 2x.
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  view.DPR = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2);
  canvas.width = Math.round(view.W * view.DPR);
  canvas.height = Math.round(view.H * view.DPR);
  canvas.style.width = view.W + 'px';
  canvas.style.height = view.H + 'px';
  measureSafe();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
resize();

// ---------- menu ----------
function show(id, on) { $(id).classList.toggle('hidden', !on); }

function initMenu() {
  const nameInput = $('pname');
  nameInput.value = settings.name;
  nameInput.addEventListener('input', () => {
    settings.name = nameInput.value.replace(/[^\w .-]/g, '').slice(0, 12);
    store.set('settings', settings);
  });

  const colorSeg = $('colors');
  colorSeg.innerHTML = PLAYER_COLORS.map((c) => `<button type="button" data-v="${c}" style="background:${c}" aria-label="Color ${c}"></button>`).join('');

  document.querySelectorAll('.seg').forEach((seg) => {
    const key = seg.dataset.key;
    seg.querySelectorAll('button').forEach((btn) => {
      if (btn.dataset.v === String(settings[key])) btn.classList.add('on');
      btn.addEventListener('click', () => {
        seg.querySelectorAll('button').forEach((x) => x.classList.remove('on'));
        btn.classList.add('on');
        settings[key] = btn.dataset.v;
        store.set('settings', settings);
        syncMenu();
      });
    });
  });
  document.querySelectorAll('.mode-btn').forEach((btn) => btn.addEventListener('click', () => {
    settings.mode = btn.dataset.mode;
    store.set('settings', settings);
    play();
  }));
  $('menu-mute').addEventListener('click', toggleMute);
  $('help-btn').addEventListener('click', () => show('help', true));
  $('help-close').addEventListener('click', () => show('help', false));
  $('resume').addEventListener('click', () => setPaused(false));
  $('restart').addEventListener('click', () => { show('pause', false); play(); });
  $('quit').addEventListener('click', toMenu);
  $('again').addEventListener('click', () => { show('end', false); play(); });
  $('tomenu').addEventListener('click', toMenu);
  $('mute').addEventListener('click', toggleMute);
  $('version').textContent = 'v' + VERSION;
  syncMenu();
  syncMute();
}

function syncMenu() {
  const best = store.get('survBest', 0);
  $('best').textContent = best ? `Best score ${best}` : 'Endless waves';
}

// Lobby hero preview canvas
const heroCanvas = $('hero');
const heroCtx = heroCanvas.getContext('2d');
function drawHeroFrame(t) {
  const r = heroCanvas.getBoundingClientRect();
  if (!r.width) return;
  const w = Math.round(r.width * view.DPR);
  const h = Math.round(r.height * view.DPR);
  if (heroCanvas.width !== w || heroCanvas.height !== h) { heroCanvas.width = w; heroCanvas.height = h; }
  heroCtx.setTransform(1, 0, 0, 1, 0, 0);
  drawHero(heroCtx, w, h, settings.color, t);
}

function syncMute() {
  const label = Snd.muted ? 'Sound: Off' : 'Sound: On';
  $('mute').textContent = label;
  $('menu-mute').textContent = label;
}

function toggleMute() {
  Snd.setMuted(!Snd.muted);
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

function play() {
  Snd.init();
  Snd.play('ui', 1);
  tryFullscreen();
  clearInput();
  show('menu', false);
  show('help', false);
  show('end', false);
  show('pause', false);
  G.touch = matchMedia('(pointer: coarse)').matches;
  startMatch({ ...settings });
}

function toMenu() {
  G.state = 'menu';
  G.paused = false;
  Snd.silence();
  show('pause', false);
  show('end', false);
  show('menu', true);
  syncMenu();
}

function setPaused(p) {
  if (G.state !== 'play') return;
  G.paused = p;
  clearInput();
  show('pause', p);
  if (p) Snd.silence();
}

G.hooks.togglePause = () => setPaused(!G.paused);
G.hooks.buzz = buzz;
G.hooks.toggleMute = () => { toggleMute(); };
G.hooks.onEnd = (res) => {
  const title = $('end-title');
  title.textContent = res.winner;
  let sub = `${res.map}`;
  if (res.mode === 'tdm') sub += `  -  Red ${res.teamScore.A} : ${res.teamScore.B} Blue`;
  if (res.mode === 'surv') sub += `  -  Score ${res.score}  -  Best ${res.best}`;
  $('end-sub').textContent = sub;
  const rows = res.rows.map((r, i) => `
    <tr class="${r.you ? 'you' : ''}">
      <td>${i + 1}</td>
      <td><span class="sw" style="background:${r.color}"></span>${escapeHtml(r.name)}</td>
      <td>${r.kills}</td><td>${r.deaths}</td><td>${r.acc}%</td><td>${r.streak}</td>
    </tr>`).join('');
  $('end-table').innerHTML = `<thead><tr><th>#</th><th>Player</th><th>K</th><th>D</th><th>Acc</th><th>Best streak</th></tr></thead><tbody>${rows}</tbody>`;
  show('end', true);
};

document.addEventListener('visibilitychange', () => {
  if (document.hidden && G.state === 'play' && !G.paused) setPaused(true);
});

// ---------- loop ----------
let last = performance.now();
const STEP = 1 / 120;

let slowFrames = 0;
function frame(now) {
  const raw = (now - last) / 1000;
  const dt = Math.min(0.05, raw);
  if (G.state === 'play' && !G.paused) {
    slowFrames = raw > 1 / 40 ? slowFrames + 1 : Math.max(0, slowFrames - 2);
    if (slowFrames > 90) G.lowFx = true;
  }
  last = now;
  G.sndBudget = 8;
  ctx.setTransform(view.DPR, 0, 0, view.DPR, 0, 0);

  if (G.state === 'play' || G.state === 'end') {
    let look = { x: 0, y: 0 };
    if (G.state === 'play' && !G.paused) {
      look = readPlayerInput();
      const steps = Math.max(1, Math.ceil(dt / STEP));
      for (let i = 0; i < steps && G.state === 'play'; i++) update(dt / steps);
      frameTimers(dt);
    }
    updateCamera(G.paused ? 0 : dt, look);
    renderWorld();
    renderHUD();
  } else {
    drawMenuBackdrop(now / 1000);
  }
  requestAnimationFrame(frame);
}

function drawMenuBackdrop(t) {
  renderMenuScene(t, MAPS[0]);
  drawHeroFrame(t);
}

initNative();
initMenu();
bindInput(canvas);
requestAnimationFrame(frame);

// ---------- PWA ----------
if (!isNative() && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
