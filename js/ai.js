import { G } from './state.js';
import { SKILL, WEAPONS, BOT_PACE } from './config.js';
import { rand, clamp, angDiff, pick } from './util.js';
import { los } from './physics.js';
import { isEnemy, center, curW } from './combat.js';


// Navigation over natural terrain, computed a few times per second and cached on the bot.
function clearColumn(x, y0, y1) {
  return los(x, y0, x, y1);
}

// Nearest x (scanning outward) from which the bot can rise straight up toward goal height.
function findOpening(b, gy, gx) {
  const c = center(b);
  const head = b.y - 4;
  const order = gx < c.x ? [-1, 1] : [1, -1];
  for (let k = 0; k <= 18; k++) {
    for (const dir of order) {
      const x = c.x + dir * k * 32;
      if (x < 20 || x > G.map.w - 20) continue;
      if (clearColumn(x, head, gy) && los(c.x, b.y + 10, x, b.y + 10)) return x;
      if (k === 0) break;
    }
  }
  return null;
}

// Nearest edge to drop off toward a lower goal.
function findDrop(b, gx) {
  const c = center(b);
  const feet = b.y + b.h;
  const order = gx < c.x ? [-1, 1] : [1, -1];
  for (let k = 1; k <= 16; k++) {
    for (const dir of order) {
      const x = c.x + dir * k * 28;
      if (x < 20 || x > G.map.w - 20) continue;
      if (clearColumn(x, feet - 20, feet + 70)) return x + dir * 14;
    }
  }
  return null;
}

function planRoute(b, A, gx, gy) {
  const c = center(b);
  const dy = gy - c.y;
  if (dy < -60) {
    if (clearColumn(c.x, b.y - 4, gy)) return { tx: gx, jet: true };
    const ox = findOpening(b, gy, gx);
    return ox == null ? { tx: gx, jet: true } : { tx: ox, jet: 'near' };
  }
  if (dy > 80 && b.onGround) {
    if (!clearColumn(c.x, b.y + b.h + 2, gy)) {
      const dx = findDrop(b, gx);
      if (dx != null) return { tx: dx, jet: false };
    }
  }
  return { tx: gx, jet: dy < -30 && Math.abs(gx - c.x) < 220 };
}

function setItem(A, it) {
  if (A.item !== it) { A.item = it; A.itemT = 0; }
  A.mode = 'item';
  A.goalX = it.x;
  A.goalY = it.y - 20;
}

function chooseGoal(b, A) {
  const c = center(b);
  // Low health: go for an active health pack.
  if (b.hp < b.maxHp * 0.4) {
    let best = null;
    let bd = 1300;
    for (const sp of G.spots) {
      if (sp.kind !== 'health' || !sp.active || sp === A.ignore) continue;
      const d = Math.hypot(sp.x - c.x, sp.y - c.y);
      if (d < bd) { bd = d; best = sp; }
    }
    if (best) { setItem(A, best); return; }
  }
  // Weak weapon: grab something better nearby.
  const p = b.weapons[0];
  const rank = p ? WEAPONS[p.key].rank : -1;
  const empty = p && p.mag === 0 && p.res === 0;
  if (rank <= 2 || empty) {
    let best = null;
    let bd = 900;
    for (const sp of G.spots) {
      if (sp.kind !== 'weapon' || !sp.active || sp === A.ignore || WEAPONS[sp.key].rank <= rank || WEAPONS[sp.key].rank > (b.gunCap ?? 9)) continue;
      const d = Math.hypot(sp.x - c.x, sp.y - c.y);
      if (d < bd) { bd = d; best = sp; }
    }
    for (const dr of G.drops) {
      if (dr === A.ignore || WEAPONS[dr.key].rank <= rank || WEAPONS[dr.key].rank > (b.gunCap ?? 9)) continue;
      const d = Math.hypot(dr.x - c.x, dr.y - c.y);
      if (d < bd) { bd = d; best = dr; }
    }
    if (best && !(A.target && A.vis && Math.hypot(A.target.x - b.x, A.target.y - b.y) < 350)) {
      setItem(A, best);
      return;
    }
  }
  if (A.target) {
    A.mode = 'hunt';
    A.goalX = A.target.x + A.target.w / 2;
    A.goalY = A.target.y + A.target.h / 2;
    return;
  }
  A.mode = 'wander';
  if (A.wanderT <= 0 || Math.abs(A.goalX - c.x) < 40) {
    const sp = pick(G.map.spawns);
    A.goalX = sp.x;
    A.goalY = sp.y - 20;
    A.wanderT = rand(4, 8);
  }
}

