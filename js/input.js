import { G, cam, view } from './state.js';
import { WEAPONS, NADE_TYPES, GUN_VIEW, zoomOf, zoomView } from './config.js';
import { clamp } from './util.js';
import { curW, shoulder, nearWeapon, aimAssist } from './combat.js';

const keys = new Set();
const mouse = { x: 0, y: 0, down: false, inside: false };
export const sticks = { L: null, R: null };
const btnDown = new Map(); // button id -> pointerId
export const STICK_R = 43; // 30% smaller than the original 62
let buttons = [];
let hudButtons = [];
let lastAimMag = 0;
// Single-shot guns on touch wait until the thumb settles, so the shot goes where the
// stick ends up rather than where it was passing through when it crossed the fire ring.
const SETTLE = 0.09; // seconds the aim must hold still
const STILL = 0.9; // radians per second that still counts as holding still
const SETTLE_MAX = 0.2; // ...but never wait longer than this before the first shot
// The trigger opens when the thumb passes 55% of the stick and stays open until it comes back
// inside 40%, so a thumb resting near the ring does not flicker the trigger on and off.
const FIRE_ON = 0.55;
const FIRE_OFF = 0.4;
let aimPrev = null;
let thumbAim = NaN; // the aim stick's own angle, before any aim help
let aimSteady = 0;
let aimT = 0;
let aimOut = 0; // seconds the thumb has been past the fire ring
let aimFiring = false;
export const aimIsFiring = () => aimFiring;

export function setHudButtons(list) { hudButtons = list; }

function playing() { return G.state === 'play' && !G.paused && G.player; }

// ----- Touch layout (CSS pixels) -----
export const DEFAULT_CONTROLS = { swap: false, invL: 'none', invR: 'none', opacity: 0.85, layout: {} };
export const controls = () => G.controls || DEFAULT_CONTROLS;

// Default positions; the player's saved layout overrides them as screen fractions plus a size scale.
// Default arrangement: movement and aim sticks low on each side, action buttons
// along the top edge around the status and weapon panels.
// Top HUD boxes: health in the top-left corner, the gun box in the top-right corner.
export function hudBoxes() {
  const { W, safe } = view;
  const T = safe.t + 8;
  const h = 48;
  const healthW = Math.max(160, Math.min(230, W * 0.21));
  const gunW = Math.max(190, Math.min(270, W * 0.25));
  if (G.touch) {
    const gap = 12;
    const x0 = W / 2 - (healthW + gap + gunW) / 2;
    return { T, h, healthX: x0, healthW, gunX: x0 + healthW + gap, gunW };
  }
  return { T, h, healthX: safe.l + 8, healthW, gunX: W - safe.r - 8 - gunW, gunW };
}

function baseLayout() {
  const { W, H, safe } = view;
  const u = Math.min(H, W * 0.5);
  const top = safe.t;
  const big = Math.max(34, u * 0.11);
  const small = Math.max(24, u * 0.075);
  const B = hudBoxes();
  return {
    stickL: { x: Math.max(safe.l + STICK_R + 18, W * 0.165), y: H * 0.75, r: STICK_R, stick: true },
    stickR: { x: Math.min(W - safe.r - STICK_R - 18, W * 0.83), y: H * 0.75, r: STICK_R, stick: true },
    nade: { x: W * 0.285, y: H * 0.86, r: small },
    melee: { x: W * 0.69, y: H * 0.86, r: small },
    ability: { x: W * 0.69, y: H * 0.68, r: Math.max(26, u * 0.082) },
    zoom: { x: Math.max(safe.l + 34, W * 0.14), y: top + Math.max(34, H * 0.12), r: Math.max(24, u * 0.07) },
    pick: { x: W / 2, y: H - safe.b - Math.max(48, H * 0.17), r: Math.max(30, u * 0.085) },
  };
}

export function controlLayout(override) {
  const base = baseLayout();
  const o = (override || controls()).layout || {};
  for (const id of Object.keys(base)) {
    const v = o[id];
    if (!v) continue;
    base[id].x = v.fx * view.W;
    base[id].y = v.fy * view.H;
    base[id].r *= v.s || 1;
  }
  return base;
}

