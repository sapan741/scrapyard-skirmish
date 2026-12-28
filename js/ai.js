import { G } from './state.js';
import { WEAPONS, BOT_PACE, HEROES, BOT_SINGLE } from './config.js';
import { rand, clamp, angDiff, pick } from './util.js';
import { los, overlapSolid, pointInSolid } from './physics.js';
import { isEnemy, center, curW, botSkill } from './combat.js';


// ---------- Navigation grid ----------
// Open space is split into 36 px cells where a soldier fits. When a goal is behind a wall,
// bots path-find over this grid (they can fly, so any open neighbour is reachable) and
// steer to the furthest waypoint they can see, instead of pushing into the wall.
const NC = 36;
function navGrid(map) {
  if (map._nav) return map._nav;
  const cols = Math.ceil(map.w / NC);
  const rows = Math.ceil(map.h / NC);
  const free = new Uint8Array(cols * rows);
  // floor[i]: a soldier in this cell would be standing on (or just above) solid ground
  const floor = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * NC + NC / 2;
      const y = r * NC + NC / 2;
      if (y < 24) continue;
      if (overlapSolid(x - 12, y - 21, 24, 42)) continue;
      // over a deadly drop: risky (costly) below the rim, closed near the bottom and in water
      const pit = (map.pits || []).find((q) => x >= q[0] - 6 && x <= q[1] + 6);
      // ...unless a bridge or log spans the drop just below this cell
      const deck = pit && (map.planks || []).some((p) => x >= p[0] && x <= p[0] + p[2] && p[1] - y > 0 && p[1] - y < 110);
      if (pit && !deck && (y > pit[2] + 380 || (map.water && y > map.water[2] - 30))) continue;
      free[r * cols + c] = pit && y > pit[2] - 20 ? 2 : 1;
      if (overlapSolid(x - 10, y + 21, 20, NC)) floor[r * cols + c] = 1;
    }
  }
  map._nav = { cols, rows, free, floor };
  return map._nav;
}

function navCell(N, x, y) {
  const c0 = Math.floor(x / NC);
  const r0 = Math.floor(y / NC);
  for (let rad = 0; rad <= 2; rad++) {
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== rad) continue;
        const r = r0 + dr;
        const c = c0 + dc;
        if (r >= 0 && c >= 0 && r < N.rows && c < N.cols && N.free[r * N.cols + c]) return r * N.cols + c;
      }
    }
  }
  return -1;
}

// Reusable scratch buffers and binary min-heap for A* pathfinding.
let navGs = new Float32Array(0);
let navFrom = new Int32Array(0);
let navClosed = new Uint8Array(0);
const navHeapF = [];
const navHeapI = [];

function heapPush(f, idx) {
  let pos = navHeapF.length;
  navHeapF.push(f);
  navHeapI.push(idx);
  while (pos > 0) {
    const par = (pos - 1) >> 1;
    if (navHeapF[par] <= f) break;
    navHeapF[pos] = navHeapF[par];
    navHeapI[pos] = navHeapI[par];
    pos = par;
  }
  navHeapF[pos] = f;
  navHeapI[pos] = idx;
}

function heapPop() {
  const top = navHeapI[0];
  const lastF = navHeapF.pop();
  const lastI = navHeapI.pop();
  const len = navHeapF.length;
  if (len > 0) {
    let pos = 0;
    for (;;) {
      let best = pos;
      const l = (pos << 1) + 1;
      const r = l + 1;
      if (l < len && navHeapF[l] < (best === pos ? lastF : navHeapF[best])) best = l;
      if (r < len && navHeapF[r] < (best === pos ? lastF : navHeapF[best])) best = r;
      if (best === pos) break;
      navHeapF[pos] = navHeapF[best];
      navHeapI[pos] = navHeapI[best];
      pos = best;
    }
    navHeapF[pos] = lastF;
    navHeapI[pos] = lastI;
  }
  return top;
}

