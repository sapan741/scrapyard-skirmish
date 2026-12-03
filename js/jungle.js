// Jungle look for Jungle Ridge: moss under the grass line and on the rock, vines down
// the cliff faces and from cave ceilings, ferns and flowers on the ground, and small
// glowing mushrooms in the tunnel. Drawn once into terrain chunks.
import { rng } from './art.js';

const INK = '#2e2f2e';

// Moss band hanging just under a grassy top edge (call inside the rock clip).
export function mossBand(g, ax, ay, bx, by, r) {
  const len = Math.hypot(bx - ax, by - ay);
  if (len < 4) return;
  const steps = Math.max(2, Math.round(len / 12));
  g.fillStyle = '#7da35c';
  g.beginPath();
  g.moveTo(ax, ay);
  g.lineTo(bx, by);
  for (let k = steps; k >= 0; k--) {
    const t = k / steps;
    g.lineTo(ax + (bx - ax) * t, ay + (by - ay) * t + 12 + r() * 16);
  }
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(60,100,45,0.45)';
  for (let k = 0; k < len / 14; k++) {
    const t = r();
    g.beginPath();
    g.arc(ax + (bx - ax) * t, ay + (by - ay) * t + 6 + r() * 12, 2 + r() * 2.5, 0, Math.PI * 2);
    g.fill();
  }
}

