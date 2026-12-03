import { G } from './state.js';
import { PHYS } from './config.js';
import { solidAt } from './terrain.js';

// Collision runs against the map's terrain mask (curved ground, islands, planks).

// Segment (x0,y0)+(dx,dy)*t, t in [0,1], against an AABB. Returns entry t or -1. Used for soldier hitboxes.
export function segRect(x0, y0, dx, dy, rx, ry, rw, rh) {
  let tmin = 0;
  let tmax = 1;
  if (Math.abs(dx) < 1e-9) {
    if (x0 < rx || x0 > rx + rw) return -1;
  } else {
    let t1 = (rx - x0) / dx;
    let t2 = (rx + rw - x0) / dx;
    if (t1 > t2) { const k = t1; t1 = t2; t2 = k; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return -1;
  }
  if (Math.abs(dy) < 1e-9) {
    if (y0 < ry || y0 > ry + rh) return -1;
  } else {
    let t1 = (ry - y0) / dy;
    let t2 = (ry + rh - y0) / dy;
    if (t1 > t2) { const k = t1; t1 = t2; t2 = k; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return -1;
  }
  return tmin;
}

const T = () => G.map.terrain;

export function pointInSolid(x, y) {
  return solidAt(T(), x, y);
}

// Fraction along the segment where it first enters terrain (1 if clear).
export function rayWall(x0, y0, dx, dy) {
  if (!G.map) return 1;
  const t = T();
  if (solidAt(t, x0, y0)) return 0;
  const len = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(len / (t.cs * 0.5)));
  let prev = 0;
  for (let i = 1; i <= steps; i++) {
    const k = i / steps;
    if (solidAt(t, x0 + dx * k, y0 + dy * k)) {
      let lo = prev;
      let hi = k;
      for (let j = 0; j < 5; j++) {
        const m = (lo + hi) / 2;
        if (solidAt(t, x0 + dx * m, y0 + dy * m)) hi = m; else lo = m;
      }
      return lo;
    }
    prev = k;
  }
  return 1;
}

export const los = (x0, y0, x1, y1) => rayWall(x0, y0, x1 - x0, y1 - y0) >= 0.999;

export function overlapSolid(x, y, w, h) {
  if (!G.map) return false;
  const t = T();
  if (x < 0 || x + w > t.w) return true;
  // below the map is solid, except straight down a pit
  if (y + h > t.h && !(t.pits && t.pits.some((q) => x + w / 2 >= q[0] && x + w / 2 <= q[1]))) return true;
  const cs = t.cs;
  const c0 = Math.floor(x / cs);
  const c1 = Math.floor((x + w - 0.001) / cs);
  const r0 = Math.max(0, Math.floor(y / cs));
  const r1 = Math.min(Math.floor((t.h - 0.001) / cs), Math.floor((y + h - 0.001) / cs));
  for (let r = r0; r <= r1; r++) {
    const row = r * t.cols;
    for (let c = c0; c <= c1; c++) if (t.mask[row + c] === 1) return true;
  }
  return false;
}

const over = (b) => overlapSolid(b.x, b.y, b.w, b.h);
const MAX_STEP = 10;

// Soldier body (x,y top-left): walks up slopes and small steps, sticks to slopes going down.
export function moveBody(b, dt) {
  b.hitWall = 0;
  b.hitCeil = false;
  const mx = b.vx * dt;
  if (mx) {
    const steps = Math.ceil(Math.abs(mx) / 3);
    const sx = mx / steps;
    for (let i = 0; i < steps; i++) {
      b.x += sx;
      if (!over(b)) continue;
      let lifted = false;
      if (b.onGround || b.vy >= 0 || b.stunT > 0) {
        for (let up = 1; up <= MAX_STEP; up++) {
          if (!overlapSolid(b.x, b.y - up, b.w, b.h)) { b.y -= up; lifted = true; break; }
        }
      }
      if (!lifted) {
        b.x -= sx;
        b.hitWall = Math.sign(sx);
        b.vx = 0;
        break;
      }
    }
  }
  const wasGround = b.onGround;
  b.onGround = false;
  const my = b.vy * dt;
  const vsteps = Math.max(1, Math.ceil(Math.abs(my) / 3));
  const sy = my / vsteps;
  for (let i = 0; i < vsteps; i++) {
    b.y += sy;
    if (over(b)) {
      // rising into a small lip: slip sideways around it instead of sticking under it
      if (sy < 0) {
        let slid = false;
        for (const d of b.hitWall ? [-b.hitWall] : [-1, 1]) {
          for (let off = 1; off <= 6 && !slid; off++) {
            if (!overlapSolid(b.x + d * off, b.y, b.w, b.h)) { b.x += d * off; slid = true; }
          }
          if (slid) break;
        }
        if (slid) continue;
      }
      b.y -= sy;
      if (sy > 0) b.onGround = true;
      else b.hitCeil = true;
      b.vy = 0;
      break;
    }
  }
  // stay glued to the ground when walking down a slope
  if (!b.onGround && wasGround && b.vy >= 0 && b.vy < 320) {
    for (let d = 1; d <= MAX_STEP; d++) {
      if (overlapSolid(b.x, b.y + d, b.w, b.h)) { b.y += d - 1; b.onGround = true; b.vy = 0; break; }
    }
  }
  // never stay embedded (spawning, uncrouching against a slope)
  if (over(b)) {
    for (let up = 1; up <= 48; up++) if (!overlapSolid(b.x, b.y - up, b.w, b.h)) { b.y -= up; break; }
  }
}

// Small bouncing object, o.x/o.y is its center. Returns true if it touched terrain.
export function boxPhys(o, w, h, dt, bounceX, bounceY, friction, gravMul = 1) {
  o.vy = Math.min(o.vy + PHYS.GRAV * gravMul * dt, PHYS.MAX_FALL * 1.2);
  let hit = false;
  const mx = o.vx * dt;
  const hs = Math.max(1, Math.ceil(Math.abs(mx) / 3));
  for (let i = 0; i < hs; i++) {
    o.x += mx / hs;
    if (overlapSolid(o.x - w / 2, o.y - h / 2, w, h)) {
      // small lip: hop over it instead of bouncing
      if (o.onGround && !overlapSolid(o.x - w / 2, o.y - h / 2 - 5, w, h)) { o.y -= 5; continue; }
      o.x -= mx / hs;
      o.vx *= -bounceX;
      hit = true;
      break;
    }
  }
  o.onGround = false;
  const my = o.vy * dt;
  const vs = Math.max(1, Math.ceil(Math.abs(my) / 3));
  for (let i = 0; i < vs; i++) {
    o.y += my / vs;
    if (overlapSolid(o.x - w / 2, o.y - h / 2, w, h)) {
      o.y -= my / vs;
      if (my > 0) o.onGround = true;
      o.vy *= -bounceY;
      o.vx *= friction;
      if (Math.abs(o.vy) < 40) o.vy = 0;
      hit = true;
      break;
    }
  }
  if (!hit && !o.onGround && o.vy >= 0 && overlapSolid(o.x - w / 2, o.y - h / 2 + 1, w, h)) o.onGround = true;
  return hit;
}
