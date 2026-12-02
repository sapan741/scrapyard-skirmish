// Training: a guided first match on the training ground. One lesson at a time, each
// with a short instruction, a marker in the world and the control to use highlighted.
import { G, cam, message } from './state.js';
import { WEAPONS } from './config.js';
import { makeSoldier, spawnSoldier, curW } from './combat.js';
import { solidAt } from './terrain.js';
import { TRAIN } from './maps.js';
import { Snd } from './audio.js';

const S = { i: 0, wait: 0, held: 0, targets: [], from: null, punched: false, bot: null, done: false };

// Top of the ground (or a block) under x.
function groundAt(x) {
  const T = G.map.terrain;
  for (let y = 300; y < G.map.h; y += 2) if (solidAt(T, x, y)) return y;
  return TRAIN.ground;
}

// A target: a soldier that stands still, never shoots and never comes back.
function dummy(x) {
  const d = makeSoldier({ name: 'Target', color: '#e8564a', team: 'T', bot: true, skill: 0, maxHp: 45, primary: 'pistol' });
  d.dummy = true;
  G.soldiers.push(d);
  spawnSoldier(d);
  d.x = x - d.w / 2;
  d.y = groundAt(x) - d.h - 0.5;
  d.aim = Math.PI;
  d.facing = -1;
  d.spawnProt = 0;
  return d;
}

const alive = (list) => list.filter((d) => d.alive);
const markOf = (list) => {
  const d = alive(list)[0];
  return d ? { x: d.x + d.w / 2, y: d.y } : null;
};
const midX = (p) => p.x + p.w / 2;

// title, touch hint, keyboard hint, control to highlight, world marker, and the test for done
export const STEPS = [
  {
    title: 'Move',
    touch: 'Use the left stick to walk to the marker.',
    keys: 'Walk to the marker with A and D.',
    ctrl: 'stickL',
    mark: () => ({ x: 560, y: groundAt(560) }),
    done: (p) => midX(p) > 540,
  },
  {
    title: 'Vanara Leap',
    touch: 'Push the left stick up for the vanara leap. Land on the pillar.',
    keys: 'Hold W or Space for the vanara leap. Land on the pillar.',
    ctrl: 'stickL',
    mark: () => ({ x: (TRAIN.tower[0] + TRAIN.tower[1]) / 2, y: TRAIN.tower[2] }),
    done: (p) => p.onGround && p.y + p.h < TRAIN.tower[2] + 8 && midX(p) > TRAIN.tower[0] && midX(p) < TRAIN.tower[1],
  },
  {
    title: 'Aim and loose',
    touch: 'Drag the right stick toward a target. Push it to the edge to fire.',
    keys: 'Aim with the mouse and hold the left button to loose arrows.',
    ctrl: 'stickR',
    enter: () => { S.targets = [dummy(970), dummy(1080), dummy(1190)]; },
    mark: () => markOf(S.targets),
    done: () => !alive(S.targets).length,
  },
  {
    title: 'Refill quiver',
    touch: 'Tap the round arrows next to your quiver to refill.',
    keys: 'Press R to refill.',
    ctrl: 'reload',
    enter: (p) => {
      const w = curW(p);
      if (w && w.mag >= WEAPONS[w.key].mag) w.mag = Math.max(1, Math.floor(w.mag / 2));
    },
    done: (p) => p.reloadT > 0,
  },
  {
    title: 'Pick up a weapon',
    touch: 'Walk to Shila Varsha, then tap the weapon that appears at the bottom.',
    keys: 'Walk to Shila Varsha and press E to take it.',
    ctrl: 'pick',
    mark: () => ({ x: TRAIN.gun, y: groundAt(TRAIN.gun) - 18 }),
    done: (p) => p.weapons.some((w) => w && w.key === 'shotgun'),
  },
  {
    title: 'Switch weapons',
    touch: 'Tap your weapon box at the top to switch weapons.',
    keys: 'Press Q to switch weapons.',
    ctrl: 'swap',
    enter: (p) => { S.from = curW(p) && curW(p).key; },
    done: (p) => !!curW(p) && curW(p).key !== S.from,
  },
  {
    title: 'Hurl a Shila',
    touch: 'Hold the throwable button, aim the arc with the right stick, then let go to hurl it over the wall.',
    keys: 'Hold G, aim the arc with the mouse, then let go to hurl the boulder over the wall.',
    ctrl: 'nade',
    enter: (p) => {
      p.nadeType = 'frag';
      p.nades.frag = Math.max(p.nades.frag, 2);
      S.targets = [dummy(1690), dummy(1740)];
    },
    tick: (p) => { if (p.nades.frag === 0 && !G.nades.some((n) => n.owner === p)) p.nades.frag = 1; },
    mark: () => markOf(S.targets),
    done: () => !alive(S.targets).length,
  },
  {
    title: 'Gada strike',
    touch: 'Get close to the target and tap the gada button. One heavy strike is enough.',
    keys: 'Get close to the target and press V. One heavy gada strike is enough.',
    ctrl: 'melee',
    enter: () => { S.punched = false; S.targets = [dummy(1880)]; },
    tick: (p) => {
      if (p.meleeAnim > 0) S.punched = true;
      if (!alive(S.targets).length && !S.punched) {
        message('Use the gada this time', '#ffd25a', 1.4, 22);
        S.targets = [dummy(1880)];
      }
    },
    mark: () => markOf(S.targets),
    done: () => S.punched && !alive(S.targets).length,
  },
  {
    title: 'Zoom',
    touch: 'Tap the zoom button to see further. Each weapon zooms a different amount.',
    keys: 'Press Z or right-click to zoom out.',
    ctrl: 'zoom',
    enter: () => { S.held = 0; },
    tick: (p, dt) => { S.held = cam.zoom ? S.held + dt : 0; },
    done: () => S.held > 1,
  },
  {
    title: 'Final test',
    touch: 'A rakshasa scout is coming. Defeat him to finish training.',
    keys: 'A rakshasa scout is coming. Defeat him to finish training.',
    ctrl: null,
    enter: () => {
      const b = makeSoldier({ name: 'Dhumra', color: '#e8564a', team: 'X', bot: true, skill: 0, maxHp: 110, primary: 'smg' });
      G.soldiers.push(b);
      spawnSoldier(b);
      b.x = 2250;
      b.y = groundAt(2250) - b.h - 0.5;
      S.bot = b;
    },
    mark: () => (S.bot && S.bot.alive ? { x: midX(S.bot), y: S.bot.y } : null),
    done: () => S.bot && !S.bot.alive,
  },
];

