// Jetpack lift-off for every hero on flat ground: height after 0.25/0.5/1/2 s, time to rise 100 and 300 px,
// top climb speed. Run: node tools/tests/jetpack.mjs
import { G } from '../../js/state.js';
import { stepMovement } from '../../js/game.js';
import { makeSoldier } from '../../js/combat.js';
import { HEROES, PHYS } from '../../js/config.js';
G.headless = true;
const cs = 20, cols = 200, rows_ = 150; const mask = new Uint8Array(cols * rows_);
for (let c = 0; c < cols; c++) mask[100 * cols + c] = 1;
G.map = { w: 4000, h: 3000, solids: [], pools: [], terrain: { w: 4000, h: 3000, cs, cols, mask } };
G.solids = [];
G.soldiers = []; G.speed = 1; G.time = 0;
const rows = [];
for (const hero of Object.keys(HEROES)) {
  const s = makeSoldier({ name: 'x', hero, skin: hero });
  s.x = 2000; s.y = 2000 - s.h; s.vx = 0; s.vy = 0; s.onGround = true; s.alive = true; s.fuel = s.maxFuel || HEROES[hero].fuel || 100;
  G.soldiers = [s];
  const dt = 1 / 120; let t = 0; const y0 = s.y; const marks = {}; let fuelEmpty = null; let peakV = 0; let stopT = null;
  s.in.jet = true;
  for (let i = 0; i < 120 * 6; i++) {
    t += dt; stepMovement(s, dt);
    const h = y0 - s.y; peakV = Math.min(peakV, s.vy);
    for (const m of [0.25, 0.5, 1, 2]) if (Math.abs(t - m) < dt / 2) marks[m] = Math.round(h);
    if (marks.t100 == null && h >= 100) marks.t100 = t.toFixed(2);
    if (marks.t300 == null && h >= 300) marks.t300 = t.toFixed(2);
    if (fuelEmpty == null && s.fuel <= 0) fuelEmpty = t.toFixed(1);
  }
  // release at full rise: how long until it starts falling
  s.in.jet = false; let t2 = 0;
  for (let i = 0; i < 240; i++) { t2 += dt; stepMovement(s, dt); if (s.vy >= 0) { stopT = t2.toFixed(2); break; } }
  const mt = HEROES[hero].moveType;
  rows.push({ hero, mt, fuel: Math.round(s.maxFuel || HEROES[hero].fuel || 100), 'h@0.25s': marks[0.25], 'h@0.5s': marks[0.5], 'h@1s': marks[1], 'h@2s': marks[2], 't100px': marks.t100, 't300px': marks.t300, topRise: Math.round(-peakV), flightSec: fuelEmpty, stopAfterRelease: stopT });
}
console.table(rows);
console.log('GRAV', PHYS.GRAV, 'JET_ACC', PHYS.JET_ACC, 'MAX_RISE', PHYS.MAX_RISE);
