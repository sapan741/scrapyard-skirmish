import { G, cam } from './state.js';
import { rand } from './util.js';
import { overlapSolid } from './physics.js';

const MAX_PARTICLES = 700;

export function particle(p) {
  if (G.lowFx && p.type !== 'boom' && p.type !== 'ring' && Math.random() < 0.5) return;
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

export function flash(x, y, a, size = 12) {
  particle({ type: 'flash', x, y, vx: 0, vy: 0, life: 0.05, size, a, color: '#fff3c4', g: 0 });
}

export function explosionFx(x, y, r) {
  particle({ type: 'boom', x, y, vx: 0, vy: 0, life: 0.32, size: r * 2.6, color: '255,190,110', g: 0 });
  particle({ type: 'ring', x, y, vx: 0, vy: 0, life: 0.4, size: r, color: '#ffe2a8', g: 0 });
  for (let i = 0; i < 16; i++) {
    const a = rand(0, Math.PI * 2);
    const s = rand(40, 260);
    particle({ type: 'fireball', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: rand(0.35, 0.7), size: rand(16, 30), color: '255,140,50', g: -60 });
  }
  smoke(x, y, 12, 26, 'rgba(60,56,54,');
  sparks(x, y, 22, '#ffd27a', 620);
  for (let i = 0; i < 6; i++) {
    const a = rand(-Math.PI, 0);
    const s = rand(200, 520);
    particle({ type: 'debris', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.7, 1.3), size: rand(3, 6), color: '#3a3f46', g: 1300, rot: rand(0, 6), vr: rand(-15, 15) });
  }
  decal(x, y, 'scorch', r * 1.1);
}

const MAX_DECALS = 90;
// Marks left on platforms (scorch, bullet holes). Only placed where a solid is close.
export function decal(x, y, kind, size = 6) {
  const reach = kind === 'scorch' ? 40 : 6;
  if (!overlapSolid(x - reach, y - reach, reach * 2, reach * 2)) return;
  if (G.decals.length >= MAX_DECALS) G.decals.shift();
  G.decals.push({ x, y, kind, size, rot: rand(0, Math.PI * 2) });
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