// A* over the grid; returns cell indices from start to goal, or null.
function navPath(N, s, g) {
  const { cols, free } = N;
  const n = free.length;
  if (navGs.length < n) {
    navGs = new Float32Array(n);
    navFrom = new Int32Array(n);
    navClosed = new Uint8Array(n);
  }
  navGs.fill(1e9, 0, n);
  navFrom.fill(-1, 0, n);
  navClosed.fill(0, 0, n);
  navHeapF.length = 0;
  navHeapI.length = 0;
  const gr = Math.floor(g / cols);
  const gc = g % cols;
  const h = (i) => { const dr = Math.abs(Math.floor(i / cols) - gr); const dc = Math.abs((i % cols) - gc); return Math.max(dr, dc) + 0.41 * Math.min(dr, dc); };
  heapPush(h(s), s);
  navGs[s] = 0;
  let steps = 0;
  while (navHeapF.length && steps++ < 6000) {
    const cur = heapPop();
    if (navClosed[cur]) continue;
    if (cur === g) {
      const path = [];
      for (let i = g; i !== -1; i = navFrom[i]) path.push(i);
      return path.reverse();
    }
    navClosed[cur] = 1;
    const r = Math.floor(cur / cols);
    const c = cur % cols;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const rr = r + dr;
        const cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= N.rows || cc >= cols) continue;
        const ni = rr * cols + cc;
        if (!free[ni] || navClosed[ni]) continue;
        if (dr && dc && (!free[r * cols + cc] || !free[rr * cols + c])) continue;
        // walking along a floor is cheaper than flying, so routes hug the ground
        const ng = navGs[cur] + (dr && dc ? 1.41 : 1) + (dr < 0 ? 0.8 : 0) + (N.floor[ni] ? 0 : 2) + (free[ni] === 2 ? 3 : 0);
        if (ng < navGs[ni]) { navGs[ni] = ng; navFrom[ni] = cur; heapPush(ng + h(ni), ni); }
      }
    }
  }
  return null;
}

// clear for a whole body moving in a straight line (head, middle and feet)
function bodyClear(b, x, y) {
  const c = center(b);
  return los(c.x, b.y + 4, x, y - 17) && los(c.x, c.y, x, y) && los(c.x, b.y + b.h - 4, x, y + 17);
}

function navNext(b, gx, gy) {
  const N = navGrid(G.map);
  const c = center(b);
  const s = navCell(N, c.x, c.y);
  const g = navCell(N, gx, gy);
  if (s < 0 || g < 0 || s === g) return null;
  const path = navPath(N, s, g);
  if (!path || path.length < 2) return null;
  // the furthest waypoint (within a few steps) the bot can move to in a straight line
  let pick = path[1];
  for (let k = Math.min(path.length - 1, 9); k >= 1; k--) {
    const i = path[k];
    const x = (i % N.cols) * NC + NC / 2;
    const y = Math.floor(i / N.cols) * NC + NC / 2;
    if (bodyClear(b, x, y)) { pick = i; break; }
  }
  return { x: (pick % N.cols) * NC + NC / 2, y: Math.floor(pick / N.cols) * NC + NC / 2, floor: !!N.floor[pick] };
}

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
  // goal hidden behind terrain: follow the navigation grid around it
  if (!G.noNav && !bodyClear(b, gx, gy)) {
    const wp = navNext(b, gx, gy);
    // jet only to go up, or to hold height across a gap with no floor under the waypoint
    if (wp) return { tx: wp.x, ty: wp.y, jet: wp.y < c.y - 20 || (!b.onGround && !wp.floor && wp.y < c.y + 40), nav: true };
  }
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
  // Bots keep the gun they spawn with (no weapon pickups); ammo boxes still refill it.
  if (A.target) {
    A.mode = 'hunt';
    const T = A.target;
    A.goalX = T.x + T.w / 2;
    A.goalY = T.y + T.h / 2;
    // an enemy in the air: head for the ground under it (and shoot up once it is in sight)
    // rather than chasing it through the sky
    if (!T.onGround) {
      let y = T.y + T.h;
      const lim = Math.min(G.map.h, y + 500);
      while (y < lim && !pointInSolid(A.goalX, y)) y += 8;
      if (y < lim) A.goalY = y - 22;
    }
    return;
  }
  A.mode = 'wander';
  if (A.wanderT <= 0 || Math.abs(A.goalX - c.x) < 40) {
    // mostly wander to places at about the bot's own height, so it walks more than it flies
    const level = G.map.spawns.filter((p) => Math.abs(p.y - (b.y + b.h)) < 140);
    const sp = level.length && Math.random() < 0.8 ? pick(level) : pick(G.map.spawns);
    A.goalX = sp.x;
    A.goalY = sp.y - 20;
    A.wanderT = rand(4, 8);
  }
}

