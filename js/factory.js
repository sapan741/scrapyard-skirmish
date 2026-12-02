// Factory look for the Chem Factory map: a corrugated steel hall with high windows,
// an inside full of pipes, columns and lamps, a press machine, brick smokestacks,
// container stacks in concrete yards, and yard clutter. Drawn once into terrain chunks.
import { rng } from './art.js';

const INK = '#2e2f2e';

function rect(g, x, y, w, h, fill, line, lw = 1.5) {
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
  if (line) {
    g.strokeStyle = line;
    g.lineWidth = lw;
    g.strokeRect(x, y, w, h);
  }
}

// Yellow and black warning stripes inside a box.
export function stripes(g, x, y, w, h, step = 12) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = '#f0b62e';
  g.fillRect(x, y, w, h);
  g.fillStyle = '#2b2b2b';
  for (let k = -h; k < w + h; k += step * 2) {
    g.beginPath();
    g.moveTo(x + k, y + h);
    g.lineTo(x + k + h, y);
    g.lineTo(x + k + h + step, y);
    g.lineTo(x + k + step, y + h);
    g.closePath();
    g.fill();
  }
  g.restore();
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  g.strokeRect(x, y, w, h);
}

// The hall's outer wall: corrugated steel panels, rivet seams, a concrete plinth with a
// warning band, a strip of high windows and chemical warning diamonds.
export function hallWall(g, s, solid, groundY) {
  const [x0, y0, x1] = s.bb;
  const y1 = groundY;
  const w = x1 - x0;
  g.fillStyle = '#6e8783';
  g.fillRect(x0, y0, w, y1 - y0 + 60);
  // corrugation ribs
  for (let x = x0; x < x1; x += 10) {
    g.fillStyle = 'rgba(255,255,255,0.1)';
    g.fillRect(x, y0, 3, y1 - y0);
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(x + 6, y0, 2, y1 - y0);
  }
  // panel seams with rivets
  for (let y = y0 + 110; y < y1 - 60; y += 110) {
    g.fillStyle = 'rgba(30,40,40,0.45)';
    g.fillRect(x0, y, w, 3);
    g.fillStyle = 'rgba(235,240,235,0.55)';
    for (let x = x0 + 8; x < x1; x += 20) g.fillRect(x, y - 3, 2, 2);
  }
  // rust streaks
  const r = rng(s.seed * 5 + 1);
  for (let k = 0; k < w / 50; k++) {
    const gx = x0 + r() * w;
    const gy = y0 + 20 + r() * (y1 - y0 - 120);
    const gr = g.createLinearGradient(0, gy, 0, gy + 70);
    gr.addColorStop(0, 'rgba(150,80,40,0.35)');
    gr.addColorStop(1, 'rgba(150,80,40,0)');
    g.fillStyle = gr;
    g.fillRect(gx, gy, 4 + r() * 5, 70);
  }
  // high window strip, only across solid wall
  for (let x = x0 + 24; x + 30 < x1 - 20; x += 40) {
    const wy = y0 + 22;
    if (![[x - 3, wy - 3], [x + 33, wy - 3], [x - 3, wy + 33], [x + 33, wy + 33]].every(([px, py]) => solid(px, py))) continue;
    const gl = g.createLinearGradient(x, wy, x + 30, wy + 30);
    gl.addColorStop(0, '#d9e6e1');
    gl.addColorStop(1, '#93aaa6');
    rect(g, x, wy, 30, 30, gl, INK, 2);
    g.fillStyle = 'rgba(46,47,46,0.6)';
    g.fillRect(x + 14, wy, 2, 30);
    g.fillRect(x, wy + 14, 30, 2);
    g.fillStyle = 'rgba(90,80,60,0.25)';
    g.fillRect(x, wy + 22, 30, 8);
  }
  // warning diamonds near both ends of the wall
  for (const dx of [x0 + 120, x1 - 120]) {
    const dy = y0 + 170;
    if (!solid(dx - 26, dy) || !solid(dx + 26, dy) || !solid(dx, dy - 26) || !solid(dx, dy + 26)) continue;
    g.save();
    g.translate(dx, dy);
    g.rotate(Math.PI / 4);
    rect(g, -17, -17, 34, 34, '#e8742f', INK, 2.5);
    rect(g, -9, -9, 18, 18, '#fdf2e0', INK, 1.5);
    g.restore();
  }
  // concrete plinth with a warning band
  // below the plinth the wall stands in the yard's concrete
  rect(g, x0, y1 - 34, w, 300, '#a39d92');
  stripes(g, x0, y1 - 44, w, 10);
  // side shading
  g.fillStyle = 'rgba(255,255,255,0.1)';
  g.fillRect(x0, y0, 6, y1 - y0);
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.fillRect(x1 - 10, y0, 10, y1 - y0);
}

