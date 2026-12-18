import { G, cam, message } from './state.js';
import { BODY, PHYS, MATCH, WEAPONS, NADES, NADE_TYPES, skillAt, ADAPT, MELEE, GUN_VIEW, HEROES, BUILT_HEROES, heroOf, RETIRED, zoomOf } from './config.js';
import { rand, pick } from './util.js';
import { segRect, rayWall, los, overlapSolid, boxPhys, pointInSolid } from './physics.js';
import { Snd } from './audio.js';
import { sparks, smoke, fire, debris, shell, flash, explosionFx, gasBurstFx, shakeAt, particle, decal, impact } from './fx.js';

export function isEnemy(a, b) {
  if (!a || !b || a === b) return false;
  if (G.mode === 'ffa') return true;
  return a.team !== b.team;
}

export const shoulder = (s) => ({ x: s.x + s.w / 2, y: s.y + (s.crouch ? 11 : 15) });
export const center = (s) => ({ x: s.x + s.w / 2, y: s.y + s.h / 2 });
// A bot's skill for this moment: its chosen level plus the adaptive shift (offline matches only).
export const botSkill = (b) => skillAt(b.skill + (G.adapt || 0));
const adaptOn = () => !G.headless && !G.net && G.player && !G.player.bot && G.mode !== 'train';
export const curW = (s) => s.weapons[s.cur];

// World positions of the two jetpack nozzles, following the body's lean.
export function jetNozzles(s) {
  const f = s.facing;
  const cx = s.x + s.w / 2;
  const feet = s.y + s.h;
  return bootNozzles(s, f, cx, feet);
  const hipY = s.crouch ? -11 : -18;
  const torsoTop = hipY - (s.crouch ? 14 : 16);
  const ly = torsoTop + 19;
  const th = s.lean * f;
  const c = Math.cos(th);
  const sn = Math.sin(th);
  const dy = ly - hipY;
  return [-10.5, -6.5].map((lx) => ({ x: cx + f * (lx * c - dy * sn), y: feet + lx * sn + dy * c + hipY }));
}

// Players fly on jet boots: one nozzle under each sole, following the leg pose the renderer
// uses (rig pixels at half scale, hip pivot, body lean).
function bootNozzles(s, f, cx, feet) {
  const RIG = 0.5;
  const hipY = -21 + (s.crouch ? 22 : 0) * 0.45;
  let legs;
  if (s.crouch) legs = [1.1, 0.7];
  else if (!s.onGround) legs = [0.45, -0.25];
  else if (Math.abs(s.vx) > 20) {
    const k = Math.min(1, Math.abs(s.vx) / 200);
    legs = [Math.sin(s.walk) * 0.7 * k, Math.sin(s.walk + Math.PI) * 0.7 * k];
  } else legs = [0.06, -0.06];
  const th = s.lean * f;
  const c = Math.cos(th);
  const sn = Math.sin(th);
  return [[1, -7], [0, 7]].map(([i, hx]) => {
    const sl = Math.sin(legs[i]);
    const cl = Math.cos(legs[i]);
    const qx = hx - 6 * cl + 21 * sl;
    const qy = 6 * sl + 21 * cl;
    const px = qx * c - qy * sn;
    const py = hipY + qx * sn + qy * c;
    return { x: cx + f * RIG * px, y: feet + RIG * py };
  });
}

export function volAt(x, y) {
  const d = Math.hypot(x - cam.x, y - cam.y);
  return Math.max(0, 1 - d / 1500);
}

export function makeSoldier(o) {
  const h = o.hero && HEROES[o.hero] && HEROES[o.hero].built ? HEROES[o.hero] : (o.hero === null ? null : heroOf(o.hero));
  const hpMul = h ? h.hp / 100 : 1;
  const baseMaxHp = o.maxHp || Math.round((o.bot ? MATCH.botHp : MATCH.playerHp) * hpMul);
  const maxFuel = h ? h.fuel : 100;
  return {
    id: G.nextId++,
    name: o.name,
    color: o.color,
    team: o.team,
    bot: !!o.bot,
    hero: h ? h.id : null,
    skin: o.skin || (h ? h.id : null),
    skill: o.skill ?? 1,
    x: 0, y: 0, vx: 0, vy: 0, w: BODY.W, h: BODY.H,
    crouch: false, onGround: false, hitWall: 0, hitCeil: false,
    maxHp: baseMaxHp, hp: baseMaxHp, maxFuel, fuel: maxFuel, fuelWait: 0,
    alive: false, respawnT: 0.5, spawnProt: 0,
    aim: 0, facing: 1,
    weapons: [null, null], cur: 0,
    reloadT: 0, reloadDur: 1, fireCD: 0, latch: false,
    nades: { frag: 2, prox: 1, gas: 1 }, nadeType: 'frag', nadeCD: 0,
    meleeCD: 0, meleeAnim: 0, dashT: 0,
    abilityCD: 0, abilityMaxCD: h && h.ability ? h.ability.cd : 0,
    braceT: 0, slamming: false, slamT: 0, slamHit: false, leapCD: 0, wallFuelCD: 0, chargeT: 0,
    pounceT: 0, pounceHit: false, pounceKillT: 0, stampedeT: 0, stampedeHit: new Set(),
    swoopT: 0, bulwarkT: 0, bulwarkHit: new Set(), venomT: 0, venomBy: null, slowT: 0, dazzleT: 0,
    lastHurt: -9, burnT: 0, burnBy: null, stunT: 0,
    kills: 0, deaths: 0, streak: 0, bestStreak: 0, shots: 0, hits: 0,
    lastShot: -9, lastKillT: -9, multi: 0,
    walk: 0, jetting: false, wasJetting: false, thrust: 0, thrustAng: 0, lean: 0,
    lives: o.lives ?? Infinity,
    primary: o.primary || null,
    backup: o.backup || null, // second weapon: the gun chosen in the Armory
    in: { mx: 0, jet: false, fire: false, rep: false, crouch: false, nade: false, melee: false, reload: false, swap: false, pick: false, ability: false },
    ai: o.bot ? { t: 0, target: null, vis: false, seeSince: -1, lastT: null, goalX: 0, goalY: 0, strafeT: 0, strafeDir: 1, dodgeT: 0, stuckT: 0, lastX: 0, fuelLock: false, err: 0, errT: 0, errTarget: 0, sideT: 0, sideDir: 1, mode: 'hunt', wanderT: 0 } : null,
  };
}

export function giveWeapon(s, slot, key, mag, res) {
  const d = WEAPONS[key];
  s.weapons[slot] = { key, mag: mag ?? d.mag, res: res ?? d.reserve };
}

function starterFor(s) {
  if (s.primary) return s.primary;
  if (s.hero && HEROES[s.hero] && HEROES[s.hero].weapon) return HEROES[s.hero].weapon;
  if (!s.bot) return 'assault';
  return pick(['smg', 'assault', 'shotgun', 'smg', 'assault', 'akm']);
}

export function chooseSpawn(s) {
  const pts = G.map.spawns;
  let best = null;
  let bs = -1;
  for (let i = 0; i < 10; i++) {
    const p = pick(pts);
    if (overlapSolid(p.x - BODY.W / 2, p.y - BODY.H - 1, BODY.W, BODY.H)) continue;
    let md = 4000;
    for (const e of G.soldiers) {
      if (!e.alive || e === s || !isEnemy(s, e)) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < md) md = d;
    }
    md += Math.random() * 250;
    if (md > bs) { bs = md; best = p; }
  }
  return best || pts[0];
}

