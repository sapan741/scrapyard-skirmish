import { G, cam } from './state.js';
import { rand } from './util.js';
import { overlapSolid } from './physics.js';

const MAX_PARTICLES = 700;
const MAX_NET_OUT = 400;
let pHead = 0;

export function particle(p) {
  if (G.netOut) {
    if (G.netOut.length < MAX_NET_OUT) G.netOut.push(p);
    return;
  }
  if (G.lowFx && p.type !== 'boom' && p.type !== 'ring' && p.type !== 'puff' && Math.random() < 0.5) return;
  if (p.seed === undefined) p.seed = Math.random();
  p.max = p.life;
  if (G.particles.length >= MAX_PARTICLES) {
    G.particles[pHead] = p;
    pHead = (pHead + 1) % MAX_PARTICLES;
    return;
  }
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
// Realistic blast: a short white-hot flash and fireball, then a churning column of
// brown dirt and grey smoke that rises and spreads, clods of earth thrown out in arcs,
// and dust skirting along the ground.
const DIRT = ['112,86,60', '128,100,72', '98,76,56', '140,118,92', '86,70,56'];
export function explosionFx(x, y, r, kind = 'frag') {
  const mine = kind === 'prox';
  particle({ type: 'boom', x, y, vx: 0, vy: 0, life: 0.12, size: r * 1.05, color: mine ? '255,150,110' : '255,210,150', g: 0 });
  // fireball: a few quick hot blobs that die out fast
  for (let i = 0; i < 5; i++) {
    const a = rand(0, Math.PI * 2);
    const sp = rand(40, 140);
    particle({ type: 'fireball', x: x + Math.cos(a) * r * 0.12, y: y + Math.sin(a) * r * 0.1, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: rand(0.16, 0.3), size: r * rand(0.16, 0.24), g: -80 });
  }
  // dirt and smoke column: big soft clouds, darker and browner at the bottom
  const n = Math.round(10 + r / 10);
  for (let i = 0; i < n; i++) {
    const a = rand(-Math.PI, 0) + rand(-0.4, 0.4);
    const sp = rand(30, 170) * (r / 100);
    const up = rand(40, 150) * (r / 100);
    particle({
      type: 'dirt', x: x + rand(-r, r) * 0.18, y: y + rand(-r, r) * 0.1,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - up,
      life: rand(1.3, 2.2), size: r * rand(0.2, 0.34), rgb: DIRT[(Math.random() * DIRT.length) | 0],
      seed: Math.random(), g: -20, drag: 1.6,
    });
  }
  // clods of earth and stones thrown out in arcs
  for (let i = 0; i < Math.round(8 + r / 12); i++) {
    const a = rand(-Math.PI * 0.95, -Math.PI * 0.05);
    const sp = rand(220, 560) * Math.sqrt(r / 100);
    particle({ type: 'debris', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.6, 1.2), size: rand(2.5, 6), color: ['#4e3c2c', '#5f4a36', '#6d6258', '#3e3630'][i % 4], g: 1300, rot: rand(0, 6), vr: rand(-15, 15) });
  }
  sparks(x, y, 6, '#ffd27a', 420);
  // dust rolling out along the ground
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1;
    particle({ type: 'dirt', x: x + side * rand(4, 14), y: y + rand(2, 10), vx: side * rand(120, 280) * (r / 100), vy: -rand(5, 30), life: rand(0.8, 1.3), size: r * rand(0.12, 0.18), rgb: '150,132,110', seed: Math.random(), g: 0, drag: 2.2 });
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
    if (p.life <= 0) {
      P[i] = P[P.length - 1];
      P.pop();
      continue;
    }
    p.vy += p.g * dt;
    if (p.drag) {
      const f = Math.max(0, 1 - p.drag * dt);
      p.vx *= f;
      p.vy *= f;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.vr) p.rot += p.vr * dt;
    if (p.type === 'smoke') p.size += 14 * dt;
    else if (p.type === 'fireball') { p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; }
  }
  if (pHead >= P.length) pHead = 0;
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