export function startTraining() {
  Object.assign(S, { i: 0, wait: 0, held: 0, targets: [], from: null, punched: false, bot: null, done: false });
  G.train = S;
  const p = G.player;
  p.x = 120 - p.w / 2;
  p.y = groundAt(120) - p.h - 0.5;
  p.aim = 0;
  p.facing = 1;
  message('TRAINING', '#ffffff', 2, 30);
  enter(0);
}

function enter(i) {
  S.i = i;
  const st = STEPS[i];
  if (st && st.enter) st.enter(G.player);
}

export function updateTraining(dt) {
  if (S.done || !G.player) return;
  const p = G.player;
  if (S.wait > 0) {
    S.wait -= dt;
    if (S.wait <= 0) enter(S.i + 1);
    return;
  }
  const st = STEPS[S.i];
  if (!p.alive) return;
  if (st.tick) st.tick(p, dt);
  if (!st.done(p)) return;
  Snd.play('pickup', 1);
  if (S.i === STEPS.length - 1) {
    S.done = true;
    message('TRAINING COMPLETE', '#7dff9a', 3, 32);
    G.ending = 3;
    return;
  }
  message('GOOD', '#7dff9a', 1, 26);
  S.wait = 1.1;
}

// What the overlay needs this frame.
export function trainingView() {
  if (!G.train) return null;
  const st = STEPS[S.i];
  return {
    n: S.i + 1,
    of: STEPS.length,
    title: st.title,
    hint: G.touch ? st.touch : st.keys,
    ctrl: S.wait > 0 || S.done ? null : st.ctrl,
    mark: S.wait > 0 || S.done || !st.mark ? null : st.mark(),
    passed: S.wait > 0 || S.done,
  };
}