export function spawnSoldier(s) {
  const p = chooseSpawn(s);
  s.x = p.x - BODY.W / 2;
  s.y = p.y - BODY.H - 0.5;
  s.vx = 0; s.vy = 0;
  s.w = BODY.W; s.h = BODY.H; s.crouch = false;
  s.hp = s.maxHp; s.fuel = s.maxFuel || 100; s.fuelWait = 0;
  s.alive = true; s.spawnProt = MATCH.spawnProt;
  s.thrust = 0; s.thrustAng = 0; s.lean = 0; s.jetting = false; s.wasJetting = false;
  s.reloadT = 0; s.fireCD = 0; s.burnT = 0; s.lastHurt = -9; s.latch = false;
  s.abilityCD = 0; s.braceT = 0; s.slamming = false; s.slamT = 0; s.slamHit = false; s.leapCD = 0; s.wallFuelCD = 0; s.chargeT = 0;
  s.pounceT = 0; s.pounceHit = false; s.pounceKillT = 0; s.stampedeT = 0; s.stampedeHit.clear();
  s.swoopT = 0; s.bulwarkT = 0; s.bulwarkHit.clear(); s.venomT = 0; s.venomBy = null; s.slowT = 0; s.dazzleT = 0;
  s.reloadT2 = 0; s.fireCD2 = 0; s.latch2 = false; s.reloadDur2 = 1;
  s.dual = false; // two guns carried, one in hand at a time
  s.weapons = [null, null];
  giveWeapon(s, 0, starterFor(s));
  // every hero carries its signature weapon plus a gun (the player's Armory pick, otherwise a pistol)
  giveWeapon(s, 1, s.backup && WEAPONS[s.backup] && !RETIRED.includes(s.backup) ? s.backup : 'pistol');
  s.cur = 0;
  // bots carry no grenades
  s.nades = s.bot ? { frag: 0, prox: 0, gas: 0 } : { frag: 2, prox: 1, gas: 1 };
  s.aim = s.x < G.map.w / 2 ? 0 : Math.PI;
  s.facing = Math.cos(s.aim) >= 0 ? 1 : -1;
  if (s.ai) { s.ai.target = null; s.ai.seeSince = -1; s.ai.stuckT = 0; s.ai.lastX = s.x; }
  Snd.play('spawn', s === G.player ? 0.8 : volAt(s.x, s.y) * 0.4);
}

export function startReload(s) {
  const w = curW(s);
  if (!w || s.reloadT > 0) return;
  const d = WEAPONS[w.key];
  if (w.mag >= d.mag || w.res === 0) return;
  const h = s.hero ? HEROES[s.hero] : null;
  const mul = h && h.passive && h.passive.reloadMult ? h.passive.reloadMult : 1;
  s.reloadT = d.reload / mul;
  s.reloadDur = s.reloadT;
  Snd.play('reload', s === G.player ? 0.9 : volAt(s.x, s.y) * 0.4, s.x);
}

export function finishReload(s) {
  const w = curW(s);
  if (!w) return;
  const d = WEAPONS[w.key];
  const need = d.mag - w.mag;
  const take = w.res < 0 ? need : Math.min(need, w.res);
  w.mag += take;
  if (w.res > 0) w.res -= take;
}

export function swapWeapon(s, to) {
  const target = to ?? 1 - s.cur;
  if (target === s.cur || !s.weapons[target]) return;
  s.cur = target;
  if (s.dual) {
    for (const k of OFF) { const v = s[k]; s[k] = s[k + '2'] ?? v; s[k + '2'] = v; }
    s.fireCD = Math.max(s.fireCD, 0.15);
  } else {
    s.reloadT = 0;
    s.fireCD = Math.max(s.fireCD, 0.25);
  }
  if (s === G.player) {
    if (zoomOf(s.weapons[target].key) <= 1) cam.zoom = false;
    Snd.play('swap', 0.7);
  }
}

// Dual wield: the player holds the second gun in the other hand and fires both together.
// The off-hand gun keeps its own cooldown, trigger latch and reload timer.
const OFF = ['fireCD', 'latch', 'reloadT', 'reloadDur'];
export function withOffhand(s, fn) {
  const o = 1 - s.cur;
  if (!s.dual || !s.weapons[o]) return;
  const keep = OFF.map((k) => s[k]);
  const cur = s.cur;
  OFF.forEach((k) => { s[k] = s[k + '2'] ?? (k === 'latch' ? false : k === 'reloadDur' ? 1 : 0); });
  s.cur = o;
  s.offhand = true;
  try { fn(); } finally {
    s.offhand = false;
    OFF.forEach((k, i) => { s[k + '2'] = s[k]; s[k] = keep[i]; });
    s.cur = cur;
  }
}

// Touch aim help: thumbs are rough, so an aim that passes close to a visible enemy is pulled onto it.
// Only the angle on screen changes (the aim guide shows it), so online play stays in step with the server.
// Single-shot guns get a wider pull than automatic ones; flames, melee and arcing shots get none.
export const AIM_ASSIST = { single: 0.075, auto: 0.04, strength: 0.85 };
export function aimAssist(s, a) {
  const w = curW(s);
  const d = w && WEAPONS[w.key];
  if (!d || d.proj === 'flame' || d.proj === 'gada' || d.grav) return a;
  const cone = d.auto ? AIM_ASSIST.auto : AIM_ASSIST.single;
  const sh = shoulder(s);
  const range = d.range || 1000;
  let best = null;
  let bestAbs = cone;
  for (const v of G.soldiers) {
    if (!v.alive || v === s || !isEnemy(s, v) || v.spawnProt > 0) continue;
    const c = center(v);
    const dist = Math.hypot(c.x - sh.x, c.y - sh.y);
    if (dist > range || dist < 1) continue;
    const diff = Math.atan2(Math.sin(Math.atan2(c.y - sh.y, c.x - sh.x) - a), Math.cos(Math.atan2(c.y - sh.y, c.x - sh.x) - a));
    // near targets fill more of the view, so the cone also covers their body width
    const reach = Math.max(cone, Math.atan2(v.w * 0.5, dist));
    if (Math.abs(diff) > reach || Math.abs(diff) >= bestAbs + (reach - cone)) continue;
    if (!los(sh.x, sh.y, c.x, c.y)) continue;
    best = diff;
    bestAbs = Math.abs(diff);
  }
  if (best == null) return a;
  const k = 1 - bestAbs / (cone + 1e-9);
  return a + best * AIM_ASSIST.strength * Math.max(0.35, Math.min(1, k + 0.35));
}

// Muzzle of the drawn gun: grip offset, gun length, and the barrel sitting above the grip.
export function muzzleOf(s) {
  const w = curW(s);
  const d = WEAPONS[w ? w.key : 'pistol'];
  const sh = shoulder(s);
  if (s.offhand) sh.y += 5;
  const ang = s.aim;
  const reach = 9 + (d.len + 4) * GUN_VIEW.scale;
  const up = Math.cos(ang) >= 0 ? 1 : -1;
  const lift = GUN_VIEW.lift[w ? w.key : 'pistol'] ?? 3;
  return {
    x: sh.x + Math.cos(ang) * reach + Math.sin(ang) * lift * up,
    y: sh.y + GUN_VIEW.drop + 2 + Math.sin(ang) * reach - Math.cos(ang) * lift * up,
  };
}