export function layoutButtons() {
  const L = controlLayout();
  const p = G.player;
  const w = p && curW(p);
  const hasZoom = !!(w && zoomOf(w.key) > 1);
  buttons = [
    { id: 'nade', ...L.nade, label: 'NADE' },
    { id: 'melee', ...L.melee, label: 'MELEE' },
    { id: 'ability', ...L.ability, label: 'SKILL', show: !!(p && p.hero) },
    { id: 'zoom', ...L.zoom, label: 'ZOOM', show: hasZoom },
    { id: 'pick', ...L.pick, label: 'PICK UP', show: !!G.pickPrompt },
  ];
  return buttons;
}

export function touchButtons() { return buttons; }
export const isBtnDown = (id) => btnDown.has(id);

function hitButton(x, y) {
  for (const b of hudButtons) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  for (const b of buttons) {
    if (b.show === false) continue;
    if (Math.hypot(x - b.x, y - b.y) < b.r + 8) return b;
  }
  return null;
}

function pressAction(id) {
  if (id === 'pause') { G.hooks.togglePause && G.hooks.togglePause(); return; }
  if (id === 'board') { G.showBoard = !G.showBoard; return; }
  if (id === 'ntype') { cycleNade(); return; }
  if (!playing()) return;
  const I = G.player.in;
  switch (id) {
    case 'nade': G.nadeHold = true; break;
    case 'melee': I.melee = true; break;
    case 'ability': I.ability = true; break;
    case 'reload': I.reload = true; break;
    case 'swap': I.swap = true; break;
    case 'pick': I.pick = true; break;
    case 'zoom': cam.zoom = !cam.zoom; break;
    default: break;
  }
}

// Letting go of the grenade control throws along the previewed arc.
function releaseNade() {
  if (!G.nadeHold) return;
  G.nadeHold = false;
  if (playing() && G.player.alive) G.player.in.nade = true;
}

function cycleNade() {
  const p = G.player;
  if (!p) return;
  const i = NADE_TYPES.indexOf(p.nadeType);
  p.nadeType = NADE_TYPES[(i + 1) % NADE_TYPES.length];
}

