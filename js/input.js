import { G, cam, view } from './state.js';
import { WEAPONS, NADE_TYPES } from './config.js';
import { clamp } from './util.js';
import { curW, shoulder, nearWeapon } from './combat.js';

const keys = new Set();
const mouse = { x: 0, y: 0, down: false, inside: false };
export const sticks = { L: null, R: null };
const btnDown = new Map(); // button id -> pointerId
export const STICK_R = 62;
let buttons = [];
let hudButtons = [];
let lastAimMag = 0;

export function setHudButtons(list) { hudButtons = list; }

function playing() { return G.state === 'play' && !G.paused && G.player; }

// ----- Touch layout (CSS pixels) -----
export function layoutButtons() {
  const { W, H, safe } = view;
  const rx = W - safe.r - 150;
  const ry = H - safe.b - 130;
  const R = 122;
  const at = (deg, r = R) => [rx + Math.cos((deg * Math.PI) / 180) * r, ry + Math.sin((deg * Math.PI) / 180) * r];
  const p = G.player;
  const w = p && curW(p);
  const hasZoom = !!(w && WEAPONS[w.key].zoom);
  const [jx, jy] = at(195);
  const [nx, ny] = at(228);
  const [mx, my] = at(258);
  const [rlx, rly] = at(288);
  const [sx, sy] = at(318, R + 4);
  const [zx, zy] = at(232, R + 78);
  buttons = [
    { id: 'jump', x: jx, y: jy, r: 40, label: 'JUMP', hold: true },
    { id: 'nade', x: nx, y: ny, r: 27, label: 'NADE' },
    { id: 'melee', x: mx, y: my, r: 27, label: 'MELEE' },
    { id: 'reload', x: rlx, y: rly, r: 27, label: 'RELOAD' },
    { id: 'swap', x: sx, y: sy, r: 27, label: 'SWAP' },
    { id: 'zoom', x: zx, y: zy, r: 26, label: 'ZOOM', show: hasZoom },
    { id: 'pick', x: W / 2, y: H - safe.b - 112, r: 30, label: 'PICK UP', show: !!G.pickPrompt, wide: true },
  ];
  return buttons;
}

export function touchButtons() { return buttons; }
export const isBtnDown = (id) => btnDown.has(id);

function hitButton(x, y) {
  for (const b of hudButtons) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  for (const b of buttons) {
    if (b.show === false) continue;
    const rr = b.wide ? b.r * 2.4 : b.r + 8;
    if (b.wide ? Math.abs(x - b.x) < rr && Math.abs(y - b.y) < b.r + 6 : Math.hypot(x - b.x, y - b.y) < rr) return b;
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
    case 'nade': I.nade = true; break;
    case 'melee': I.melee = true; break;
    case 'reload': I.reload = true; break;
    case 'swap': I.swap = true; break;
    case 'pick': I.pick = true; break;
    case 'zoom': cam.zoom = !cam.zoom; break;
    default: break;
  }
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
    const st = { id: e.pointerId, ox: x, oy: y, x, y };
    if (x < view.W * 0.45 && !sticks.L) sticks.L = st;
    else if (x >= view.W * 0.45 && !sticks.R) sticks.R = st;
  }, { passive: false });

  canvas.addEventListener('pointermove', (e) => {
    const { x, y } = toLocal(e);
    if (e.pointerType === 'mouse') { mouse.x = x; mouse.y = y; mouse.inside = true; return; }
    for (const k of ['L', 'R']) {
      const st = sticks[k];
      if (st && st.id === e.pointerId) {
        st.x = x; st.y = y;
        // Floating stick: drag the origin along if the thumb travels past the rim.
        const dx = x - st.ox, dy = y - st.oy, d = Math.hypot(dx, dy);
        if (d > STICK_R * 1.6) { st.ox = x - (dx / d) * STICK_R * 1.6; st.oy = y - (dy / d) * STICK_R * 1.6; }
      }
    }
  }, { passive: true });

  const release = (e) => {
    if (e.pointerType === 'mouse') { if (e.button === 0) mouse.down = false; return; }
    for (const k of ['L', 'R']) if (sticks[k] && sticks[k].id === e.pointerId) sticks[k] = null;
    for (const [id, pid] of btnDown) if (pid === e.pointerId) btnDown.delete(id);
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
      case 'KeyG': I.nade = true; break;
      case 'KeyV': I.melee = true; break;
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
  });
  window.addEventListener('blur', () => { keys.clear(); mouse.down = false; sticks.L = sticks.R = null; btnDown.clear(); });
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
  let jet = k('Space') || k('KeyW') || k('ArrowUp') || btnDown.has('jump');
  let crouch = k('KeyS') || k('ArrowDown') || k('ControlLeft') || k('KeyC');
  let fireOn = mouse.down || k('KeyF');

  const L = sticks.L;
  if (L) {
    const dx = clamp((L.x - L.ox) / STICK_R, -1, 1);
    const dy = clamp((L.y - L.oy) / STICK_R, -1, 1);
    mx = Math.abs(dx) < 0.2 ? 0 : dx;
    if (dy < -0.45) jet = true;
    if (dy > 0.6 && Math.abs(dx) < 0.5) crouch = true;
  }
  const R = sticks.R;
  if (R) {
    const dx = R.x - R.ox;
    const dy = R.y - R.oy;
    const mag = Math.hypot(dx, dy);
    if (mag > 8) p.aim = Math.atan2(dy, dx);
    lastAimMag = Math.min(1, mag / STICK_R);
    if (mag > STICK_R * 0.55) fireOn = true;
  } else lastAimMag *= 0.95;

  if (!G.touch && mouse.inside) {
    const sh = shoulder(p);
    const wx = cam.x + (mouse.x - view.W / 2) / cam.scale;
    const wy = cam.y + (mouse.y - view.H / 2) / cam.scale;
    p.aim = Math.atan2(wy - sh.y, wx - sh.x);
    look.x = clamp((mouse.x - view.W / 2) / cam.scale * 0.3, -260, 260);
    look.y = clamp((mouse.y - view.H / 2) / cam.scale * 0.3, -160, 160);
  } else if (G.touch) {
    const w = curW(p);
    const far = w && WEAPONS[w.key].zoom && cam.zoom ? 420 : 170;
    look.x = Math.cos(p.aim) * far * Math.max(0.35, lastAimMag);
    look.y = Math.sin(p.aim) * far * 0.6 * Math.max(0.35, lastAimMag);
  }

  I.mx = mx;
  I.jet = jet;
  I.crouch = crouch;
  I.fire = fireOn && p.alive;
  G.pickPrompt = p.alive ? nearWeapon(p) : null;
  return look;
}

export const mouseState = mouse;