export function tryFire(s) {
  const w = curW(s);
  if (!w) return;
  const d = WEAPONS[w.key];
  if (s.reloadT > 0 || s.fireCD > 0) return;
  if (!d.auto && s.latch) return;
  s.latch = true;
  if (w.mag <= 0) {
    if (w.res !== 0) startReload(s);
    else {
      s.fireCD = 0.3;
      if (s === G.player) Snd.play('click', 0.8);
    }
    return;
  }
  s.fireCD = d.rate;
  w.mag--;
  s.lastShot = G.time;
  s.spawnProt = 0;
  const sh = shoulder(s);
  if (s.offhand) sh.y += 5;
  const ang = s.aim;
  const reach = 9 + (d.len + 4) * GUN_VIEW.scale;
  const { x: mx, y: my } = muzzleOf(s);
  // Spawn projectiles directly at the drawn barrel tip unless a wall sits between the shoulder and muzzle.
  // An enemy standing closer than the barrel is long is hit too: the shot then starts just in front of them.
  const wallT = rayWall(sh.x, sh.y, mx - sh.x, my - sh.y);
  let startT = wallT < 1 ? Math.max(0, wallT - 0.05) : 1;
  for (const v of G.soldiers) {
    if (!v.alive || v === s || !isEnemy(s, v)) continue;
    const t = segRect(sh.x, sh.y, mx - sh.x, my - sh.y, v.x, v.y, v.w, v.h);
    if (t >= 0 && t < wallT) startT = Math.min(startT, Math.max(0, t - 0.02));
  }
  const sx = sh.x + (mx - sh.x) * startT;
  const sy = sh.y + (my - sh.y) * startT;
  let spreadMul = (s.crouch ? 0.55 : s.onGround ? 1 : 1.25) * (s.dual ? 1.2 : 1);
  if (s.bot) spreadMul *= botSkill(s).spread;
  else spreadMul *= MATCH.playerSpread;
  if (d.hitscan) {
    s.shots++;
    railShot(s, { x: sx, y: sy }, ang, d);
  } else if (d.proj === 'gada') {
    s.shots++;
    s.meleeAnim = MELEE.anim;
    const dir = Math.cos(ang) >= 0 ? 1 : -1;
    s.vx += dir * 135;
    for (const v of G.soldiers) {
      if (!v.alive || v === s || !isEnemy(s, v) || v.spawnProt > 0) continue;
      const vc = center(v);
      const dx = (vc.x - sh.x) * dir;
      const dy = Math.abs(vc.y - sh.y);
      if (dx < -10 || dx > 76 || dy > 44) continue;
      s.hits++;
      hurt(v, d.closeDmg, s, 'gada', { kx: dir * 420, ky: -190 });
      particle({ type: 'ring', x: vc.x - dir * 6, y: vc.y - 4, vx: 0, vy: 0, life: 0.24, size: 40, color: '#ffd25a', g: 0 });
      sparks(vc.x - dir * 6, vc.y - 4, 10, '#ffe278', 260);
    }
    G.bullets.push({
      x: sh.x + Math.cos(ang) * 14, y: sh.y + Math.sin(ang) * 14,
      vx: Math.cos(ang) * d.speed, vy: Math.sin(ang) * d.speed,
      life: d.life, dist: 0, range: d.range,
      owner: s, key: w.key, dmg: d.dmg * (s.bot && d.botMult ? d.botMult : 1), kind: 'gada',
      mx, my, hitIds: new Set(), returning: false,
    });
    sparks(mx, my, 7, '#ffe696', 200);
    particle({ type: 'ring', x: mx, y: my, vx: 0, vy: 0, life: 0.16, size: 20, color: '#ffd25a', g: 0 });
  } else {
    const n = d.pellets || 1;
    s.shots += n;
    for (let i = 0; i < n; i++) {
      const twin = n === 2 ? (i === 0 ? -0.024 : 0.024) : 0;
      const a = ang + twin + (Math.random() - 0.5) * 2 * d.spread * spreadMul;
      const sp = d.speed * (n > 2 ? rand(0.85, 1.1) : 1);
      G.bullets.push({
        x: sx, y: sy,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: d.proj === 'flame' ? d.life * rand(0.85, 1.1) : d.proj === 'chakra' ? d.life : 9,
        dist: 0, range: d.range * (n > 2 ? rand(0.85, 1) : 1),
        owner: s, key: w.key, dmg: d.dmg * (s.bot && d.botMult ? d.botMult : 1), kind: d.proj || 'b',
        grav: d.grav || 0,
        mx: sx, my: sy,
        sd: Math.random(), // per-shot seed for flicker
        hitIds: d.proj === 'chakra' ? new Set() : null, returning: false, bounces: 0,
      });
    }
  }
  if (d.proj === 'flame') fire(mx, my, 1, 6);
  else {
    flash(mx, my, ang, d.proj === 'rocket' ? 18 : 12);
    if (d.proj !== 'rocket' && !d.hitscan) shell(sh.x + Math.cos(ang) * reach * 0.45, sh.y + GUN_VIEW.drop + Math.sin(ang) * reach * 0.45 - 2, s.facing);
    if (d.proj === 'rocket') smoke(mx, my, 3, 10);
  }
  const kick = d.kick * (s.dual ? 0.6 : 1);
  s.vx -= Math.cos(ang) * kick;
  if (!s.onGround) s.vy -= Math.sin(ang) * kick * 0.6;
  const isP = s === G.player;
  Snd.play(d.snd, isP ? 1 : volAt(mx, my) * 0.75, mx);
  // single-shot launchers load the next round on their own
  if (d.autoReload && w.mag <= 0 && w.res !== 0) startReload(s);
  if (isP && d.proj !== 'rocket' && d.proj !== 'flame' && !d.hitscan && Math.random() < 0.5) Snd.play('shell', 0.8, mx);
  if (isP) G.shake = Math.max(G.shake, d.shake * 0.6); // your own gun: a light kick, the screen stays readable
}

function railShot(s, sh, ang, d) {
  const dx = Math.cos(ang) * d.range;
  const dy = Math.sin(ang) * d.range;
  const tw = rayWall(sh.x, sh.y, dx, dy);
  const hits = [];
  for (const v of G.soldiers) {
    if (!v.alive || v === s || !isEnemy(s, v)) continue;
    const t = segRect(sh.x, sh.y, dx, dy, v.x, v.y, v.w, v.h);
    if (t >= 0 && t < tw) hits.push([t, v]);
  }
  hits.sort((a, b) => a[0] - b[0]);
  for (const [t, v] of hits) {
    const hy = sh.y + dy * t;
    const head = hy < v.y + BODY.HEAD;
    s.hits++;
    sparks(sh.x + dx * t, hy, 6, '#8ff3ff', 300);
    hurt(v, d.dmg * (head ? d.headMult : 1), s, 'rail', { head, kx: Math.cos(ang) * 200, ky: -60 });
  }
  const ex = sh.x + dx * tw;
  const ey = sh.y + dy * tw;
  G.beams.push({ x0: sh.x, y0: sh.y, x1: ex, y1: ey, t: 0.35, max: 0.35 });
  if (tw < 1) { sparks(ex, ey, 10, '#8ff3ff', 320); decal(ex, ey, 'hole', 4); }
}

export function hurt(v, dmg, a, key, o = {}) {
  if (!v.alive || dmg <= 0) return;
  if (v.spawnProt > 0 && a !== v) return;
  if (a && a !== v && !isEnemy(a, v)) return;
  if (a === v) dmg *= 0.5;
  const h = v.hero ? HEROES[v.hero] : null;
  if (key === 'burn' && h && h.passive && h.passive.burnImmune) return;
  if ((key === 'gas' || key === 'venom') && h && h.passive && h.passive.gasImmune) return;
  let kx = o.kx || 0;
  let ky = o.ky || 0;
  const vc = center(v);
  const srcX = o.hx != null ? o.hx : (a ? a.x + a.w / 2 : vc.x);
  const frontal = a && a !== v && (srcX - vc.x) * v.facing >= -6;
  const ignoreFront = ['burn', 'venom', 'gas', 'toxic', 'mortar', 'rocket', 'frag', 'prox', 'stampede'].includes(key);
  if (v.braceT > 0 && a !== v) {
    dmg *= 1 - (h && h.ability ? h.ability.dr : 0.45);
    kx = 0; ky = 0;
  } else if (v.bulwarkT > 0 && frontal && !['burn', 'venom', 'gas', 'toxic'].includes(key)) {
    dmg *= 1 - (h && h.ability ? h.ability.dr : 0.68);
    kx *= 0.25; ky *= 0.25;
    if (!o.silent) sparks(vc.x + v.facing * 12, vc.y, 4, '#ffd25a', 160);
  } else if (h && h.passive && h.passive.id === 'front_plate' && frontal && !ignoreFront && v.fireCD <= 0 && v.reloadT <= 0) {
    dmg *= 1 - h.passive.dr;
  }
  if (h && h.passive && h.passive.id === 'ironpelt') {
    if (['rocket', 'mortar', 'frag', 'prox', 'gas', 'slam'].includes(key)) dmg *= 1 - h.passive.splashDR;
    kx *= h.passive.knockMult;
    ky *= h.passive.knockMult;
  } else if (h && h.passive && h.passive.id === 'juggernaut' && v.onGround) {
    kx = 0; ky = 0;
  }
  const shown = Math.min(dmg, Math.max(1, v.hp)); // a one-punch kill shows the health it took
  v.hp -= dmg;
  v.lastHurt = G.time;
  if (!o.silent) {
    G.dmgNums.push({ x: v.x + v.w / 2 + rand(-8, 8), y: v.y - 6, v: Math.round(shown), t: 0.9, head: !!o.head, mine: a === G.player, by: a ? a.id : 0, vid: v.id });
  }
  if (a === G.player && v !== G.player) {
    G.hitMark = o.head ? 0.3 : 0.18;
    G.hitHead = !!o.head;
    if ((!o.silent || key === 'flamer') && G.time - (v.hitSndT || -1) > (key === 'flamer' ? 0.14 : 0.05)) {
      // one impact sound per victim per moment, so a shotgun blast is one heavy hit, not seven
      v.hitSndT = G.time;
      const vol = a === G.player || v === G.player ? 0.9 : volAt(v.x, v.y) * 0.6;
      Snd.play(`hit:${key}`, vol, v.x);
      Snd.play(o.head ? 'headshot' : 'tick', o.head ? 0.8 : 0.6);
    }
  }
  if (v === G.player && a && a !== v) {
    G.hurtDirs.push({ ang: Math.atan2(a.y - v.y, a.x - v.x), t: 1 });
    if (G.hurtDirs.length > 4) G.hurtDirs.shift();
    G.hurtFlash = Math.min(0.5, G.hurtFlash + dmg / 120);
    if (!o.silent && G.time - (G.lastHurtSnd || -9) > 0.25) { G.lastHurtSnd = G.time; Snd.play('hurt', 0.8); }
    if (G.hooks.buzz && !o.silent) G.hooks.buzz(dmg > 40 ? 'heavy' : 'light');
  }
  if (kx || ky) { v.vx += kx; v.vy += ky; }
  if (v.hp <= 0) kill(v, a, key, !!o.head);
}