// Roof edge: a dark steel cap with a highlight and warning ends.
export function roofCap(g, x0, x1, top) {
  const sh = g.createLinearGradient(0, top + 8, 0, top + 20);
  sh.addColorStop(0, 'rgba(0,0,0,0.3)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sh;
  g.fillRect(x0, top + 8, x1 - x0, 12);
  rect(g, x0 - 4, top - 2, x1 - x0 + 8, 10, '#4f5d61', INK, 3);
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.fillRect(x0 - 2, top, x1 - x0 + 4, 2);
  stripes(g, x0 - 2, top, 36, 6, 6);
  stripes(g, x1 - 34, top, 36, 6, 6);
}

// Inside the hall: dark wall, steel columns, two pipe runs with valves, hanging lamps.
export function hallInside(g, s, r0, r1) {
  const [x0, y0, x1, y1] = s.bb;
  const a = Math.max(x0, r0);
  const b = Math.min(x1, r1);
  if (b <= a) return;
  const h = y1 - y0;
  const wg = g.createLinearGradient(0, y0, 0, y1);
  wg.addColorStop(0, '#363c3f');
  wg.addColorStop(1, '#4a5154');
  g.fillStyle = wg;
  g.fillRect(a, y0, b - a, h);
  // back-wall panel lines
  g.fillStyle = 'rgba(255,255,255,0.035)';
  for (let x = Math.ceil(a / 40) * 40; x < b; x += 40) g.fillRect(x, y0, 2, h);
  if (h > 150) {
    // steel columns
    for (let x = Math.ceil((a + 60) / 180) * 180; x < b - 30; x += 180) {
      rect(g, x - 9, y0, 18, h, '#566064');
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(x - 9, y0, 3, h);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(x + 6, y0, 3, h);
      g.fillStyle = 'rgba(200,210,210,0.35)';
      for (let y = y0 + 20; y < y1; y += 40) g.fillRect(x - 6, y, 12, 2);
    }
    // pipe runs along the upper wall
    pipe(g, a, b, y0 + 46, 9, '#a5623a', '#c98557');
    pipe(g, a, b, y0 + 70, 5, '#3f7f7a', '#5aa39c');
    for (let x = Math.ceil((a + 100) / 260) * 260; x < b - 40; x += 260) valve(g, x, y0 + 46);
  }
  // hanging lamps with light cones
  const n = Math.max(1, Math.round((b - a) / 240));
  for (let k = 0; k < n; k++) {
    const cx = a + ((k + 0.5) * (b - a)) / n;
    const cone = g.createLinearGradient(0, y0 + 30, 0, y1);
    cone.addColorStop(0, 'rgba(255,236,190,0.32)');
    cone.addColorStop(1, 'rgba(255,236,190,0)');
    g.fillStyle = cone;
    g.beginPath();
    g.moveTo(cx - 10, y0 + 30);
    g.lineTo(cx + 10, y0 + 30);
    g.lineTo(cx + 70, y1);
    g.lineTo(cx - 70, y1);
    g.closePath();
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cx, y0);
    g.lineTo(cx, y0 + 20);
    g.stroke();
    g.fillStyle = '#3d4649';
    g.beginPath();
    g.moveTo(cx - 13, y0 + 31);
    g.lineTo(cx - 5, y0 + 20);
    g.lineTo(cx + 5, y0 + 20);
    g.lineTo(cx + 13, y0 + 31);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#fff4d6';
    g.fillRect(cx - 7, y0 + 30, 14, 3);
  }
}
function pipe(g, a, b, y, r, col, lit) {
  rect(g, a, y - r, b - a, r * 2, col);
  g.fillStyle = lit;
  g.fillRect(a, y - r + 2, b - a, Math.max(2, r * 0.5));
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(a, y + r - 3, b - a, 3);
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(a, y - r);
  g.lineTo(b, y - r);
  g.moveTo(a, y + r);
  g.lineTo(b, y + r);
  g.stroke();
  for (let x = Math.ceil(a / 90) * 90; x < b; x += 90) rect(g, x - 3, y - r - 3, 6, r * 2 + 6, col, INK, 1.6);
}
function valve(g, x, y) {
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x, y - 9);
  g.lineTo(x, y - 20);
  g.stroke();
  g.strokeStyle = '#c23b2e';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(x, y - 24, 7, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.moveTo(x - 7, y - 24);
  g.lineTo(x + 7, y - 24);
  g.moveTo(x, y - 31);
  g.lineTo(x, y - 17);
  g.stroke();
}