// ----- Event binding -----
export function bindInput(canvas) {
  const toLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  canvas.addEventListener('pointerdown', (e) => {
    const { x, y } = toLocal(e);
    if (e.pointerType === 'mouse') {
      G.touch = false;
      mouse.x = x; mouse.y = y; mouse.inside = true;
      const hb = hitButtonHud(x, y);
      if (hb) { pressAction(hb.id); return; }
      if (e.button === 0) mouse.down = true;
      if (e.button === 2 && playing()) cam.zoom = !cam.zoom;
      return;
    }
    e.preventDefault();
    G.touch = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    const b = hitButton(x, y);
    if (b) {
      btnDown.set(b.id, e.pointerId);
      pressAction(b.id);
      return;
    }
    const Lh = controlLayout();
    const split = (Lh.stickL.x + Lh.stickR.x) / 2;
    // fixed sticks: the base never moves; the knob follows the thumb from the base centre
    // a touch only grabs a stick if it lands on or near it
    // the grab area stays as large as it was before the sticks were made smaller
    const near = (h) => Math.hypot(x - h.x, y - h.y) < Math.max(h.r * 2.4, 150);
    if (x < split && !sticks.L && near(Lh.stickL)) sticks.L = { id: e.pointerId, ox: Lh.stickL.x, oy: Lh.stickL.y, x, y, r: Lh.stickL.r };
    else if (x >= split && !sticks.R && near(Lh.stickR)) sticks.R = { id: e.pointerId, ox: Lh.stickR.x, oy: Lh.stickR.y, x, y, r: Lh.stickR.r };
  }, { passive: false });

  canvas.addEventListener('pointermove', (e) => {
    const { x, y } = toLocal(e);
    if (e.pointerType === 'mouse') { mouse.x = x; mouse.y = y; mouse.inside = true; return; }
    for (const k of ['L', 'R']) {
      const st = sticks[k];
      if (st && st.id === e.pointerId) {
        st.x = x; st.y = y;
      }
    }
  }, { passive: true });

  const release = (e) => {
    if (e.pointerType === 'mouse') { if (e.button === 0) mouse.down = false; return; }
    for (const k of ['L', 'R']) if (sticks[k] && sticks[k].id === e.pointerId) sticks[k] = null;
    for (const [id, pid] of btnDown) {
      if (pid !== e.pointerId) continue;
      btnDown.delete(id);
      if (id === 'nade') releaseNade();
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') mouse.inside = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { if (playing()) { G.player.in.swap = true; e.preventDefault(); } }, { passive: false });

  window.addEventListener('keydown', (e) => {
    const c = e.code;
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c) && G.state === 'play') e.preventDefault();
    if (e.repeat) return;
    keys.add(c);
    if (c === 'Escape' || c === 'KeyP') { if (G.state === 'play') G.hooks.togglePause && G.hooks.togglePause(); return; }
    if (c === 'KeyM') { G.hooks.toggleMute && G.hooks.toggleMute(); return; }
    if (c === 'Tab') { G.showBoard = true; return; }
    if (!playing()) return;
    G.touch = false;
    const I = G.player.in;
    switch (c) {
      case 'KeyQ': I.swap = true; break;
      case 'KeyR': I.reload = true; break;
      case 'KeyG': G.nadeHold = true; break;
      case 'KeyV': I.melee = true; break;
      case 'ShiftLeft':
      case 'ShiftRight': I.ability = true; break;
      case 'KeyE': I.pick = true; break;
      case 'KeyX': cycleNade(); break;
      case 'KeyZ': cam.zoom = !cam.zoom; break;
      case 'Digit1': if (G.player.cur !== 0) I.swap = true; break;
      case 'Digit2': if (G.player.cur !== 1) I.swap = true; break;
      default: break;
    }
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (e.code === 'Tab') G.showBoard = false;
    if (e.code === 'KeyG') releaseNade();
  });
  window.addEventListener('blur', () => { keys.clear(); mouse.down = false; sticks.L = sticks.R = null; btnDown.clear(); G.nadeHold = false; });
}

function hitButtonHud(x, y) {
  for (const b of hudButtons) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  return null;
}

export function clearInput() {
  keys.clear();
  mouse.down = false;
  sticks.L = sticks.R = null;
  btnDown.clear();
}