export function triggerAbility(s) {
  if (!s.alive || s.abilityCD > 0 || !s.hero) return false;
  const h = HEROES[s.hero];
  if (!h || !h.ability) return false;
  s.abilityCD = h.ability.cd;
  s.spawnProt = 0;
  const ab = h.ability;
  Snd.sample(`hero-${s.hero}`, s === G.player ? 1 : volAt(s.x, s.y) * 0.7);
  if (ab.id === 'vault_slam') {
    const dir = Math.cos(s.aim) >= 0 ? 1 : -1;
    s.vx = dir * Math.max(250, Math.abs(s.vx));
    s.vy = -ab.launch;
    s.onGround = false;
    s.slamming = true;
    s.slamT = 0.85;
    s.slamHit = false;
    sparks(s.x + s.w / 2, s.y + s.h, 8, '#ffe278', 220);
    particle({ type: 'ring', x: s.x + s.w / 2, y: s.y + s.h, vx: 0, vy: 0, life: 0.2, size: 32, color: '#ffd25a', g: 0 });
    Snd.play('leap', s === G.player ? 0.9 : volAt(s.x, s.y) * 0.6, s.x);
    return true;
  }
  if (ab.id === 'earthen_brace') {
    s.braceT = ab.dur;
    particle({ type: 'ring', x: s.x + s.w / 2, y: s.y + s.h / 2, vx: 0, vy: 0, life: 0.28, size: 42, color: '#e8a248', g: 0 });
    sparks(s.x + s.w / 2, s.y + s.h / 2, 10, '#f4b438', 180);
    Snd.play('brace', s === G.player ? 0.9 : volAt(s.x, s.y) * 0.6, s.x);
    return true;
  }
  if (ab.id === 'pounce') {
    const ang = s.aim;
    s.vx = Math.cos(ang) * ab.dashV;
    s.vy = Math.sin(ang) * ab.dashV - 55;
    s.onGround = false;
    s.pounceT = ab.dur;
    s.pounceHit = false;
    s.pounceKillT = 2.0;
    s.dashT = ab.dur;
    particle({ type: 'ring', x: s.x + s.w / 2, y: s.y + s.h / 2, vx: 0, vy: 0, life: 0.2, size: 32, color: '#ff993b', g: 0 });
    sparks(s.x + s.w / 2, s.y + s.h / 2, 10, '#ffda70', 240);
    Snd.play('pounce', s === G.player ? 0.9 : volAt(s.x, s.y) * 0.65, s.x);
    return true;
  }
  if (ab.id === 'stampede') {
    s.stampedeT = ab.dur;
    s.stampedeHit.clear();
    s.vx = s.facing * ab.dashV;
    s.dashT = ab.dur;
    particle({ type: 'ring', x: s.x + s.w / 2, y: s.y + s.h, vx: 0, vy: 0, life: 0.28, size: 44, color: '#e6aa3e', g: 0 });
    smoke(s.x + s.w / 2, s.y + s.h - 4, 4, 10, 'rgba(200,180,140,');
    Snd.play('stampede', s === G.player ? 0.95 : volAt(s.x, s.y) * 0.65, s.x);
    return true;
  }
  if (ab.id === 'cinder_swoop') {
    const ang = s.aim;
    const sc = center(s);
    s.slowT = 0; s.venomT = 0; s.burnT = 0;
    s.vx = Math.cos(ang) * ab.dashV;
    s.vy = Math.sin(ang) * ab.dashV - 45;
    s.onGround = false;
    s.swoopT = ab.dur;
    s.dashT = ab.dur;
    for (const v of G.soldiers) {
      if (!v.alive || v === s || !isEnemy(s, v)) continue;
      const vc = center(v);
      const d = Math.hypot(vc.x - sc.x, vc.y - sc.y);
      if (d > ab.radius || !los(sc.x, sc.y, vc.x, vc.y)) continue;
      const nx = (vc.x - sc.x) / (d || 1);
      hurt(v, ab.dmg, s, 'swoop', { kx: nx * 240, ky: -120 });
      const vh = v.hero ? HEROES[v.hero] : null;
      if (!(vh && vh.passive && vh.passive.burnImmune)) { v.burnT = Math.max(v.burnT || 0, ab.burn); v.burnBy = s; }
    }
    particle({ type: 'ring', x: sc.x, y: sc.y, vx: 0, vy: 0, life: 0.28, size: ab.radius * 0.78, color: '#ff6c2c', g: 0 });
    fire(sc.x, sc.y, 10, 14);
    Snd.play('swoop', s === G.player ? 0.95 : volAt(sc.x, sc.y) * 0.65, sc.x);
    return true;
  }
  if (ab.id === 'pincer_snare') {
    const owned = G.traps.filter((t) => t.owner === s);
    if (owned.length >= ab.max) {
      const idx = G.traps.indexOf(owned[0]);
      if (idx >= 0) G.traps.splice(idx, 1);
    }
    G.traps.push({
      x: s.x + s.w / 2,
      y: s.y + s.h - 2,
      vy: s.onGround ? 0 : 120,
      grounded: s.onGround,
      owner: s,
      life: ab.life,
      arm: 0.25,
      ab,
    });
    sparks(s.x + s.w / 2, s.y + s.h, 6, '#7cff4a', 140);
    Snd.play('snare', s === G.player ? 0.85 : volAt(s.x, s.y) * 0.55, s.x);
    return true;
  }
  if (ab.id === 'war_horn') {
    const sc = center(s);
    s.hp = Math.min(s.maxHp, s.hp + ab.selfHeal);
    for (const v of G.soldiers) {
      if (!v.alive || v === s) continue;
      const vc = center(v);
      const d = Math.hypot(vc.x - sc.x, vc.y - sc.y);
      if (!isEnemy(s, v) && d <= ab.auraRange) {
        v.hp = Math.min(v.maxHp, v.hp + ab.allyHeal);
        particle({ type: 'ring', x: vc.x, y: vc.y, vx: 0, vy: 0, life: 0.25, size: 28, color: '#7dff9a', g: 0 });
      }
    }
    let struck = false;
    for (const v of G.soldiers) {
      if (!v.alive || v === s || !isEnemy(s, v)) continue;
      const vc = center(v);
      const d = Math.hypot(vc.x - sc.x, vc.y - sc.y);
      if (d > ab.range || !los(sc.x, sc.y, vc.x, vc.y)) continue;
      let da = Math.abs(Math.atan2(vc.y - sc.y, vc.x - sc.x) - s.aim);
      while (da > Math.PI) da -= Math.PI * 2;
      if (d > 65 && Math.abs(da) > 0.95) continue;
      struck = true;
      v.dazzleT = Math.max(v.dazzleT || 0, ab.dazzle);
      hurt(v, 14, s, 'warhorn', { kx: ((vc.x - sc.x) / (d || 1)) * 180, ky: -70 });
      sparks(vc.x, vc.y, 7, '#ffe885', 200);
    }
    if (struck) s.fuel = Math.min(s.maxFuel || 100, s.fuel + ab.fuelGain);
    particle({ type: 'ring', x: sc.x, y: sc.y, vx: 0, vy: 0, life: 0.3, size: ab.range * 0.55, color: '#ffd966', g: 0 });
    Snd.play('warhorn', s === G.player ? 0.95 : volAt(sc.x, sc.y) * 0.7, sc.x);
    return true;
  }
  if (ab.id === 'bulwark') {
    s.bulwarkT = ab.dur;
    s.bulwarkHit.clear();
    particle({ type: 'ring', x: s.x + s.w / 2, y: s.y + s.h / 2, vx: 0, vy: 0, life: 0.28, size: 42, color: '#de9644', g: 0 });
    sparks(s.x + s.w / 2, s.y + s.h / 2, 8, '#ffd27a', 180);
    Snd.play('bulwark', s === G.player ? 0.9 : volAt(s.x, s.y) * 0.6, s.x);
    return true;
  }
  return false;
}