export function botThink(b, dt) {
  const A = b.ai;
  const I = b.in;
  const sk = SKILL[clamp(b.skill, 0, 2)];
  const c = center(b);
  A.t -= dt;
  A.strafeT -= dt;
  A.dodgeT -= dt;
  A.wanderT -= dt;
  A.sideT -= dt;
  A.ignoreT = (A.ignoreT || 0) - dt;
  if (A.ignoreT <= 0) A.ignore = null;
  if (A.mode === 'item') {
    A.itemT = (A.itemT || 0) + dt;
    if (A.itemT > 7) { A.ignore = A.item; A.ignoreT = 12; A.item = null; A.itemT = 0; A.t = 0; }
  }

  if (A.t <= 0) {
    A.t = rand(0.12, 0.25);
    let best = null;
    let bs = 1e9;
    let vis = false;
    for (const e of G.soldiers) {
      if (!e.alive || !isEnemy(b, e)) continue;
      const ec = center(e);
      const d = Math.hypot(ec.x - c.x, ec.y - c.y);
      const v = d < 1300 && los(c.x, c.y - 6, ec.x, ec.y - 6);
      const score = d * (v ? 1 : 2.2) + (e.spawnProt > 0 ? 400 : 0);
      if (score < bs) { bs = score; best = e; vis = v; }
    }
    if (vis) {
      if (A.seeSince < 0 || A.lastT !== best) A.seeSince = G.time;
    } else A.seeSince = -1;
    A.lastT = best;
    A.target = best;
    A.vis = vis;
    chooseGoal(b, A);
    A.route = planRoute(b, A, A.goalX, A.goalY);
  }

  const w = curW(b);
  const def = w ? WEAPONS[w.key] : WEAPONS.pistol;
  let mx = 0;
  let jet = false;
  const T = A.target;
  const engaging = T && T.alive && A.vis && A.mode !== 'item';

  if (engaging) {
    const dx = T.x - b.x;
    const d = Math.abs(dx);
    if (d > def.pref + 90) mx = Math.sign(dx);
    else if (d < def.pref - 90) mx = -Math.sign(dx);
    else {
      if (A.strafeT <= 0) { A.strafeDir = Math.random() < 0.5 ? -1 : 1; A.strafeT = rand(0.5, 1.4) / BOT_PACE; }
      mx = A.strafeDir * 0.8;
    }
    // climb to fight a target that is above or flying: hold roughly its height,
    // with a gap so the bot does not bob on the threshold
    const above = b.y - T.y;
    if (above > 90 || (!T.onGround && above > 30)) A.climb = true;
    else if (above < -10) A.climb = false;
    if (A.climb) jet = true;
    if (A.dodgeT > 0) jet = true;
  } else {
    const R = A.route || { tx: A.goalX, jet: false };
    const dxr = R.tx - c.x;
    mx = Math.abs(dxr) > 12 ? Math.sign(dxr) : 0;
    jet = R.jet === 'near' ? Math.abs(dxr) < 26 || (!b.onGround && Math.abs(dxr) < 70) : !!R.jet;
    if (jet && b.hitCeil && A.sideT <= 0) { A.sideT = 1.5; A.sideDir = Math.random() < 0.5 ? -1 : 1; }
    if (A.sideT > 0) mx = A.sideDir;
  }

  // Fuel discipline with hysteresis.
  if (b.fuel < 6) A.fuelLock = true;
  if (A.fuelLock && b.fuel > 95) A.fuelLock = false;
  if (A.fuelLock) jet = false;

  // Stuck detection.
  if (mx !== 0) {
    if (Math.abs(b.x - A.lastX) > 4) { A.lastX = b.x; A.stuckT = 0; }
    else A.stuckT += dt;
    if (b.hitWall === Math.sign(mx) || A.stuckT > 0.6) jet = !A.fuelLock;
    if (A.stuckT > 1.8) { A.sideT = 1.4; A.sideDir = -Math.sign(mx); A.stuckT = 0; }
  } else A.stuckT = 0;

  // climb out of toxic sludge
  for (const hz of G.map.hazards) {
    if (b.x < hz.x + hz.w && b.x + b.w > hz.x && b.y + b.h > hz.y - 4) {
      jet = true;
      if (mx === 0) mx = b.x + b.w / 2 < hz.x + hz.w / 2 ? -1 : 1;
    }
  }
  // pits: never drop in; hop over one ahead, climb out of one below the rim
  for (const [px0, px1, ptop] of G.map.pits || []) {
    const feet = b.y + b.h;
    const over = b.x + b.w > px0 - 4 && b.x < px1 + 4;
    const ahead = c.x + (mx || Math.sign(b.vx)) * 46 + b.vx * 0.25;
    // standing at the edge of a drop: only step off with enough fuel to fly back
    if (b.onGround && !over && ahead > px0 - 4 && ahead < px1 + 4 && feet < ptop + 10) {
      if (b.fuel < 45 || A.fuelLock) mx = 0;
      else jet = true;
    }
    // look ahead by the fall speed, so a bot dropping fast starts braking early enough
    const soon = feet + Math.max(0, b.vy) * 0.5;
    if (soon < ptop - 70) continue;
    if (over || (ahead > px0 - 4 && ahead < px1 + 4)) {
      jet = b.fuel > 0 && (!A.fuelLock || b.vy > 0 || feet > ptop - 30);
      if (over) mx = c.x < (px0 + px1) / 2 ? -1 : 1;
    }
  }
  I.mx = mx;
  I.jet = jet;
  I.crouch = false;

  if (engaging) {
    const tc = center(T);
    const dist = Math.hypot(tc.x - c.x, tc.y - c.y);
    const lead = def.hitscan ? 0 : (dist / (def.speed || 1500)) * 0.35;
    const tx = tc.x + T.vx * lead;
    const ty = tc.y - 4 + T.vy * lead * 0.5;
    A.errT -= dt;
    if (A.errT <= 0) { A.errTarget = rand(-1, 1) * sk.err; A.errT = rand(0.2, 0.5); }
    A.err += (A.errTarget - A.err) * Math.min(1, dt * 4);
    const desired = Math.atan2(ty - (b.y + 15), tx - c.x) + A.err;
    b.aim += clamp(angDiff(b.aim, desired), -sk.turn * BOT_PACE * dt, sk.turn * BOT_PACE * dt);
    const ready = A.seeSince >= 0 && G.time - A.seeSince > sk.react;
    const tooCloseForRocket = def.proj === 'rocket' && dist < 150;
    // fire in bursts with pauses instead of holding the trigger
    A.burstT = (A.burstT ?? sk.burst) - dt;
    if (A.burstT <= -sk.pause) A.burstT = sk.burst * (0.7 + Math.random() * 0.6);
    const inBurst = A.burstT > 0;
    I.fire = ready && inBurst && !tooCloseForRocket && Math.abs(angDiff(b.aim, desired)) < 0.3 && dist < def.range;
    if (ready && b.nadeCD <= 0 && dist > 160 && dist < 480 && Math.random() < sk.nade * dt) I.nade = true;
    if (I.fire && def.proj !== 'flame' && dist < 300 && Math.random() < 0.3 * dt) I.crouch = b.onGround;
  } else {
    I.fire = false;
    const desired = mx > 0 ? 0 : mx < 0 ? Math.PI : b.aim;
    b.aim += clamp(angDiff(b.aim, desired), -4 * dt, 4 * dt);
    if (w && w.mag < def.mag * 0.5 && w.res !== 0 && b.reloadT <= 0) I.reload = true;
  }

  if (G.time - b.lastHurt < 0.15 && A.dodgeT <= 0 && Math.random() < 0.08) A.dodgeT = rand(0.3, 0.7);

  if (w && w.mag === 0 && w.res === 0) {
    const other = b.weapons[1 - b.cur];
    if (other && (other.mag > 0 || other.res !== 0)) I.swap = true;
  }
}
