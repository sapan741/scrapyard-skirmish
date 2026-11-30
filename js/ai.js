import { G } from './state.js';
import { SKILL, WEAPONS } from './config.js';
import { rand, clamp, angDiff, pick } from './util.js';
import { los, overlapSolid } from './physics.js';
import { isEnemy, center, curW } from './combat.js';


function surfaceUnder(b) {
  return overlapSolid(b.x + 2, b.y + b.h, b.w - 4, 3);
}

// Lowest solid sitting directly above the bot, between it and the goal height.
function ceilingAbove(b, goalY) {
  let best = null;
  for (const r of G.solids) {
    const bottom = r.y + r.h;
    if (r.x < b.x + b.w + 4 && r.x + r.w > b.x - 4 && bottom <= b.y + 1 && bottom > goalY && b.y - bottom < 450) {
      if (!best || bottom > best.y + best.h) best = r;
    }
  }
  return best;
}

function pickEdge(r, cx, gx) {
  const left = r.x - 26;
  const right = r.x + r.w + 26;
  if (gx < r.x) return left;
  if (gx > r.x + r.w) return right;
  return Math.abs(left - cx) + Math.abs(left - gx) < Math.abs(right - cx) + Math.abs(right - gx) ? left : right;
}

// Steering toward (gx, gy) using platform edges instead of a full path graph.
function navigate(b, A, gx, gy) {
  const c = center(b);
  const dx = gx - c.x;
  const dy = gy - c.y;
  let mx = Math.abs(dx) > 18 ? Math.sign(dx) : 0;
  let jet = false;
  if (dy < -60) {
    const ceil = ceilingAbove(b, gy);
    if (ceil && ceil.w < G.map.w * 0.9) {
      const ex = pickEdge(ceil, c.x, gx);
      const ed = ex - c.x;
      mx = Math.abs(ed) > 6 ? Math.sign(ed) : 0;
      jet = Math.abs(ed) < 30 || !b.onGround && Math.abs(ed) < 90;
    } else jet = true;
  } else if (dy > 70) {
    const surf = surfaceUnder(b);
    if (surf && surf.w < G.map.w * 0.9 && gx > surf.x - 10 && gx < surf.x + surf.w + 10) {
      const ex = pickEdge(surf, c.x, gx);
      mx = Math.sign(ex - c.x) || 1;
    }
  } else if (dy < -30) jet = Math.abs(dx) < 220;
  return { mx, jet };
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
  if (b.hp < 40) {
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
      if (sp.kind !== 'weapon' || !sp.active || sp === A.ignore || WEAPONS[sp.key].rank <= rank) continue;
      const d = Math.hypot(sp.x - c.x, sp.y - c.y);
      if (d < bd) { bd = d; best = sp; }
    }
    for (const dr of G.drops) {
      if (dr === A.ignore || WEAPONS[dr.key].rank <= rank) continue;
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
      if (A.strafeT <= 0) { A.strafeDir = Math.random() < 0.5 ? -1 : 1; A.strafeT = rand(0.5, 1.4); }
      mx = A.strafeDir * 0.8;
    }
    if (T.y < b.y - 90) jet = true;
    if (A.dodgeT > 0) jet = true;
  } else {
    const nav = navigate(b, A, A.goalX, A.goalY);
    mx = nav.mx;
    jet = nav.jet;
    if (jet && b.hitCeil && A.sideT <= 0) { A.sideT = 0.8; A.sideDir = Math.random() < 0.5 ? -1 : 1; }
    if (A.sideT > 0) mx = A.sideDir;
  }

  // Fuel discipline with hysteresis.
  if (b.fuel < 6) A.fuelLock = true;
  if (A.fuelLock && b.fuel > 45) A.fuelLock = false;
  if (A.fuelLock && !b.onGround) jet = false;

  // Stuck detection.
  if (mx !== 0) {
    if (Math.abs(b.x - A.lastX) > 4) { A.lastX = b.x; A.stuckT = 0; }
    else A.stuckT += dt;
    if (b.hitWall === Math.sign(mx) || A.stuckT > 0.6) jet = !A.fuelLock || b.onGround;
    if (A.stuckT > 1.8) { A.sideT = 0.9; A.sideDir = -Math.sign(mx); A.stuckT = 0; }
  } else A.stuckT = 0;

  // climb out of toxic sludge
  for (const hz of G.map.hazards) {
    if (b.x < hz.x + hz.w && b.x + b.w > hz.x && b.y + b.h > hz.y - 4) {
      jet = true;
      if (mx === 0) mx = b.x + b.w / 2 < hz.x + hz.w / 2 ? -1 : 1;
    }
  }
  I.mx = mx;
  I.jet = jet;
  I.crouch = false;

  if (engaging) {
    const tc = center(T);
    const dist = Math.hypot(tc.x - c.x, tc.y - c.y);
    const lead = def.hitscan ? 0 : (dist / (def.speed || 1500)) * 0.6;
    const tx = tc.x + T.vx * lead;
    const ty = tc.y - 4 + T.vy * lead * 0.5;
    A.errT -= dt;
    if (A.errT <= 0) { A.errTarget = rand(-1, 1) * sk.err; A.errT = rand(0.2, 0.5); }
    A.err += (A.errTarget - A.err) * Math.min(1, dt * 4);
    const desired = Math.atan2(ty - (b.y + 15), tx - c.x) + A.err;
    b.aim += clamp(angDiff(b.aim, desired), -sk.turn * dt, sk.turn * dt);
    const ready = A.seeSince >= 0 && G.time - A.seeSince > sk.react;
    const tooCloseForRocket = def.proj === 'rocket' && dist < 150;
    I.fire = ready && !tooCloseForRocket && Math.abs(angDiff(b.aim, desired)) < 0.3 && dist < def.range;
    if (ready && b.nadeCD <= 0 && dist > 160 && dist < 480 && Math.random() < sk.nade * dt) I.nade = true;
    if (dist < 40 && b.meleeCD <= 0) I.melee = true;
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