export function landVaultSlam(s) {
  if (!s.slamming || s.slamHit) return;
  s.slamming = false;
  s.slamHit = true;
  const h = HEROES[s.hero] || HEROES.langur;
  const ab = h.ability;
  const cx = s.x + s.w / 2;
  const cy = s.y + s.h - 4;
  for (const v of G.soldiers) {
    if (!v.alive || v === s || !isEnemy(s, v)) continue;
    const vc = center(v);
    const d = Math.hypot(vc.x - cx, vc.y - cy);
    if (d > ab.radius || !los(cx, cy - 8, vc.x, vc.y)) continue;
    const nx = (vc.x - cx) / (d || 1);
    const f = 1 - (d / ab.radius) * 0.45;
    hurt(v, ab.dmg * f, s, 'slam', { kx: nx * 320, ky: -ab.pop });
  }
  particle({ type: 'ring', x: cx, y: cy, vx: 0, vy: 0, life: 0.26, size: ab.radius * 0.72, color: '#ffd25a', g: 0 });
  sparks(cx, cy, 12, '#ffe278', 300);
  smoke(cx, cy, 4, 8, 'rgba(200,180,140,');
  shakeAt(cx, cy, 7);
  Snd.play('slam', s === G.player ? 0.95 : volAt(cx, cy) * 0.65, cx);
}

export function weaponLabel(key) {
  if (key === 'melee') return 'Melee';
  if (key === 'slam') return 'Vault Slam';
  if (key === 'pounce') return 'Pounce Dash';
  if (key === 'stampede') return 'Tusk Stampede';
  if (key === 'swoop') return 'Cinder Swoop';
  if (key === 'snare') return 'Pincer Snare';
  if (key === 'venom') return 'Venom';
  if (key === 'warhorn') return 'War-Horn';
  if (key === 'bulwark') return 'Bulwark Bash';
  if (key === 'fall') return 'Fell';
  if (key === 'burn') return 'Burn';
  if (key === 'toxic') return 'Sludge';
  if (NADES[key]) return NADES[key].name;
  if (WEAPONS[key]) return WEAPONS[key].name;
  return String(key);
}

export function kill(v, a, key, head) {
  v.alive = false;
  v.hp = 0;
  v.deaths++;
  v.streak = 0;
  v.jetting = false;
  v.burnT = 0;
  const realKill = a && a !== v;
  if (realKill) {
    a.kills++;
    a.streak++;
    a.bestStreak = Math.max(a.bestStreak, a.streak);
    if (a.alive && a.pounceKillT > 0 && a.hero === 'tiger') {
      const h = HEROES.tiger;
      a.abilityCD = Math.max(0, (a.abilityCD || 0) - h.ability.cd * h.ability.refund);
      a.pounceKillT = 0;
    }
    if (G.mode === 'tdm') G.teamScore[a.team]++;
    if (G.mode === 'surv' && a === G.player) G.score += head ? 150 : 100;
  } else if (G.mode === 'ffa') {
    v.kills = Math.max(0, v.kills - 1);
  }
  G.feed.push({ aid: a ? a.id : 0, vid: v.id, a: realKill ? a.name : null, ac: realKill ? a.color : null, v: v.name, vc: v.color, w: key === 'fall' && v.fellInto ? `Fell into ${v.fellInto}` : weaponLabel(key), k: key, head, t: 6 });
  if (G.feed.length > 6) G.feed.shift();

  const pw = v.weapons[0];
  if (pw && !v.dummy && pw.key !== 'pistol' && (pw.mag > 0 || pw.res !== 0)) {
    G.drops.push({ key: pw.key, mag: pw.mag, res: pw.res, x: v.x + v.w / 2, y: v.y + 12, vx: v.vx * 0.3 + rand(-60, 60), vy: -220, life: 20 });
  }
  G.corpses.push({ x: v.x + v.w / 2, y: v.y + v.h / 2, vx: v.vx * 0.5 + rand(-80, 80), vy: -260, rot: 0, vr: rand(-7, 7), color: v.color, t: 4 });
  debris(v.x + v.w / 2, v.y + v.h / 2, v.color);
  Snd.play('death', v === G.player ? 1 : volAt(v.x, v.y) * 0.7, v.x);

  if (v === G.player) {
    G.killer = realKill ? a : null;
    cam.zoom = false;
  }
  if (realKill && a === G.player) announceKill(a, head, true);
  if (adaptOn()) {
    if (v === G.player) G.adapt = Math.max(ADAPT.min, (G.adapt || 0) + ADAPT.onDeath);
    else if (realKill && a === G.player) G.adapt = Math.min(ADAPT.max, (G.adapt || 0) + ADAPT.onKill);
  }
  v.respawnT = MATCH.respawn;
  if (G.hooks.onKill) G.hooks.onKill(v, a);
}

const MULTI = [null, null, 'DOUBLE KILL', 'TRIPLE KILL', 'QUAD KILL', 'UNSTOPPABLE'];

// Kill confirm for the local player: sound, buzz, on-screen callout and a spoken line.
export function announceKill(a, head, streaks = false) {
  a.multi = G.time - (a.lastKillT ?? -9) < 4 ? (a.multi || 0) + 1 : 1;
  a.lastKillT = G.time;
  Snd.sample('kill', 1);
  if (G.hooks.buzz) G.hooks.buzz('medium', 0);
  let text = 'NICE SHOT';
  let color = '#7dff9a';
  if (a.multi >= 2) { text = MULTI[Math.min(a.multi, 5)]; color = '#ffd25a'; }
  else if (head) { text = 'HEADSHOT'; color = '#ff6b5a'; }
  message(text, color, 1.3, a.multi >= 2 ? 30 : 26);
  Snd.say(text.toLowerCase());
  if (streaks && a.streak === 5) message('5 KILL STREAK', '#7fd3ff', 1.8, 26);
  if (streaks && a.streak === 10) message('10 KILL STREAK', '#7fd3ff', 1.8, 26);
}