export function botThink(b, dt) {
  const A = b.ai;
  const I = b.in;
  const sk = botSkill(b);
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
    // climb only for a target clearly above (on a ledge, or flying high); otherwise fight
    // from the ground and let the jetpack rest
    const above = b.y - T.y;
    if (above > 150 || (!T.onGround && above > 130)) A.climb = true;
    else if (above < 40) A.climb = false;
    if (A.climb) jet = true;
    if (A.dodgeT > 0) jet = true;
  } else {
    const R = A.route || { tx: A.goalX, jet: false };
    const dxr = R.tx - c.x;
    mx = Math.abs(dxr) > 12 ? Math.sign(dxr) : 0;
    jet = R.jet === 'near' ? Math.abs(dxr) < 26 || (!b.onGround && Math.abs(dxr) < 70) : !!R.jet;
    // the next waypoint is straight below but we are standing on something: step off its edge
    if (R.nav && mx === 0 && !jet && b.onGround && R.ty > c.y + 30) {
      const feet = b.y + b.h + 4;
      const openR = !pointInSolid(c.x + 18, feet);
      const openL = !pointInSolid(c.x - 18, feet);
      mx = openR ? 1 : openL ? -1 : (A.stepDir || (A.stepDir = Math.random() < 0.5 ? -1 : 1));
    }
    if (jet && b.hitCeil && A.sideT <= 0) { A.sideT = 1.5; A.sideDir = Math.random() < 0.5 ? -1 : 1; A.ceilT = 0.35; }
    if (A.sideT > 0) mx = A.sideDir;
  }

  // Character movement flavor while preserving route climbing and pit/hazard safety below.
  const h = b.hero ? HEROES[b.hero] : null;
  if (h && h.moveType === 'high_leap' && !b.onGround && engaging && !A.climb && b.vy < -120) jet = false;
  if (b.braceT > 0 && engaging && b.onGround && Math.abs(T.y - b.y) < 130) jet = false;
  if (A.ceilT > 0) { A.ceilT -= dt; jet = false; }

  // Fuel discipline with hysteresis (scaled to hero fuel capacity).
  const mf = b.maxFuel || 100;
  if (b.fuel < mf * 0.08) A.fuelLock = true;
  if (A.fuelLock && b.fuel > mf * 0.68) A.fuelLock = false;
  if (A.fuelLock) jet = false;

  // Stuck detection (including hovering against ceilings or walls).
  if (Math.hypot(b.x - A.lastX, b.y - (A.lastY ?? b.y)) > 6) {
    A.lastX = b.x; A.lastY = b.y; A.stuckT = 0;
  } else {
    A.stuckT += dt * (mx !== 0 && b.hitWall === Math.sign(mx) ? 1.8 : 1);
    if (mx !== 0 && (b.hitWall === Math.sign(mx) || A.stuckT > 1.1)) jet = !A.fuelLock;
    if (A.stuckT > 1.8) {
      A.sideT = 1.2;
      A.sideDir = mx !== 0 ? -Math.sign(mx) : (Math.random() < 0.5 ? -1 : 1);
      if (b.hitCeil) A.ceilT = 0.4;
      A.stuckT = 0;
    }
  }

  // climb out of toxic sludge
  for (const hz of G.map.hazards) {
    if (b.x < hz.x + hz.w && b.x + b.w > hz.x && b.y + b.h > hz.y - 4) {
      jet = true;
      if (mx === 0) mx = b.x + b.w / 2 < hz.x + hz.w / 2 ? -1 : 1;
    }
  }
  // pits: never drop in; hop over one ahead, climb out of one below the rim
  let pitDanger = false;
  for (const [px0, px1, ptop] of G.map.pits || []) {
    const feet = b.y + b.h;
    const over = b.x + b.w > px0 - 4 && b.x < px1 + 4;
    const ahead = c.x + (mx || Math.sign(b.vx)) * 46 + b.vx * 0.25;
    // walking on (or onto) a bridge or log across the drop is safe
    const onDeck = (x) => (G.map.planks || []).some((p) => x >= p[0] - 2 && x <= p[0] + p[2] + 2 && Math.abs(p[1] - feet) < 14);
    if (b.onGround && (onDeck(c.x) || onDeck(ahead))) continue;
    if (over || (ahead > px0 - 40 && ahead < px1 + 40)) pitDanger = true;
    // standing at the edge of a drop: only step off with enough fuel to fly back
    if (b.onGround && !over && ahead > px0 - 4 && ahead < px1 + 4 && feet < ptop + 10) {
      if (b.fuel < mf * 0.45 || A.fuelLock) {
        // not enough fuel to fly across: back off from the edge for a bit, come back later
        const away = c.x < (px0 + px1) / 2 ? -1 : 1;
        mx = away;
        A.sideT = 1.2;
        A.sideDir = away;
      } else jet = true;
    }
    // look ahead by the fall speed, so a bot dropping fast starts braking early enough
    const soon = feet + Math.max(0, b.vy) * 0.5;
    if (soon < ptop - 70) continue;
    if (over || (ahead > px0 - 4 && ahead < px1 + 4)) {
      // in the air over the drop: keep flying; standing on its lip: just step away from it
      if (!b.onGround) {
        // a floor within reach just past the edge: drop onto it rather than burn the last fuel
        const lx = c.x + (c.x < (px0 + px1) / 2 ? -1 : 1) * 30;
        let land = false;
        if (b.fuel < mf * 0.45 || A.fuelLock) for (let yy = feet + 4; yy < feet + 170; yy += 6) if (pointInSolid(lx, yy)) { land = true; break; }
        jet = b.fuel > 0 && !land && (!A.fuelLock || b.vy > 0 || feet > ptop - 30);
      }
      // on the lip with plenty of fuel it may take off across; otherwise back away
      const canFly = b.onGround && b.fuel >= mf * 0.45 && !A.fuelLock;
      if (over && !canFly) {
        mx = c.x < (px0 + px1) / 2 ? -1 : 1;
        if (b.hitWall && b.hitWall === mx) A.unpinT = 0.55;
      }
      if (over && canFly && jet === false && mx !== 0) jet = true;
    }
  }
  if (A.unpinT > 0) {
    A.unpinT -= dt;
    if (b.hitWall) A.unpinDir = -b.hitWall;
    if (A.unpinDir) mx = A.unpinDir;
    if (b.hitCeil) A.ceilT = 0.28;
  }
  if (A.ceilT > 0 && b.hitCeil) jet = false;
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
    const dazzleMul = b.dazzleT > 0 ? 4.2 : 1;
    if (A.errT <= 0) { A.errTarget = rand(-1, 1) * sk.err * dazzleMul; A.errT = rand(0.2, 0.5); }
    A.err += (A.errTarget - A.err) * Math.min(1, dt * 4);
    const desired = Math.atan2(ty - (b.y + 15), tx - c.x) + A.err;
    b.aim += clamp(angDiff(b.aim, desired), -sk.turn * BOT_PACE * dt, sk.turn * BOT_PACE * dt);
    const ready = A.seeSince >= 0 && G.time - A.seeSince > sk.react;
    const tooCloseForRocket = def.proj === 'rocket' && dist < 150;
    const canShoot = ready && !tooCloseForRocket && (b.dazzleT || 0) <= 0.35 && Math.abs(angDiff(b.aim, desired)) < 0.3 && dist < def.range;
    if (w && BOT_SINGLE.guns.includes(w.key)) {
      // SMG and rifles: one shot, then a short gap before the next
      A.shotT = (A.shotT ?? 0) - dt;
      I.fire = canShoot && A.shotT <= 0 && b.reloadT <= 0;
      if (I.fire) A.shotT = rand(BOT_SINGLE.gap[0], BOT_SINGLE.gap[1]);
    } else {
      // fire in bursts with pauses instead of holding the trigger
      A.burstT = (A.burstT ?? sk.burst) - dt;
      if (A.burstT <= -sk.pause) A.burstT = sk.burst * (0.7 + Math.random() * 0.6);
      const inBurst = A.burstT > 0;
      I.fire = canShoot && inBurst;
    }
    // Use hero ability sensibly without risking pit falls
    if (h && h.ability && (b.abilityCD || 0) <= 0 && ready && Math.random() < (0.85 + b.skill * 0.5) * dt) {
      const aid = h.ability.id;
      if (aid === 'vault_slam' && !pitDanger && dist > 45 && dist < 240 && Math.abs(tc.y - c.y) < 130) I.ability = true;
      else if (aid === 'earthen_brace' && b.onGround && (dist < 380 || G.time - b.lastHurt < 0.9)) I.ability = true;
      else if (aid === 'pounce' && !pitDanger && dist > 55 && dist < 240 && Math.abs(tc.y - c.y) < 140) I.ability = true;
      else if (aid === 'stampede' && b.onGround && !pitDanger && dist > 55 && dist < 290 && Math.abs(tc.y - c.y) < 55) I.ability = true;
      else if (aid === 'cinder_swoop' && !pitDanger && (dist < 115 || (b.hp < b.maxHp * 0.45 && dist < 260))) I.ability = true;
      else if (aid === 'pincer_snare' && b.onGround && (dist < 240 || G.time - b.lastHurt < 1.2)) I.ability = true;
      else if (aid === 'war_horn' && ((dist < 260 && Math.abs(tc.y - c.y) < 110) || b.hp < b.maxHp * 0.68)) I.ability = true;
      else if (aid === 'bulwark' && b.onGround && !pitDanger && (dist < 290 || G.time - b.lastHurt < 1.0)) I.ability = true;
    }
    // bots do not throw grenades
    if (I.fire && def.proj !== 'flame' && dist < 300 && Math.random() < 0.3 * dt) I.crouch = b.onGround;
  } else {
    I.fire = false;
    const desired = mx > 0 ? 0 : mx < 0 ? Math.PI : b.aim;
    b.aim += clamp(angDiff(b.aim, desired), -4 * dt, 4 * dt);
    if (w && w.mag < def.mag * 0.5 && w.res !== 0 && b.reloadT <= 0) I.reload = true;
  }

  if (G.time - b.lastHurt < 0.15 && A.dodgeT <= 0 && Math.random() < 0.03) A.dodgeT = rand(0.2, 0.4);

  if (w && w.mag === 0 && w.res === 0) {
    const other = b.weapons[1 - b.cur];
    if (other && (other.mag > 0 || other.res !== 0)) I.swap = true;
  }
}
