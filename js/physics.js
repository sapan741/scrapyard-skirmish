import { G } from './state.js';
import { PHYS } from './config.js';

// Segment (x0,y0)+(dx,dy)*t, t in [0,1], against an AABB. Returns entry t or -1.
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

// Fraction along the segment where it first hits a solid (1 if clear).
export function rayWall(x0, y0, dx, dy) {
  let tm = 1;
  const S = G.solids;
  for (let i = 0; i < S.length; i++) {
    const r = S[i];
    const t = segRect(x0, y0, dx, dy, r.x, r.y, r.w, r.h);
    if (t >= 0 && t < tm) tm = t;
  }
  return tm;
}

export const los = (x0, y0, x1, y1) => rayWall(x0, y0, x1 - x0, y1 - y0) >= 0.999;

export function overlapSolid(x, y, w, h) {
  const S = G.solids;
  for (let i = 0; i < S.length; i++) {
    const r = S[i];
    if (x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y) return r;
  }
  return null;
}

export function pointInSolid(x, y) {
  return !!overlapSolid(x, y, 0.01, 0.01);
}

// Soldier body: x,y top-left.
export function moveBody(b, dt) {
  const S = G.solids;
  b.hitWall = 0;
  b.hitCeil = false;
  b.x += b.vx * dt;
  for (let i = 0; i < S.length; i++) {
    const r = S[i];
    if (b.x < r.x + r.w && b.x + b.w > r.x && b.y < r.y + r.h && b.y + b.h > r.y) {
      if (b.vx > 0) { b.x = r.x - b.w; b.hitWall = 1; }
      else if (b.vx < 0) { b.x = r.x + r.w; b.hitWall = -1; }
      else {
        const l = b.x + b.w - r.x;
        const rr = r.x + r.w - b.x;
        b.x += l < rr ? -l : rr;
      }
      b.vx = 0;
    }
  }
  b.y += b.vy * dt;
  b.onGround = false;
  for (let i = 0; i < S.length; i++) {
    const r = S[i];
    if (b.x < r.x + r.w && b.x + b.w > r.x && b.y < r.y + r.h && b.y + b.h > r.y) {
      if (b.vy > 0) { b.y = r.y - b.h; b.onGround = true; }
      else if (b.vy < 0) { b.y = r.y + r.h; b.hitCeil = true; }
      else {
        const u = b.y + b.h - r.y;
        const d = r.y + r.h - b.y;
        if (u < d) { b.y -= u; b.onGround = true; } else b.y += d;
      }
      b.vy = 0;
    }
  }
}

// Small bouncing object, o.x/o.y is its center. Returns true if it touched a solid.
export function boxPhys(o, w, h, dt, bounceX, bounceY, friction, gravMul = 1) {
  o.vy = Math.min(o.vy + PHYS.GRAV * gravMul * dt, PHYS.MAX_FALL * 1.2);
  let hit = false;
  o.x += o.vx * dt;
  let r = overlapSolid(o.x - w / 2, o.y - h / 2, w, h);
  if (r) {
    if (o.vx > 0) o.x = r.x - w / 2 - 0.01;
    else if (o.vx < 0) o.x = r.x + r.w + w / 2 + 0.01;
    o.vx *= -bounceX;
    hit = true;
  }
  o.y += o.vy * dt;
  r = overlapSolid(o.x - w / 2, o.y - h / 2, w, h);
  o.onGround = false;
  if (r) {
    if (o.vy > 0) { o.y = r.y - h / 2 - 0.01; o.onGround = true; }
    else if (o.vy < 0) o.y = r.y + r.h + h / 2 + 0.01;
    o.vy *= -bounceY;
    o.vx *= friction;
    if (Math.abs(o.vy) < 40) o.vy = 0;
    hit = true;
  }
  return hit;
}