export function explode(x, y, owner, key, direct = null) {
  const W = key === 'rocket' || key === 'mortar' ? WEAPONS[key] : null;
  const N = W ? { r: W.splash, dmg: W.dmg * (owner && owner.bot && W.botMult ? W.botMult : 1), direct: W.direct || 1 } : NADES[key];
  for (const s of G.soldiers) {
    if (!s.alive) continue;
    const c = center(s);
    const d = Math.hypot(c.x - x, c.y - y);
    const rr = N.r + 12;
    if (d > rr) continue;
    if (s !== direct && !los(x, y, c.x, c.y) && !los(x, y, c.x, s.y + 4)) continue;
    // a player's rocket that lands square on someone is a kill, as in classic arena shooters
    const f = s === direct ? (key === 'rocket' && (!owner || !owner.bot) ? N.direct : key === 'mortar' ? N.direct : 1) : 1 - (d / rr) * 0.65;
    const nx = (c.x - x) / (d || 1);
    const ny = (c.y - y) / (d || 1);
    hurt(s, N.dmg * f, owner, key, { kx: nx * 420 * f, ky: ny * 420 * f - 160 * f, hx: x });
  }
  for (const n of G.nades) {
    if (n.type === 'prox' && !n.tripped && Math.hypot(n.x - x, n.y - y) < N.r) { n.tripped = true; n.trig = 0.15; }
  }
  for (const dr of G.drops) {
    const d = Math.hypot(dr.x - x, dr.y - y);
    if (d < N.r) { dr.vx += (dr.x - x) * 3; dr.vy -= 250; }
  }
  explosionFx(x, y, N.r, key);
  shakeAt(x, y, 9);
  if (G.hooks.buzz && Math.hypot(x - cam.x, y - cam.y) < 500) G.hooks.buzz('heavy', 0);
  Snd.play('boom', volAt(x, y), x);
}

export function melee(s) {
  if (s.meleeCD > 0) return;
  s.meleeCD = MELEE.cooldown;
  s.meleeAnim = MELEE.anim;
  s.spawnProt = 0;
  const sh = shoulder(s);
  const dir = Math.cos(s.aim) >= 0 ? 1 : -1;
  // the punch throws the whole body forward
  s.vx = dir * Math.max(MELEE.lunge, s.vx * dir);
  if (!s.onGround) s.vy *= 0.4;
  s.dashT = MELEE.dash;
  // the nearest enemy in front, within arm's reach, takes the hit
  let target = null;
  let best = Infinity;
  for (const v of G.soldiers) {
    if (!v.alive || v === s || !isEnemy(s, v) || v.spawnProt > 0) continue;
    const c = center(v);
    const dx = (c.x - sh.x) * dir;
    const dy = Math.abs(c.y - sh.y);
    // the lunge carries the fist further, so the reach covers the dash too
    if (dx < -10 || dx > MELEE.reach + MELEE.lunge * MELEE.dash || dy > MELEE.height) continue;
    const d = Math.hypot(dx, dy);
    if (d < best) { best = d; target = v; }
  }
  if (target) {
    const v = target;
    const c = center(v);
    // full power: one punch is a kill, and the body flies off the fist
    v.vx = dir * 620;
    v.vy = Math.min(v.vy, -300);
    hurt(v, v.hp + 1000, s, 'melee', {});
    // small impact ring where the fist lands, no muzzle-like flash
    particle({ type: 'ring', x: c.x - dir * 8, y: c.y - 6, vx: 0, vy: 0, life: 0.16, size: 22, color: '#ffffff', g: 0 });
    if (s === G.player || v === G.player) G.hitStop = 0.09;
    shakeAt(c.x, c.y, 7);
    if (G.hooks.buzz && (s === G.player || v === G.player)) G.hooks.buzz('heavy', 0);
    Snd.play('punch', s === G.player ? 1 : volAt(s.x, s.y) * 0.7, s.x);
  }
  for (const d of G.drops) {
    if (Math.abs(d.x - (sh.x + dir * 24)) < 40 && Math.abs(d.y - sh.y) < 40) { d.vx = dir * 420; d.vy = -220; }
  }
  Snd.play('melee', s === G.player ? 0.5 : volAt(s.x, s.y) * 0.3, s.x);
  Snd.sample('melee', s === G.player ? 0.9 : volAt(s.x, s.y) * 0.5);
}

// Where and how fast a grenade leaves the hand (also used to draw the aiming arc).
export function nadeLaunch(s, type) {
  const sh = shoulder(s);
  let a = s.aim;
  if (s.bot) a += Math.cos(a) >= 0 ? -0.25 : 0.25;
  const sp = type === 'prox' ? 520 : 640;
  return { x: sh.x, y: sh.y, vx: Math.cos(a) * sp + s.vx * 0.4, vy: Math.sin(a) * sp + s.vy * 0.4 };
}

// The grenade type a throw would use right now (falls back to any type still carried).
export function nadeToThrow(s) {
  if (s.nades[s.nadeType] > 0) return s.nadeType;
  return NADE_TYPES.find((t) => s.nades[t] > 0) || null;
}

export function throwNade(s) {
  if (s.nadeCD > 0) return;
  let type = s.nadeType;
  if (s.nades[type] <= 0) {
    type = NADE_TYPES.find((t) => s.nades[t] > 0);
    if (!type) {
      if (s === G.player) Snd.play('click', 0.7);
      return;
    }
  }
  s.nades[type]--;
  s.nadeCD = 0.8;
  s.spawnProt = 0;
  const v0 = nadeLaunch(s, type);
  G.nades.push({
    x: v0.x, y: v0.y,
    vx: v0.vx, vy: v0.vy,
    type, owner: s, fuse: NADES[type].fuse || 0, life: NADES.prox.life,
    stuck: false, arm: NADES.prox.arm, tripped: false, trig: 0, spin: 0,
  });
  Snd.play('throw', s === G.player ? 0.8 : volAt(s.x, s.y) * 0.5, s.x);
}

// Rockets that hit a wall close to where they were fired bounce off it instead of
// blowing up in the shooter's face; further out they explode on contact as before.
const ROCKET_BOUNCE_RANGE = 240;
const ROCKET_BOUNCES = 2;
function wallNormal(x, y) {
  let nx = 0;
  let ny = 0;
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    if (pointInSolid(x + Math.cos(a) * 9, y + Math.sin(a) * 9)) { nx -= Math.cos(a); ny -= Math.sin(a); }
  }
  const l = Math.hypot(nx, ny);
  return l ? [nx / l, ny / l] : null;
}

