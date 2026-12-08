// Headless simulation test: runs every mode on every map with bots only,
// exercising game logic and the renderer against a stub canvas context.
// Usage: node tools/smoke-test.mjs
import { G, view, cam } from '../js/state.js';
import { MAPS } from '../js/maps.js';
import { BODY, WEAPONS } from '../js/config.js';
import { overlapSolid, pointInSolid } from '../js/physics.js';
import { startMatch, update, frameTimers, updateCamera } from '../js/game.js';
import { setContext, renderWorld, renderHUD, renderMenuScene } from '../js/render.js';
import { makeSoldier } from '../js/combat.js';

let failures = 0;
const fail = (msg) => { failures++; console.error('FAIL:', msg); };

// Bot behaviour is random, so a short match can end with no kills by chance. Each run uses
// a fixed seed (same result on every machine) and a "nothing happened" run is retried with
// two other seeds before it counts as a failure: a real bug fails all three.
function seedRandom(seed) {
  let a = seed >>> 0;
  Math.random = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (str) => [...str].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

// ---- stub 2D context ----
const gradient = { addColorStop() {} };
const ctxStub = new Proxy({}, {
  get(t, k) {
    if (k in t) return t[k];
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => gradient;
    if (k === 'measureText') return (s) => ({ width: String(s).length * 6 });
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; },
});
setContext(ctxStub);
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctxStub }) };
view.W = 900; view.H = 420;

// ---- static map validation ----
for (const m of MAPS) {
  G.map = m;
  G.solids = m.solids;
  for (const sp of m.spawns) {
    if (overlapSolid(sp.x - BODY.W / 2, sp.y - BODY.H - 1, BODY.W, BODY.H)) fail(`${m.name} spawn inside solid at ${sp.x},${sp.y}`);
    if (!overlapSolid(sp.x - 14, sp.y, 28, 14)) fail(`${m.name} spawn not on a surface at ${sp.x},${sp.y}`);
  }
  for (const sp of m.spots) {
    if (pointInSolid(sp.x, sp.y - 14)) fail(`${m.name} spot inside solid at ${sp.x},${sp.y}`);
    if (!overlapSolid(sp.x - 14, sp.y, 28, 14)) fail(`${m.name} spot floating at ${sp.x},${sp.y}`);
    if (sp.kind === 'weapon' && !WEAPONS[sp.key]) fail(`${m.name} unknown weapon ${sp.key}`);
  }
}

// ---- simulation ----
let ended = null;
G.hooks.onEnd = (res) => { ended = res; };

function run(mode, map, bots, seconds, autopilot) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = runOnce(mode, map, bots, seconds, autopilot, attempt);
    if (r.kills > 0 && r.shots > 0) return r;
    if (attempt < 2) console.log(`  retrying with another seed (${r.kills} kills, ${r.shots} shots)`);
    else {
      const label = `${mode.padEnd(4)} map${map} bots${bots}`;
      if (r.kills === 0) fail(`${label}: no kills happened with 3 different seeds`);
      if (r.shots === 0) fail(`${label}: nobody fired with 3 different seeds`);
      return r;
    }
  }
}

function runOnce(mode, map, bots, seconds, autopilot, attempt) {
  seedRandom(hash(`${mode}/${map}/${bots}/${attempt}`));
  ended = null;
  startMatch({ name: 'Tester', mode, map: String(map), bots: String(bots), skill: '2', color: '#f2a93b', speed: 'normal' });
  if (autopilot) {
    // Let the AI drive the player too, so every system gets exercised.
    const p = G.player;
    const brain = makeSoldier({ name: 'x', bot: true, skill: 2 });
    p.ai = brain.ai;
    p.bot = true;
  }
  const dt = 1 / 60;
  let frames = 0;
  let kills = 0;
  const stats = { shots: 0, nades: 0, maxBullets: 0, maxParticles: 0, pickups: 0 };
  for (let t = 0; t < seconds && G.state === 'play'; t += dt) {
    for (let i = 0; i < 2 && G.state === 'play'; i++) update(dt / 2);
    frameTimers(dt);
    updateCamera(dt, { x: 0, y: 0 });
    if (frames % 10 === 0) {
      G.touch = frames % 20 === 0;
      renderWorld();
      renderHUD();
    }
    frames++;
    stats.maxBullets = Math.max(stats.maxBullets, G.bullets.length);
    stats.maxParticles = Math.max(stats.maxParticles, G.particles.length);
    for (const s of G.soldiers) {
      if (s.alive) {
        if (!Number.isFinite(s.x) || !Number.isFinite(s.y) || !Number.isFinite(s.hp)) fail(`${mode} non-finite soldier state ${s.name}`);
        if (overlapSolid(s.x + 1, s.y + 1, s.w - 2, s.h - 2)) fail(`${mode}/${map} soldier stuck in solid ${s.name} at ${s.x.toFixed(0)},${s.y.toFixed(0)}`);
      }
    }
    if (!Number.isFinite(cam.x) || !Number.isFinite(cam.scale)) fail('camera non-finite');
  }
  kills = G.soldiers.reduce((a, s) => a + s.kills, 0);
  const shots = G.soldiers.reduce((a, s) => a + s.shots, 0);
  const label = `${mode.padEnd(4)} map${map} bots${bots}`;
  const usedWeapons = new Set(G.soldiers.flatMap((s) => s.weapons.filter(Boolean).map((w) => w.key)));
  console.log(`${label}: ${(frames / 60).toFixed(0)}s sim, kills=${kills}, shots=${shots}, wave=${G.wave}, maxBullets=${stats.maxBullets}, particles<=${stats.maxParticles}, ended=${ended ? ended.winner : 'no'}, weapons=[${[...usedWeapons].join(',')}]`);
  return { kills, shots, ended };
}

for (const map of MAPS.keys()) {
  run('ffa', map, 5, 240, true);
  run('tdm', map, 7, 240, true);
  run('surv', map, 0, 240, true);
}
renderMenuScene(3, MAPS[0]);
// Long FFA to make sure a match actually reaches its end condition.
const long = run('ffa', 0, 3, 600, true);
if (!long.ended) fail('long FFA did not end (kill limit or timer)');

if (failures) {
  console.error(`\n${failures} failure(s)`);
  process.exit(1);
}
console.log('\nAll smoke tests passed.');
