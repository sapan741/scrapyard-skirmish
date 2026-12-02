import { G, cam } from './state.js';
import { rand } from './util.js';
import { overlapSolid } from './physics.js';

const MAX_PARTICLES = 700;

export function particle(p) {
  if (G.netOut) { G.netOut.push(p); return; } // server: forward to clients instead of simulating
  if (G.lowFx && p.type !== 'boom' && p.type !== 'ring' && p.type !== 'puff' && Math.random() < 0.5) return;
  if (p.seed === undefined) p.seed = Math.random();
  if (G.particles.length >= MAX_PARTICLES) G.particles.shift();
  p.max = p.life;
  G.particles.push(p);
}

export function sparks(x, y, n = 6, color = '#ffd27a', speed = 260) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2);
    const s = rand(0.3, 1) * speed;
    particle({ type: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.15, 0.35), size: rand(1, 2), color, g: 600 });
  }
}

export function smoke(x, y, n = 1, size = 8, color = 'rgba(120,120,120,') {
  for (let i = 0; i < n; i++) {
    particle({ type: 'smoke', x: x + rand(-4, 4), y: y + rand(-4, 4), vx: rand(-20, 20), vy: rand(-50, -10), life: rand(0.5, 1.1), size: size * rand(0.7, 1.3), color, g: 0 });
  }
}

export function fire(x, y, n = 1, size = 7) {
  for (let i = 0; i < n; i++) {
    particle({ type: 'fire', x, y, vx: rand(-40, 40), vy: rand(-90, -20), life: rand(0.2, 0.45), size: size * rand(0.6, 1.2), color: '#ff9a3c', g: -100 });
  }
}

export function debris(x, y, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = rand(-Math.PI, 0);
    const s = rand(120, 420);
    particle({ type: 'debris', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.6, 1.2), size: rand(2, 5), color: Math.random() < 0.6 ? color : '#4b535c', g: 1200, rot: rand(0, 6), vr: rand(-12, 12) });
  }
}

export function shell(x, y, dir) {
  particle({ type: 'shell', x, y, vx: -dir * rand(60, 140), vy: rand(-220, -120), life: 0.6, size: 2, color: '#d9b45a', g: 1400, rot: 0, vr: rand(-20, 20) });
}

// Bullet hitting terrain: hot sparks, chips of rock and a puff of dust.
export function impact(x, y, nx = 0, ny = -1) {
  sparks(x, y, 6, '#ffe7a0', 320);
  for (let i = 0; i < 4; i++) {
    const a = Math.atan2(ny, nx) + rand(-0.9, 0.9);
    const s = rand(90, 220);
    particle({ type: 'chip', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: rand(0.35, 0.6), size: rand(2.5, 4), color: Math.random() < 0.5 ? '#6a5442' : '#a19b8f', g: 1200, rot: rand(0, 6), vr: rand(-18, 18) });
  }
  particle({ type: 'smoke', x, y, vx: nx * 30, vy: ny * 30 - 15, life: rand(0.35, 0.6), size: rand(4, 7), color: 'rgba(160,140,115,', g: 0 });
}

export function flash(x, y, a, size = 12) {
  particle({ type: 'flash', x, y, vx: 0, vy: 0, life: 0.05, size, a, color: '#fff3c4', g: 0 });
}

// kind: 'frag' | 'rocket' | 'prox' — the mine burns red, the others orange.
// Drawn in the game's inked style: a cluster of outlined puffs that cool from white-hot
// through yellow and orange into grey smoke, a shockwave ring, shrapnel and dust.
export function explosionFx(x, y, r, kind = 'frag') {
  const mine = kind === 'prox';
  particle({ type: 'boom', x, y, vx: 0, vy: 0, life: 0.18, size: r * 1.4, color: mine ? '255,120,90' : '255,215,140', g: 0 });
  particle({ type: 'ring', x, y, vx: 0, vy: 0, life: 0.3, size: r * 1.3, color: mine ? '#ff8a70' : '#ffe6b8', g: 0 });
  // puffs: a big centre one, then a ring of smaller ones pushed outward and up
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rand(-0.25, 0.25);
    const d = r * rand(0.18, 0.38);
    const s = rand(60, 150);
    particle({ type: 'puff', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.8, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7 - 40, life: rand(0.55, 0.85), size: r * rand(0.2, 0.3), hue: mine ? 1 : 0, g: -40 });
  }
  // the big centre puff goes on top of the ring
  particle({ type: 'puff', x, y, vx: 0, vy: -30, life: 0.75, size: r * 0.42, hue: mine ? 1 : 0, g: 0 });
  // shrapnel streaks and a few chunks of rock
  for (let i = 0; i < 12; i++) {
    const a = rand(0, Math.PI * 2);
    const sp = rand(600, 1100);
    particle({ type: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.08, 0.16), size: 2.4, color: mine ? '#ffb0a0' : '#fff0c0', g: 200 });
  }
  sparks(x, y, 14, '#ffd27a', 560);
  for (let i = 0; i < 6; i++) {
    const a = rand(-Math.PI, 0);
    const sp = rand(200, 520);
    particle({ type: 'debris', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.7, 1.3), size: rand(3, 6), color: '#5a5e63', g: 1300, rot: rand(0, 6), vr: rand(-15, 15) });
  }
  // light dust kicked sideways along the ground
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1;
    particle({ type: 'smoke', x: x + side * rand(4, 16), y: y + rand(0, 8), vx: side * rand(140, 300), vy: -rand(10, 60), life: rand(0.5, 0.9), size: rand(8, 13), color: 'rgba(196,190,176,', g: 0 });
  }
  for (let dy = 0; dy <= 50; dy += 4) {
    if (overlapSolid(x - 2, y + dy, 4, 4)) { decal(x, y + dy, 'scorch', r * 0.5); break; }
  }
}

