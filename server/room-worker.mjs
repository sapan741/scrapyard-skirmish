// One match per worker thread. Runs the shared game simulation headless and streams
// compact snapshots (plus the effects and sounds that happened since the last one).
import { parentPort, workerData } from 'node:worker_threads';
import { G } from '../js/state.js';
import { NADE_TYPES } from '../js/config.js';
import { startNetMatch, update, standings } from '../js/game.js';
import { makeSoldier } from '../js/combat.js';
import { Snd } from '../js/audio.js';

const TICK = 1 / 120;
const SNAP_EVERY = 6; // 120 Hz sim, 20 Hz snapshots
G.headless = true;

const sounds = [];
Snd.play = (name, vol, x) => { if (sounds.length < 60) sounds.push([name, x == null ? null : Math.round(x)]); };
Snd.silence = () => {};
Snd.setJet = () => {};

let ended = false;
G.hooks.onEnd = (res) => {
  ended = true;
  parentPort.postMessage({ t: 'end', res });
};

startNetMatch(workerData);
const byPid = new Map();
for (const s of G.soldiers) if (s.pid) byPid.set(s.pid, s);

const r = (v) => Math.round(v);
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;

// Roster is sent once; snapshots only carry what changes.
parentPort.postMessage({
  t: 'start',
  mode: G.mode,
  map: G.settings.map,
  roster: G.soldiers.map((s) => ({ id: s.id, pid: s.pid || null, name: s.name, color: s.color, team: s.team, bot: s.bot, maxHp: s.maxHp, skin: s.skin })),
});

G.netOut = [];
// Events go out once: each entry is flagged when first sent.
const fresh = (arr) => {
  const out = [];
  for (const e of arr) {
    if (e._sent) continue;
    e._sent = true;
    const o = {};
    for (const k in e) {
      if (k === '_sent' || k === 'owner') continue;
      const v = e[k];
      o[k] = typeof v === 'number' ? Math.round(v * 100) / 100 : v;
    }
    out.push(o);
  }
  return out;
};

function weap(w) { return w ? [w.key, w.mag, w.res] : 0; }

function snapshot() {
  const S = G.soldiers.map((s) => [
    s.id, r1(s.x), r1(s.y), r(s.vx), r(s.vy), r2(s.aim),
    (s.alive ? 1 : 0) | (s.onGround ? 2 : 0) | (s.crouch ? 4 : 0) | (s.jetting ? 8 : 0) | (s.dual ? 16 : 0),
    r(s.hp), r(s.fuel), r2(s.thrust), r2(s.thrustAng), r2(s.lean), r1(s.walk), s.cur, weap(s.weapons[0]), weap(s.weapons[1]),
    r2(Math.max(0, s.reloadT)), r2(Math.max(0, s.reloadT2 || 0)), r2(Math.max(0, s.fireCD)), r2(s.spawnProt), r2(Math.max(0, s.stunT || 0)),
    r2(Math.max(0, s.burnT)), r2(Math.max(0, G.time - s.lastHurt)), r2(s.meleeAnim), s.kills, s.deaths,
    [s.nades.frag, s.nades.prox, s.nades.gas], NADE_TYPES.indexOf(s.nadeType), Number.isFinite(s.respawnT) ? r1(Math.max(0, s.respawnT)) : -1,
    r2(s.reloadDur || 1), r2(s.reloadDur2 || 1),
    s.inSeq || 0, s.inSeq ? Math.round((G.time - s.inAt) * 1000) : 0,
    // movement timers from abilities, so the phone's own prediction moves the same way
    r2(Math.max(0, s.dashT || 0)), r2(s.pounceT || 0), r2(s.swoopT || 0), s.slamming ? r2(Math.max(0.01, s.slamT || 0)) : 0, r2(s.braceT || 0), r2(s.bulwarkT || 0), r2(s.slowT || 0),
    r2(s.abilityCD || 0), r2(s.stampedeT || 0),
  ]);
  const B = G.bullets.map((b) => [r(b.x), r(b.y), r(b.vx), r(b.vy), b.kind, b.key, r2(b.life), b.mx == null ? null : r(b.mx), b.my == null ? null : r(b.my)]);
  const N = G.nades.map((n) => [r(n.x), r(n.y), r(n.vx), r(n.vy), n.type, r2(n.spin), n.stuck ? 1 : 0, r2(n.fuse)]);
  const D = G.drops.map((d) => [d.key, r(d.x), r(d.y), r(d.vx), r(d.vy)]);
  const C = G.clouds.map((c) => [r(c.x), r(c.y), c.r, r1(c.t), c.max]);
  const spots = G.spots.map((sp) => (sp.active ? 1 : 0));
  const fx = G.netOut.splice(0, 400).map((p) => {
    const o = {};
    for (const k in p) { const v = p[k]; o[k] = typeof v === 'number' ? Math.round(v * 100) / 100 : v; }
    return o;
  });
  const snd = sounds.splice(0);
  const ev = { feed: fresh(G.feed), dmg: fresh(G.dmgNums), beams: fresh(G.beams), corpses: fresh(G.corpses), msgs: fresh(G.msgs) };
  return {
    t: 's', rt: Date.now(), gt: r2(G.time), clock: r1(G.clock), ending: r2(G.ending), ts: [G.teamScore.A, G.teamScore.B],
    S, B, N, D, C, spots, fx, snd, ev,
  };
}