// Steel grating floor inside the hall.
export function grate(g, ax, ay, bx, by) {
  const y = Math.min(ay, by);
  rect(g, ax, y - 1, bx - ax, 8, '#6f797c');
  g.fillStyle = 'rgba(30,34,36,0.55)';
  for (let x = Math.ceil(ax / 8) * 8; x < bx - 2; x += 8) g.fillRect(x, y + 1, 4, 4);
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(ax, y - 1);
  g.lineTo(bx, y - 1);
  g.stroke();
}

// The press machine in the middle of the hall.
export function press(g, s) {
  const [x0, y0, x1, y1] = s.bb;
  const w = x1 - x0;
  const h = y1 - y0;
  rect(g, x0, y0, w, h, '#7c898d');
  // side columns and top beam
  rect(g, x0, y0, 16, h, '#59656a', INK, 2);
  rect(g, x1 - 16, y0, 16, h, '#59656a', INK, 2);
  stripes(g, x0, y0, w, 16, 8);
  // chrome ram
  const cg = g.createLinearGradient(x0 + w / 2 - 16, 0, x0 + w / 2 + 16, 0);
  cg.addColorStop(0, '#8d9799');
  cg.addColorStop(0.45, '#eef2f2');
  cg.addColorStop(1, '#7a8486');
  rect(g, x0 + w / 2 - 14, y0 + 16, 28, h * 0.45, cg, INK, 2);
  rect(g, x0 + w / 2 - 34, y0 + 16 + h * 0.45, 68, 10, '#4c575b', INK, 2);
  // control panel with lights and a gauge
  rect(g, x0 + 22, y1 - 34, 30, 24, '#3d4649', INK, 2);
  g.fillStyle = '#ff5a45';
  g.beginPath();
  g.arc(x0 + 30, y1 - 22, 3.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#5ff08a';
  g.beginPath();
  g.arc(x0 + 43, y1 - 22, 3.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#f4f1e8';
  g.beginPath();
  g.arc(x1 - 38, y1 - 22, 9, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.stroke();
  g.beginPath();
  g.moveTo(x1 - 38, y1 - 22);
  g.lineTo(x1 - 33, y1 - 27);
  g.stroke();
  rect(g, x0 - 4, y1 - 6, w + 8, 8, '#4c575b', INK, 2);
}

// Brick smokestack with red and white bands and a ladder.
export function stack(g, s) {
  const [x0, y0, x1, y1] = s.bb;
  const w = x1 - x0;
  rect(g, x0, y0, w, y1 - y0, '#9b5a44');
  g.fillStyle = '#7f4634';
  for (let y = y0 + 9, row = 0; y < y1; y += 9, row++) {
    g.fillRect(x0, y, w, 1.4);
    for (let x = x0 + (row % 2 ? 9 : 0); x < x1; x += 18) g.fillRect(x, y - 7.6, 1.4, 7.6);
  }
  for (const [by, col] of [[y0 + 6, '#d9473a'], [y0 + 22, '#f1ede4'], [y0 + 38, '#d9473a']]) rect(g, x0, by, w, 16, col);
  rect(g, x0 - 4, y0 - 2, w + 8, 8, '#3f3a38', INK, 2.5);
  // ladder
  g.strokeStyle = 'rgba(46,47,46,0.8)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(x0 + 8, y0 + 56);
  g.lineTo(x0 + 8, y1);
  g.moveTo(x0 + 18, y0 + 56);
  g.lineTo(x0 + 18, y1);
  for (let y = y0 + 62; y < y1; y += 10) { g.moveTo(x0 + 8, y); g.lineTo(x0 + 18, y); }
  g.stroke();
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.fillRect(x1 - 10, y0, 10, y1 - y0);
}

// Watch towers in the yards: a stack of shipping containers.
export function containers(g, s, groundY) {
  const [x0, y0, x1] = s.bb;
  const w = x1 - x0;
  const n = 3;
  const ch = (groundY - y0) / n;
  const cols = [['#c0523a', '#9a3e2b'], ['#3f7f9a', '#2f6278'], ['#d9a23a', '#b27f22']];
  for (let i = 0; i < n; i++) {
    const cy = y0 + i * ch;
    const [c, d] = cols[(i + s.seed) % 3];
    rect(g, x0, cy, w, ch, c);
    for (let x = x0 + 4; x < x1 - 2; x += 7) {
      g.fillStyle = 'rgba(255,255,255,0.14)';
      g.fillRect(x, cy + 4, 2, ch - 8);
      g.fillStyle = d;
      g.fillRect(x + 3, cy + 4, 2, ch - 8);
    }
    rect(g, x0, cy, w, 5, d);
    rect(g, x0, cy + ch - 5, w, 5, d);
    // door bars and corner castings
    g.fillStyle = 'rgba(46,47,46,0.7)';
    g.fillRect(x1 - 16, cy + 8, 2, ch - 16);
    g.fillRect(x1 - 9, cy + 8, 2, ch - 16);
    for (const [px, py] of [[x0, cy], [x1 - 6, cy], [x0, cy + ch - 6], [x1 - 6, cy + ch - 6]]) rect(g, px, py, 6, 6, '#3d3d3d');
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.strokeRect(x0, cy, w, ch);
  }
}

// Concrete yard: slabs, joints and oil stains.
export function yard(g, s) {
  const [x0, y0, x1, y1] = s.bb;
  rect(g, x0, y0, x1 - x0, y1 - y0, '#a59f95');
  g.fillStyle = 'rgba(0,0,0,0.1)';
  for (let x = Math.ceil(x0 / 110) * 110; x < x1; x += 110) g.fillRect(x, y0, 1.5, y1 - y0);
  const r = rng(s.seed + 9);
  for (let k = 0; k < (x1 - x0) / 160; k++) {
    g.fillStyle = 'rgba(40,36,32,0.16)';
    g.beginPath();
    g.ellipse(x0 + r() * (x1 - x0), y0 + 40 + r() * 60, 20 + r() * 30, 5 + r() * 6, 0, 0, Math.PI * 2);
    g.fill();
  }
  const sh = g.createLinearGradient(0, y0, 0, y1);
  sh.addColorStop(0, 'rgba(255,255,255,0.06)');
  sh.addColorStop(1, 'rgba(0,0,0,0.25)');
  g.fillStyle = sh;
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
}
// Yard top edge: a pale concrete curb with painted dashes.
export function curb(g, ax, ay, bx, by, r) {
  g.fillStyle = '#c7c1b5';
  g.beginPath();
  g.moveTo(ax, ay - 1);
  g.lineTo(bx, by - 1);
  g.lineTo(bx, by + 9);
  g.lineTo(ax, ay + 9);
  g.closePath();
  g.fill();
  if (r() < 0.5) {
    g.fillStyle = '#f0b62e';
    g.fillRect(ax + (bx - ax) * 0.2, Math.min(ay, by) + 2, (bx - ax) * 0.4, 3);
  }
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(ax, ay - 1);
  g.lineTo(bx, by - 1);
  g.stroke();
}

// Yard clutter: barrels, gas cylinders and crates.
export function yardProp(g, d) {
  g.save();
  g.translate(d.x, d.y);
  if (d.kind === 'drums') {
    for (const [dx, col] of [[-12, '#2f6d9a'], [12, '#b8402f']]) {
      rect(g, dx - 10, -28, 20, 28, col, INK, 2);
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.fillRect(dx - 7, -26, 3, 24);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(dx - 10, -20, 20, 2);
      g.fillRect(dx - 10, -9, 20, 2);
    }
  } else if (d.kind === 'cylinders') {
    for (const dx of [-8, 0, 8]) {
      rect(g, dx - 4, -30, 8, 30, '#d8d5cc', INK, 1.6);
      rect(g, dx - 2, -35, 4, 5, '#8d9497', INK, 1.2);
      g.fillStyle = '#5a9a5a';
      g.fillRect(dx - 4, -24, 8, 4);
    }
  } else {
    rect(g, -22, -6, 44, 6, '#8a6a45', INK, 1.6);
    rect(g, -18, -30, 26, 24, '#b88a55', INK, 2);
    rect(g, 6, -22, 16, 16, '#a67a48', INK, 2);
    g.strokeStyle = 'rgba(46,47,46,0.6)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(-18, -30);
    g.lineTo(8, -6);
    g.moveTo(8, -30);
    g.lineTo(-18, -6);
    g.stroke();
  }
  g.restore();
}

// Steel catwalk with a hand rail, for the factory's platforms (drawn every frame).
export function catwalk(g, r) {
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.beginPath();
  for (const x of [r.x + 6, r.x + r.w - 6]) {
    g.moveTo(x, r.y);
    g.lineTo(x, r.y - 70);
  }
  g.stroke();
  // rail posts and rail
  g.strokeStyle = '#d9a23a';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(r.x + 2, r.y - 18);
  g.lineTo(r.x + r.w - 2, r.y - 18);
  for (let x = r.x + 4; x <= r.x + r.w - 2; x += 30) {
    g.moveTo(x, r.y);
    g.lineTo(x, r.y - 18);
  }
  g.stroke();
  rect(g, r.x, r.y, r.w, r.h, '#6f797c');
  g.fillStyle = 'rgba(30,34,36,0.6)';
  for (let x = r.x + 4; x < r.x + r.w - 4; x += 7) g.fillRect(x, r.y + 3, 3, r.h - 6);
  g.fillStyle = 'rgba(255,255,255,0.3)';
  g.fillRect(r.x, r.y + 1, r.w, 1.5);
  g.strokeStyle = INK;
  g.lineWidth = 2.5;
  g.strokeRect(r.x, r.y, r.w, r.h);
}
