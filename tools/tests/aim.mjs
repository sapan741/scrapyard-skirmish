// Aim check: does a shot aimed straight at a target hit it, at every distance from point-blank to far?
// Fires each gun at a still target in open air and reports hits per distance.
// Usage: node tools/tests/aim.mjs
import { G, view } from '../../js/state.js';
import { WEAPONS, MATCH } from '../../js/config.js';
import { startMatch } from '../../js/game.js';
import { makeSoldier, tryFire, updateBullets, shoulder, center, aimAssist } from '../../js/combat.js';
import { setContext } from '../../js/render.js';

const stub = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? (s) => ({ width: String(s).length * 6 }) : (k.startsWith('create') ? () => ({ addColorStop() {} }) : () => {})), set: (t, k, v) => { t[k] = v; return true; } });
setContext(stub);
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => stub }) };
view.W = 900; view.H = 420;

let seed = 7;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const GUNS = (process.argv[2] || 'pistol,smg,assault,akm,shotgun,sniper,rocket,rail,stinger,warbow,horncannon,katar').split(',');
const DIST = [4, 12, 20, 30, 40, 55, 80, 150, 300, 600, 1000];
const TRIALS = 20;

function setup() {
  startMatch({ mode: 'ffa', map: '0', bots: '0', hero: 'bear', name: 'You', speed: 'normal', skill: '1', color: '#f2a93b' });
  G.solids = []; G.map = null; // open air, no terrain: only aim matters
  const p = G.player;
  p.x = 2000; p.y = 1000; p.spawnProt = 0; p.vx = 0; p.vy = 0; p.onGround = true; p.crouch = false;
  const e = makeSoldier({ name: 'T', bot: true, skill: 1 });
  e.team = 99; e.spawnProt = 0; e.alive = true;
  G.soldiers.push(e);
  return { p, e };
}

let fails = 0;
const report = [];
for (const key of GUNS) {
  if (!WEAPONS[key]) continue;
  const row = [];
  for (const dist of DIST) {
    let hits = 0;
    for (let t = 0; t < TRIALS; t++) {
      const { p, e } = setup();
      p.weapons = [{ key, mag: 99, res: 99 }, null];
      p.cur = 0; p.reloadT = 0; p.fireCD = 0; p.latch = false; p.dual = false;
      p.facing = 1;
      // target stands on the same floor, its near edge `dist` px past the shooter's near edge
      e.x = p.x + p.w + dist; e.y = p.y;
      e.hp = e.maxHp = 100000;
      const sh = shoulder(p); const c = center(e);
      p.aim = Math.atan2(c.y - sh.y, c.x - sh.x); // aim at the middle of the target, as a player does
      const before = e.hp;
      tryFire(p);
      for (let k = 0; k < 240 && G.bullets.length; k++) updateBullets(1 / 120);
      G.bullets.length = 0;
      if (e.hp < before) hits++;
    }
    row.push(hits);
    if (dist <= 600 && hits < TRIALS * 0.6 && !(WEAPONS[key].range < dist + 40)) { fails++; }
  }
  report.push(`${key.padEnd(11)} ${row.map((h, i) => `${DIST[i]}px:${String(h).padStart(2)}`).join('  ')}`);
}
console.log(`hits out of ${TRIALS}, target straight ahead, aimed at its centre`);
console.log(report.join('\n'));

// Touch aim help: a thumb misses the exact angle by a few degrees. Aim that is off by a random
// 0 to 4 degrees should still land far more often with the help than without it.
const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += Math.random(); return (u - 3) / Math.sqrt(0.5); };
const assistRows = [];
for (const key of ['pistol', 'shotgun', 'assault', 'sniper', 'rocket', 'rail']) {
  const cells = [];
  for (const dist of [150, 400, 800]) {
    if (WEAPONS[key].range < dist + 60) { cells.push(`${dist}px: --`); continue; }
    const res = [0, 0];
    for (const help of [0, 1]) {
      for (let t = 0; t < 40; t++) {
        const { p, e } = setup();
        p.weapons = [{ key, mag: 99, res: 99 }, null]; p.cur = 0; p.reloadT = 0; p.fireCD = 0; p.latch = false; p.dual = false;
        e.x = p.x + p.w + dist; e.y = p.y; e.hp = e.maxHp = 100000;
        const sh = shoulder(p); const c = center(e);
        const raw = Math.atan2(c.y - sh.y, c.x - sh.x) + gauss() * (2.2 * Math.PI / 180);
        p.aim = help ? aimAssist(p, raw) : raw;
        const before = e.hp;
        tryFire(p);
        for (let k = 0; k < 400 && G.bullets.length; k++) updateBullets(1 / 120);
        G.bullets.length = 0;
        if (e.hp < before) res[help]++;
      }
    }
    cells.push(`${dist}px: ${String(res[0]).padStart(2)} -> ${String(res[1]).padStart(2)}`);
    if (res[1] + 2 < res[0]) fails++; // allow a shot or two of random spread
  }
  assistRows.push(`${key.padEnd(9)} ${cells.join('   ')}`);
}
console.log('\nthumb-style aim (about 2 degrees off), hits out of 40: without help -> with help');
console.log(assistRows.join('\n'));
if (fails) { console.error(`FAIL: ${fails} gun/distance pairs hit less than 60% of aimed shots`); process.exit(1); }
console.log('Aim check passed.');