export function updateBullets(dt) {
  const B = G.bullets;
  for (let i = B.length - 1; i >= 0; i--) {
    const b = B[i];
    b.life -= dt;
    if (b.grav) b.vy += b.grav * dt;
    if (b.kind === 'flame') {
      b.vy -= 160 * dt;
      b.vx *= 1 - 1.5 * dt;
      b.vy *= 1 - 1.5 * dt;
    }
    if (b.kind === 'chakra') {
      if (!b.returning && b.dist >= b.range * 0.5) {
        b.returning = true;
        b.hitIds && b.hitIds.clear();
        b.vx = -b.vx;
        b.vy = -b.vy;
      } else if (b.returning && b.owner && b.owner.alive) {
        const oc = center(b.owner);
        const dxo = oc.x - b.x;
        const dyo = oc.y - b.y;
        const distO = Math.hypot(dxo, dyo);
        if (distO < 22) {
          sparks(oc.x, oc.y, 4, '#ffe278', 120);
          B.splice(i, 1);
          continue;
        }
        const spC = Math.hypot(b.vx, b.vy) || WEAPONS.chakra.speed;
        b.vx = (dxo / distO) * spC;
        b.vy = (dyo / distO) * spC;
      }
    }
    if (b.life <= 0 || b.dist >= b.range) {
      if (b.kind === 'rocket' || b.kind === 'mortar') explode(b.x, b.y, b.owner, b.kind);
      else if (b.kind === 'b' && b.dist >= b.range) sparks(b.x, b.y, 2, '#d8d2c0', 60);
      else if (['chakra', 'gada', 'trishul', 'katar', 'warbow'].includes(b.kind) && b.dist >= b.range) sparks(b.x, b.y, 4, '#ffd866', 100);
      B.splice(i, 1);
      continue;
    }
    let dx = b.vx * dt;
    let dy = b.vy * dt;
    const step = Math.hypot(dx, dy);
    if (b.dist + step > b.range && step > 0) {
      const k = (b.range - b.dist) / step;
      dx *= k;
      dy *= k;
    }
    b.dist += Math.hypot(dx, dy) + 1e-6;
    let tHit = rayWall(b.x, b.y, dx, dy);
    let hitS = null;
    for (const s of G.soldiers) {
      if (!s.alive || s === b.owner || !isEnemy(b.owner, s)) continue;
      if (b.hitIds && b.hitIds.has(s.id)) continue;
      const t = segRect(b.x, b.y, dx, dy, s.x, s.y, s.w, s.h);
      if (t >= 0 && t < tHit) { tHit = t; hitS = s; }
    }
    if (tHit < 1) {
      const hx = b.x + dx * tHit;
      const hy = b.y + dy * tHit;
      const sp = Math.hypot(b.vx, b.vy) || 1;
      const bx = hx - (b.vx / sp) * 4;
      const by = hy - (b.vy / sp) * 4;
      if (hitS) {
        if (b.kind === 'rocket' || b.kind === 'mortar') explode(bx, by, b.owner, b.kind, hitS);
        else {
          const d = WEAPONS[b.key];
          const vh = hitS.hero ? HEROES[hitS.hero] : null;
          const flame = b.kind === 'flame';
          const head = !flame && hy < hitS.y + BODY.HEAD;
          if (flame && !(vh && vh.passive && vh.passive.burnImmune)) {
            hitS.burnT = Math.max(hitS.burnT || 0, d.burn || 1.6);
            hitS.burnBy = b.owner;
          }
          if (b.kind === 'stinger' && !(vh && vh.passive && vh.passive.gasImmune)) {
            hitS.venomT = Math.max(hitS.venomT || 0, d.poisonDur || 2.5);
            hitS.venomBy = b.owner;
          }
          if (b.owner) b.owner.hits++;
          let raw = b.dmg;
          if (b.kind === 'katar' && d.closeDmg && b.dist <= (d.closeRange || 150)) raw *= d.closeDmg / d.dmg;
          else if (b.kind === 'horncannon' && d.falloffAt && b.dist > d.falloffAt) raw *= d.falloffMult || 0.8;
          const kb = b.kind === 'trishul' ? 0.06 : b.kind === 'horncannon' ? 0.07 : b.kind === 'chakra' || b.kind === 'warbow' ? 0.035 : b.kind === 'gada' ? 0.14 : 0.025;
          hurt(hitS, raw * (head ? d.headMult || 1.5 : 1), b.owner, b.key, { head, silent: flame, kx: b.vx * kb, ky: b.kind === 'trishul' ? -45 : 0, hx: b.x });
          if (!flame) sparks(hx, hy, ['chakra', 'gada', 'katar'].includes(b.kind) ? 7 : 4, b.kind === 'trishul' ? '#b8f0ff' : b.kind === 'stinger' ? '#7cff4a' : '#ffd866', 200);
          if (b.kind === 'chakra' || b.kind === 'gada') {
            b.hitIds.add(hitS.id);
            b.x = hx; b.y = hy;
            continue;
          }
        }
      } else if (b.kind === 'chakra') {
        const n = (b.bounces || 0) < 1 ? wallNormal(hx, hy) : null;
        if (n) {
          const dot = b.vx * n[0] + b.vy * n[1];
          b.vx = b.vx - 2 * dot * n[0];
          b.vy = b.vy - 2 * dot * n[1];
          b.x = bx + n[0] * 3;
          b.y = by + n[1] * 3;
          b.bounces = (b.bounces || 0) + 1;
          b.hitIds && b.hitIds.clear();
          b.mx = null; b.my = null;
          sparks(hx, hy, 6, '#ffd25a', 180);
          Snd.play('bounce', volAt(hx, hy), hx);
          continue;
        }
        if (!b.returning) {
          b.returning = true;
          b.hitIds && b.hitIds.clear();
          b.vx = -b.vx;
          b.vy = -b.vy;
          b.x = bx; b.y = by;
          sparks(hx, hy, 5, '#ffd25a', 160);
          continue;
        }
      } else if (b.kind === 'rocket') {
        const n = b.dist < ROCKET_BOUNCE_RANGE && (b.bounces || 0) < ROCKET_BOUNCES ? wallNormal(hx, hy) : null;
        if (n) {
          const dot = b.vx * n[0] + b.vy * n[1];
          b.vx = (b.vx - 2 * dot * n[0]) * 0.75;
          b.vy = (b.vy - 2 * dot * n[1]) * 0.75;
          b.x = bx + n[0] * 3;
          b.y = by + n[1] * 3;
          b.bounces = (b.bounces || 0) + 1;
          b.mx = null; // drawn where it really is from now on
          b.my = null;
          sparks(hx, hy, 8, '#ffd27a', 260);
          Snd.play('bounce', volAt(hx, hy), hx);
          continue;
        }
        explode(bx, by, b.owner, 'rocket');
      } else if (b.kind === 'mortar') {
        explode(bx, by, b.owner, 'mortar');
      } else if (b.kind === 'flame') smoke(bx, by, 1, 6);
      else { const sp2 = Math.hypot(b.vx, b.vy) || 1; impact(bx, by, -b.vx / sp2, -b.vy / sp2); decal(hx, hy, 'hole', b.key === 'sniper' ? 4 : 2.6); }
      B.splice(i, 1);
      continue;
    }
    b.x += dx;
    b.y += dy;
    const P = G.player;
    if (!b.whiz && b.kind === 'b' && P && P.alive && b.owner !== P) {
      const px = P.x + P.w / 2;
      const py = P.y + P.h / 2;
      if (Math.abs(b.x - px) < 70 && Math.abs(b.y - py) < 60) { b.whiz = true; Snd.play('whiz', 0.7, b.x); }
    }
    const pastMuzzle = b.mx == null || (b.x - b.mx) * b.vx + (b.y - b.my) * b.vy > 0;
    if (b.kind === 'rocket' && pastMuzzle && Math.random() < 0.7) smoke(b.x, b.y, 1, 6, 'rgba(200,200,200,');
  }
}

export function updateNades(dt) {
  const N = G.nades;
  for (let i = N.length - 1; i >= 0; i--) {
    const n = N[i];
    if (!n.stuck) {
      const before = Math.hypot(n.vx, n.vy);
      const hit = boxPhys(n, 8, 8, dt, 0.45, 0.4, 0.75, 0.85);
      n.spin += n.vx * dt * 0.1;
      if (hit) {
        if (n.type === 'prox') {
          n.stuck = true;
          n.vx = 0;
          n.vy = 0;
          Snd.play('bounce', volAt(n.x, n.y) * 0.6, n.x);
        } else if (before > 150) Snd.play('bounce', volAt(n.x, n.y) * 0.5, n.x);
      }
      if (n.onGround) n.vx *= 1 - 3 * dt;
    }
    let boom = false;
    if (n.type === 'frag') {
      n.fuse -= dt;
      if (n.fuse <= 0) boom = true;
    } else if (n.type === 'gas') {
      n.fuse -= dt;
      if (n.fuse <= 0) {
        G.clouds.push({ x: n.x, y: n.y, r: NADES.gas.r, t: NADES.gas.dur, max: NADES.gas.dur, owner: n.owner });
        gasBurstFx(n.x, n.y, NADES.gas.r);
        Snd.play('gas', volAt(n.x, n.y));
        N.splice(i, 1);
        continue;
      }
    } else {
      n.life -= dt;
      if (n.stuck && !n.tripped) {
        n.arm -= dt;
        if (n.arm <= 0) {
          for (const s of G.soldiers) {
            if (!s.alive || !isEnemy(n.owner, s)) continue;
            const c = center(s);
            if (Math.hypot(c.x - n.x, c.y - n.y) < NADES.prox.trigger) {
              n.tripped = true;
              n.trig = 0.3;
              Snd.play('beep', volAt(n.x, n.y));
              break;
            }
          }
        }
      }
      if (n.tripped) {
        n.trig -= dt;
        if (n.trig <= 0) boom = true;
      }
      if (n.life <= 0) boom = true;
    }
    if (boom) {
      N.splice(i, 1);
      explode(n.x, n.y - 2, n.owner, n.type);
    }
  }

  const C = G.clouds;
  for (let i = C.length - 1; i >= 0; i--) {
    const c = C[i];
    c.t -= dt;
    if (c.t <= 0) { C.splice(i, 1); continue; }
    for (const s of G.soldiers) {
      if (!s.alive) continue;
      const cc = center(s);
      if (Math.hypot(cc.x - c.x, cc.y - c.y) < c.r) hurt(s, (c.dps || NADES.gas.dps) * dt, c.owner, 'gas', { silent: true });
    }
    if (Math.random() < 0.5) {
      particle({ type: 'smoke', x: c.x + rand(-c.r, c.r) * 0.7, y: c.y + rand(-c.r, c.r) * 0.5, vx: rand(-15, 15), vy: rand(-20, 5), life: 1.2, size: 18, color: 'rgba(150,200,80,', g: 0 });
    }
  }
}