// Expiring arrays are trimmed here; clients keep their own timers for display.
function expire(dt) {
  for (const k of ['feed', 'dmgNums', 'msgs']) {
    const A = G[k];
    for (let i = A.length - 1; i >= 0; i--) { A[i].t -= dt; if (A[i].t <= 0) A.splice(i, 1); }
  }
  for (let i = G.beams.length - 1; i >= 0; i--) { G.beams[i].t -= dt; if (G.beams[i].t <= 0) G.beams.splice(i, 1); }
}

parentPort.on('message', (m) => {
  if (m.t === 'in') {
    const s = byPid.get(m.pid);
    if (!s || s.bot) return;
    const I = s.in;
    I.mx = Math.max(-1, Math.min(1, +m.mx || 0));
    I.jet = !!m.jet;
    I.crouch = !!m.cr;
    I.fire = !!m.fire;
    I.rep = !!m.rep;
    if (Number.isFinite(m.aim)) s.aim = m.aim;
    if (m.sw) I.swap = true;
    if (m.rl) I.reload = true;
    if (m.nd) I.nade = true;
    if (m.ml) I.melee = true;
    if (m.pk) I.pick = true;
    if (m.ab) I.ability = true;
    if (NADE_TYPES[m.nt]) s.nadeType = NADE_TYPES[m.nt];
    s.lastInput = Date.now();
    // which input this is and when it took effect, so the phone can line its own record up with ours
    if (Number.isFinite(m.q)) { s.inSeq = m.q | 0; s.inAt = G.time; }
  } else if (m.t === 'leave') {
    // a player who leaves mid-match is handed to the AI so the match stays balanced
    const s = byPid.get(m.pid);
    if (!s) return;
    const brain = makeSoldier({ name: 'x', bot: true, skill: +G.settings.skill });
    s.ai = brain.ai;
    s.bot = true;
    s.dual = false;
    s.name = s.name + ' (bot)';
    byPid.delete(m.pid);
    parentPort.postMessage({ t: 'rename', id: s.id, name: s.name });
  } else if (m.t === 'stop') {
    process.exit(0);
  }
});

let tick = 0;
let last = performance.now();
let acc = 0;
const timer = setInterval(() => {
  const now = performance.now();
  acc += Math.min(0.25, (now - last) / 1000);
  last = now;
  while (acc >= TICK && !ended) {
    acc -= TICK;
    update(TICK);
    expire(TICK);
    // one-shot pick only counts at the moment it was pressed
    for (const s of byPid.values()) s.in.pick = false;
    tick++;
    if (tick % SNAP_EVERY === 0) parentPort.postMessage(JSON.stringify(snapshot()));
  }
  if (ended) clearInterval(timer);
}, 1000 / 120);

export { standings };