// Translate device state into the player's input + aim. Returns camera look-ahead.
export function readPlayerInput() {
  const p = G.player;
  const look = { x: 0, y: 0 };
  if (!p) return look;
  const I = p.in;
  const k = (c) => keys.has(c);
  let mx = 0;
  if (k('KeyA') || k('ArrowLeft')) mx -= 1;
  if (k('KeyD') || k('ArrowRight')) mx += 1;
  let jet = k('Space') || k('KeyW') || k('ArrowUp') ;
  let crouch = k('KeyS') || k('ArrowDown') || k('ControlLeft') || k('KeyC');
  let fireOn = mouse.down || k('KeyF');

  const C = controls();
  // read a physical stick with its invert setting applied
  const readStick = (st, mode) => {
    if (!st) return null;
    const SR = st.r || STICK_R;
    let dx = st.x - st.ox;
    let dy = st.y - st.oy;
    if (mode === 'horizontal' || mode === 'both') dx = -dx;
    if (mode === 'vertical' || mode === 'both') dy = -dy;
    return { dx, dy, SR };
  };
  const left = readStick(sticks.L, C.invL);
  const right = readStick(sticks.R, C.invR);
  const move = C.swap ? right : left;
  const aim = C.swap ? left : right;
  if (move) {
    const dx = clamp(move.dx / move.SR, -1, 1);
    const dy = clamp(move.dy / move.SR, -1, 1);
    mx = Math.abs(dx) < 0.2 ? 0 : dx;
    // half way up, anywhere within about 60 degrees of straight up, fires the boots;
    // a flat sideways push still only runs
    if (dy < -0.5 && -dy > Math.abs(dx) * 0.58) jet = true;
    if (dy > 0.6 && Math.abs(dx) < 0.5) crouch = true;
  }
  if (aim) {
    const mag = Math.hypot(aim.dx, aim.dy);
    const now = performance.now() / 1000;
    const dtA = Math.min(0.1, Math.max(0.001, now - aimT));
    aimT = now;
    if (mag > 6) {
      const a = Math.atan2(aim.dy, aim.dx);
      const diff = aimPrev == null ? Infinity : Math.atan2(Math.sin(a - aimPrev), Math.cos(a - aimPrev));
      const turn = Math.abs(diff) / dtA;
      aimSteady = turn < STILL ? aimSteady + dtA : 0;
      aimPrev = a;
      // steady the aim against thumb tremble: tiny wobbles are eased in, real turns go straight through
      if (Math.abs(diff) < 0.05 && Number.isFinite(thumbAim)) {
        const cur = Math.atan2(Math.sin(a - thumbAim), Math.cos(a - thumbAim));
        thumbAim = Math.abs(cur) < 0.025 ? a : thumbAim + cur * 0.68;
      } else thumbAim = a;
      // the thumb's own angle is kept apart, so the aim help never feeds back into the smoothing
      p.aim = aimAssist(p, thumbAim);
    }
    const r = mag / aim.SR;
    lastAimMag = Math.min(1, r);
    if (r > (aimFiring ? FIRE_OFF : FIRE_ON)) {
      aimOut += dtA;
      if (!aimFiring) {
        // single-shot guns wait for the thumb to settle (or a short moment) for the first shot only;
        // after that the gun keeps firing at its own rate for as long as the stick is held out
        const w = curW(p);
        const d = w && WEAPONS[w.key];
        aimFiring = !d || d.auto || aimSteady >= SETTLE || aimOut >= SETTLE_MAX;
      }
      fireOn = aimFiring;
    } else {
      aimOut = 0;
      aimFiring = false;
    }
  } else {
    const nowA = performance.now() / 1000;
    lastAimMag *= Math.exp(-3 * Math.min(0.1, Math.max(0, nowA - aimT))); // same fade at 60 and 120 Hz
    aimT = nowA;
    aimPrev = null;
    aimSteady = 0;
    aimOut = 0;
    aimFiring = false;
  }

  if (!G.touch && mouse.inside) {
    const sh = shoulder(p);
    const pivotY = sh.y + GUN_VIEW.drop + 2;
    const wx = cam.x + (mouse.x - view.W / 2) / cam.scale;
    const wy = cam.y + (mouse.y - view.H / 2) / cam.scale;
    p.aim = Math.atan2(wy - pivotY, wx - sh.x);
    const w = curW(p);
    const far = w && cam.zoom ? zoomView(zoomOf(w.key)).far : 0;
    const baseLookX = clamp((mouse.x - view.W / 2) / cam.scale * 0.25, -220, 220);
    const baseLookY = clamp((mouse.y - view.H / 2) / cam.scale * 0.25, -140, 140);
    look.x = far ? clamp(baseLookX + Math.cos(p.aim) * far * 0.5, -cam.vw * 0.24, cam.vw * 0.24) : baseLookX;
    look.y = far ? clamp(baseLookY + Math.sin(p.aim) * far * 0.35, -cam.vh * 0.20, cam.vh * 0.20) : baseLookY;
  } else if (G.touch) {
    // The camera stays on the hero, like Mini Militia: turning the aim stick must not slide the
    // world. Only a zoomed (scoped) gun looks ahead, along the aim, while the stick is held out.
    const w = curW(p);
    const far = w && cam.zoom ? zoomView(zoomOf(w.key)).far : 0;
    look.x = Math.cos(p.aim) * far * lastAimMag;
    look.y = Math.sin(p.aim) * far * 0.6 * lastAimMag;
  }
  if (Number.isFinite(p.aim)) p.facing = Math.cos(p.aim) >= 0 ? 1 : -1;

  I.mx = mx;
  I.jet = jet;
  I.crouch = crouch;
  I.fire = fireOn && p.alive;
  // holding the aim stick out repeats single-shot guns at their own fire rate
  I.rep = !!(G.touch && aimFiring && I.fire);
  G.pickPrompt = p.alive ? nearWeapon(p) : null;
  return look;
}

export const mouseState = mouse;