// Scattered moss patches on the rock face (call inside the rock clip).
export function mossPatches(g, x0, y0, x1, y1, solid, r) {
  for (let k = 0; k < ((x1 - x0) * (y1 - y0)) / 9000; k++) {
    const x = x0 + r() * (x1 - x0);
    const y = y0 + r() * (y1 - y0);
    if (!solid(x, y)) continue;
    g.fillStyle = 'rgba(110,150,80,0.55)';
    for (let j = 0; j < 4; j++) {
      g.beginPath();
      g.ellipse(x + (r() - 0.5) * 18, y + (r() - 0.5) * 8, 6 + r() * 8, 3 + r() * 3, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
}

// A leafy vine hanging from (x, y).
export function vine(g, x, y, L, r) {
  const sway = (r() - 0.5) * 14;
  g.lineCap = 'round';
  g.strokeStyle = INK;
  g.lineWidth = 4.5;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + sway, y + L * 0.55, x + sway * 0.3, y + L);
  g.stroke();
  g.strokeStyle = '#4f8f45';
  g.lineWidth = 2.4;
  g.stroke();
  for (let q = 1; q <= Math.round(L / 14); q++) {
    const t = q / Math.round(L / 14 + 1);
    const px = x + sway * t * (1.2 - t);
    const py = y + L * t;
    g.fillStyle = q % 3 ? '#62a456' : '#7bbd60';
    g.beginPath();
    g.ellipse(px + (q % 2 ? 5 : -5), py, 5, 2.6, q % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(46,47,46,0.5)';
    g.lineWidth = 1;
    g.stroke();
  }
}

// Ground plants: a fern or a clump of flowers.
export function plant(g, d) {
  const r = rng(Math.round(d.x * 5 + d.y));
  g.save();
  g.translate(d.x, d.y);
  g.scale(d.s, d.s);
  if (d.kind === 'fern') {
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 + (k - 2.5) * 0.36;
      const L = 22 + r() * 10;
      const ex = Math.cos(a) * L;
      const ey = Math.sin(a) * L;
      g.strokeStyle = INK;
      g.lineWidth = 3.2;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(ex * 0.5, ey * 0.8, ex, ey);
      g.stroke();
      g.strokeStyle = '#4f8f45';
      g.lineWidth = 1.6;
      g.stroke();
      for (let q = 1; q < 6; q++) {
        const t = q / 6;
        const px = ex * t;
        const py = ey * t * (0.8 + 0.2 * t);
        g.fillStyle = '#6fb05a';
        g.beginPath();
        g.ellipse(px, py, 4.5 * (1 - t * 0.6), 1.8, a + 0.9, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.ellipse(px, py, 4.5 * (1 - t * 0.6), 1.8, a - 0.9, 0, Math.PI * 2);
        g.fill();
      }
    }
  } else {
    const cols = ['#f0c43a', '#e86a5a', '#f4f1e8', '#c77de0'];
    const col = cols[(r() * cols.length) | 0];
    for (let k = 0; k < 5; k++) {
      const sx = (k - 2) * 6 + (r() - 0.5) * 3;
      const h = 10 + r() * 10;
      g.strokeStyle = '#3f7a3a';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(sx, 0);
      g.lineTo(sx + (r() - 0.5) * 4, -h);
      g.stroke();
      g.fillStyle = col;
      g.beginPath();
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        g.moveTo(sx, -h);
        g.arc(sx + Math.cos(pa) * 2.6, -h + Math.sin(pa) * 2.6, 2.2, 0, Math.PI * 2);
      }
      g.fill();
      g.fillStyle = '#7a4a1e';
      g.beginPath();
      g.arc(sx, -h, 1.4, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
}

// Small glowing mushrooms on a cave floor.
export function mushrooms(g, x, y, r) {
  const gl = g.createRadialGradient(x, y - 6, 1, x, y - 6, 34);
  gl.addColorStop(0, 'rgba(150,255,210,0.35)');
  gl.addColorStop(1, 'rgba(150,255,210,0)');
  g.fillStyle = gl;
  g.fillRect(x - 34, y - 40, 68, 60);
  for (let k = 0; k < 3; k++) {
    const mx = x + (k - 1) * 8 + (r() - 0.5) * 3;
    const h = 6 + r() * 7;
    g.fillStyle = '#e8f0dc';
    g.fillRect(mx - 1.2, y - h, 2.4, h);
    g.fillStyle = '#7ff0c0';
    g.beginPath();
    g.ellipse(mx, y - h, 5 + r() * 2, 3.2, 0, Math.PI, 0);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 1.3;
    g.stroke();
  }
}

// Trailing banyan/forest roots hanging beneath suspended hanging rocks.
export function hangingRoot(g, x, y, L, r) {
  const sway = (r() - 0.5) * 16;
  g.lineCap = 'round';
  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + sway, y + L * 0.55, x + sway * 0.4, y + L);
  g.stroke();
  g.strokeStyle = '#6c5338';
  g.lineWidth = 2.6;
  g.stroke();
}

// Lush broadleaf Ramayana forest tree (banyan / sal canopy) with thick-ink outline.
export function forestTree(g, x, y, h, r) {
  const lean = (r() - 0.5) * 18;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  // Gnarled trunk
  g.strokeStyle = INK;
  g.lineWidth = 15;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + lean * 0.35, y - h * 0.5, x + lean, y - h);
  g.stroke();
  g.strokeStyle = '#6e4e34';
  g.lineWidth = 10;
  g.stroke();
  g.strokeStyle = '#8a6444';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x - 2, y - 4);
  g.quadraticCurveTo(x + lean * 0.35 - 2, y - h * 0.5, x + lean - 2, y - h + 6);
  g.stroke();
  // Layered leafy canopy crown
  const tx = x + lean;
  const ty = y - h;
  const puffs = [[-24, 6, 22, '#3d7438'], [24, 6, 22, '#3d7438'], [-14, -10, 26, '#4b8a42'], [14, -10, 25, '#4b8a42'], [0, -18, 28, '#5ea350']];
  for (const [ox, oy, rad, col] of puffs) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(tx + ox, ty + oy, rad * (0.9 + r() * 0.2), 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 2.2;
    g.stroke();
  }
  // Morning sun rim highlight on upper crown
  g.fillStyle = 'rgba(255,244,180,0.22)';
  g.beginPath();
  g.arc(tx - 5, ty - 26, 15, 0, Math.PI * 2);
  g.fill();
}