const MAX_DECALS = 90;
// Marks left on platforms (scorch, bullet holes). Only placed where a solid is close.
export function decal(x, y, kind, size = 6) {
  const reach = kind === 'scorch' ? 40 : 6;
  if (!overlapSolid(x - reach, y - reach, reach * 2, reach * 2)) return;
  if (G.decals.length >= MAX_DECALS) G.decals.shift();
  G.decals.push({ x, y, kind, size, rot: rand(0, Math.PI * 2) });
}

// Gas canister bursting open: a green pop and puffs thrown outward.
export function gasBurstFx(x, y, r) {
  particle({ type: 'boom', x, y, vx: 0, vy: 0, life: 0.18, size: r * 0.7, color: '190,240,90', g: 0 });
  particle({ type: 'ring', x, y, vx: 0, vy: 0, life: 0.45, size: r * 1.1, color: '#c8f060', g: 0 });
  for (let i = 0; i < 10; i++) {
    const a = rand(0, Math.PI * 2);
    const s = rand(60, 220);
    particle({ type: 'smoke', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: rand(0.7, 1.3), size: rand(10, 18), color: 'rgba(150,205,80,', g: 0 });
  }
  sparks(x, y, 8, '#e4ff9a', 300);
}

export function shakeAt(x, y, amount) {
  const d = Math.hypot(x - cam.x, y - cam.y);
  G.shake = Math.max(G.shake, amount * Math.max(0, 1 - d / 1200));
}

export function updateParticles(dt) {
  const P = G.particles;
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i];
    p.life -= dt;
    if (p.life <= 0) { P.splice(i, 1); continue; }
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.vr) p.rot += p.vr * dt;
    if (p.type === 'smoke') p.size += 14 * dt;
    else if (p.type === 'fireball') { p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; }
  }
  const D = G.dmgNums;
  for (let i = D.length - 1; i >= 0; i--) {
    const d = D[i];
    d.t -= dt;
    d.y -= 40 * dt;
    if (d.t <= 0) D.splice(i, 1);
  }
  const B = G.beams;
  for (let i = B.length - 1; i >= 0; i--) {
    B[i].t -= dt;
    if (B[i].t <= 0) B.splice(i, 1);
  }
}

// Directed jet exhaust: hot core particles along the nozzle axis, inheriting the pilot's motion.
export function exhaust(x, y, ex, ey, svx, svy, k) {
  const sp = rand(260, 430) * (0.6 + 0.4 * k);
  const jit = rand(-0.12, 0.12);
  const dx = ex * Math.cos(jit) - ey * Math.sin(jit);
  const dy = ex * Math.sin(jit) + ey * Math.cos(jit);
  particle({ type: 'fire', x, y, vx: dx * sp + svx * 0.35, vy: dy * sp + svy * 0.35, life: rand(0.1, 0.2), size: rand(4.5, 7) * (0.7 + 0.3 * k), color: '#ff9a3c', g: 0 });
  // fading smoke trail that lingers behind the flame
  if (Math.random() < 0.22) {
    particle({ type: 'smoke', x: x + dx * 16, y: y + dy * 16, vx: dx * sp * 0.2 + svx * 0.15, vy: dy * sp * 0.2 + svy * 0.15 - 25, life: rand(0.5, 1.0), size: rand(4, 8), color: 'rgba(150,140,130,', g: 0 });
  }
}

// Jet blast hitting a surface: dust thrown sideways from the impact point.
export function jetWash(x, y, ex, k) {
  for (let i = 0; i < 2; i++) {
    const side = Math.random() < 0.5 + ex * 0.4 ? 1 : -1;
    particle({ type: 'smoke', x: x + rand(-4, 4), y: y - 3, vx: side * rand(120, 280) * k, vy: -rand(10, 70), life: rand(0.35, 0.7), size: rand(4, 8), color: 'rgba(170,150,120,', g: 0 });
  }
  if (Math.random() < 0.3) particle({ type: 'spark', x, y: y - 2, vx: rand(-200, 200), vy: -rand(60, 180), life: 0.2, size: 1, color: '#ffc070', g: 500 });
}

export function ignitionFx(x, y) {
  for (let i = 0; i < 6; i++) particle({ type: 'fire', x, y: y + 4, vx: rand(-60, 60), vy: rand(80, 220), life: rand(0.12, 0.22), size: rand(5, 8), color: '#ff9a3c', g: 0 });
  smoke(x, y + 8, 3, 6, 'rgba(150,140,130,');
}

export function landingFx(x, y, k) {
  for (let i = 0; i < 8 * k; i++) {
    const side = i % 2 ? 1 : -1;
    particle({ type: 'smoke', x: x + side * rand(2, 8), y: y - 2, vx: side * rand(60, 200), vy: -rand(10, 60), life: rand(0.35, 0.6), size: rand(4, 7), color: 'rgba(170,150,120,', g: 0 });
  }
}

export function padFx(x, y) {
  particle({ type: 'ring', x, y: y - 4, vx: 0, vy: 0, life: 0.3, size: 34, color: '#7ff0ff', g: 0 });
  for (let i = 0; i < 10; i++) particle({ type: 'spark', x: x + rand(-24, 24), y: y - 2, vx: rand(-60, 60), vy: -rand(250, 520), life: rand(0.2, 0.4), size: 1.5, color: '#9ff6ff', g: 300 });
}