export function updateTraps(dt) {
  const T = G.traps;
  for (let i = T.length - 1; i >= 0; i--) {
    const tr = T[i];
    tr.life -= dt;
    if (tr.life <= 0) { T.splice(i, 1); continue; }
    if (!tr.grounded) {
      tr.vy += PHYS.GRAV * dt;
      const dy = tr.vy * dt;
      const hit = rayWall(tr.x, tr.y, 0, dy + 2);
      if (hit < 1) {
        tr.y += (dy + 2) * hit - 2;
        tr.vy = 0;
        tr.grounded = true;
      } else {
        tr.y += dy;
        if (tr.y > G.map.h + 100) { T.splice(i, 1); continue; }
      }
    }
    if (tr.arm > 0) { tr.arm -= dt; continue; }
    let triggered = false;
    for (const s of G.soldiers) {
      if (!s.alive || !isEnemy(tr.owner, s)) continue;
      const sh = s.hero ? HEROES[s.hero] : null;
      const c = center(s);
      const rad = sh && sh.passive && sh.passive.id === 'juggernaut' ? sh.passive.snareRange : tr.ab.trigger;
      if (Math.hypot(c.x - tr.x, c.y - tr.y) > rad) continue;
      if (sh && sh.passive && sh.passive.id === 'juggernaut') {
        hurt(s, 14, tr.owner, 'snare', { hx: tr.x });
        sparks(tr.x, tr.y - 4, 8, '#e6aa3e', 200);
      } else {
        s.slowT = Math.max(s.slowT || 0, tr.ab.slowDur);
        hurt(s, 16, tr.owner, 'snare', { kx: 0, ky: -40, hx: tr.x });
        G.clouds.push({ x: tr.x, y: tr.y - 12, r: tr.ab.r, t: tr.ab.dur, max: tr.ab.dur, owner: tr.owner, dps: tr.ab.dps });
        gasBurstFx(tr.x, tr.y - 12, tr.ab.r);
        Snd.play('gas', volAt(tr.x, tr.y), tr.x);
      }
      triggered = true;
      break;
    }
    if (triggered) T.splice(i, 1);
  }
}

export function nearWeapon(s) {
  const cx = s.x + s.w / 2;
  const cy = s.y + s.h / 2;
  let best = null;
  let bd = 44;
  for (const sp of G.spots) {
    if (sp.kind !== 'weapon' || !sp.active) continue;
    const d = Math.hypot(sp.x - cx, sp.y - 14 - cy);
    if (d < bd) { bd = d; best = sp; }
  }
  for (const dr of G.drops) {
    const d = Math.hypot(dr.x - cx, dr.y - cy);
    if (d < bd) { bd = d; best = dr; }
  }
  return best;
}

export function takeWeapon(s, it) {
  const isSpot = !!it.kind;
  const key = it.key;
  const def = WEAPONS[key];
  const mag = isSpot ? def.mag : it.mag;
  const res = isSpot ? def.reserve : it.res;
  const same = s.weapons.findIndex((w) => w && w.key === key);
  let added = 0;
  if (same >= 0) {
    const w = s.weapons[same];
    if (w.res >= 0) { const before = w.res; w.res = Math.min(w.res + mag + Math.max(0, res), def.reserve * 2); added = w.res - before; }
  } else {
    const slot = s.weapons[0] == null ? 0 : s.weapons[1] == null ? 1 : s.cur;
    const old = s.weapons[slot];
    if (old) {
      G.drops.push({ key: old.key, mag: old.mag, res: old.res, x: s.x + s.w / 2, y: s.y + 12, vx: -s.facing * 90, vy: -180, life: 20 });
    }
    s.weapons[slot] = { key, mag, res };
    s.cur = slot;
    s.reloadT = 0;
  }
  if (isSpot) {
    it.active = false;
    it.timer = it.respawn;
  } else {
    const i = G.drops.indexOf(it);
    if (i >= 0) G.drops.splice(i, 1);
  }
  if (s === G.player) {
    Snd.play('pickup', 0.9);
    message(same >= 0 ? `+${added} ${def.name.toUpperCase()} AMMO` : def.name.toUpperCase(), same >= 0 ? '#ffe08a' : '#bfe9ff', 0.9, 20);
  }
}

function needsAmmo(s) {
  for (const w of s.weapons) if (w && w.res >= 0 && w.res < WEAPONS[w.key].reserve) return true;
  for (const t of NADE_TYPES) if (s.nades[t] < NADES[t].max) return true;
  return false;
}

export function handlePickups(s) {
  const cx = s.x + s.w / 2;
  const cy = s.y + s.h / 2;
  for (const sp of G.spots) {
    if (!sp.active || sp.kind === 'weapon') continue;
    if (Math.abs(sp.x - cx) > 26 || Math.abs(sp.y - 14 - cy) > 34) continue;
    if (sp.kind === 'health' && s.hp < s.maxHp) {
      const heal = Math.round(s.maxHp * 0.5);
      s.hp = Math.min(s.maxHp, s.hp + heal);
      s.burnT = 0;
      sp.active = false;
      sp.timer = sp.respawn;
      if (s === G.player) { Snd.play('health', 0.9); message(`+${heal} HP`, '#7dff9a', 0.9, 20); }
    } else if (sp.kind === 'ammo' && needsAmmo(s)) {
      for (const w of s.weapons) if (w && w.res >= 0) w.res = Math.max(w.res, WEAPONS[w.key].reserve);
      if (!s.bot) for (const t of NADE_TYPES) s.nades[t] = Math.min(NADES[t].max, s.nades[t] + 1);
      sp.active = false;
      sp.timer = sp.respawn;
      if (s === G.player) { Snd.play('pickup', 0.9); message('AMMO', '#ffe08a', 0.9, 20); }
    }
  }
  const it = nearWeapon(s);
  if (s === G.player) G.pickPrompt = it;
  if (!it) return;
  // the same gun you already carry: take its bullets straight away (no swap prompt)
  const same = s.weapons.find((w) => w && w.key === it.key);
  if (same) {
    if (s === G.player) G.pickPrompt = null;
    // only when there is room for more bullets; with full ammo the gun stays where it is
    if (same.res >= 0 && same.res < WEAPONS[it.key].reserve * 2) takeWeapon(s, it);
    return;
  }
  // bots keep the gun they spawned with
  if (s.bot) return;
  if (s.weapons[0] == null || s.weapons[1] == null) {
    if (!s.weapons.some((w) => w && w.key === it.key)) { takeWeapon(s, it); return; }
  }
  if (s.in.pick) {
    s.in.pick = false;
    takeWeapon(s, it);
  }
}

export function updateItems(dt) {
  for (const sp of G.spots) {
    if (!sp.active) {
      sp.timer -= dt;
      if (sp.timer <= 0) sp.active = true;
    }
  }
  const D = G.drops;
  for (let i = D.length - 1; i >= 0; i--) {
    const d = D[i];
    d.life -= dt;
    if (d.life <= 0 || d.y > G.map.h + 100) { D.splice(i, 1); continue; }
    boxPhys(d, 16, 8, dt, 0.3, 0.25, 0.6);
    if (d.onGround) d.vx *= 1 - 4 * dt;
  }
  const C = G.corpses;
  for (let i = C.length - 1; i >= 0; i--) {
    const c = C[i];
    c.t -= dt;
    if (c.t <= 0) { C.splice(i, 1); continue; }
    boxPhys(c, 18, 18, dt, 0.3, 0.3, 0.6);
    if (c.onGround) { c.vx *= 1 - 5 * dt; c.vr *= 1 - 6 * dt; }
    c.rot += c.vr * dt;
  }
}
