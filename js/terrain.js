// Natural terrain: polygon shapes rasterised into a collision mask, plus chunked rendering.
import { rng } from './art.js';

export const CELL = 6;

export function makeMask(w, h) {
  const cols = Math.ceil(w / CELL);
  const rows = Math.ceil(h / CELL);
  return { cs: CELL, cols, rows, w, h, mask: new Uint8Array(cols * rows) };
}

// Scanline fill (even-odd) of a polygon into the mask.
export function rasterPoly(T, pts, val) {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of pts) { if (y < minY) minY = y; if (y > maxY) maxY = y; }
  const r0 = Math.max(0, Math.floor(minY / T.cs));
  const r1 = Math.min(T.rows - 1, Math.ceil(maxY / T.cs));
  const xs = [];
  for (let r = r0; r <= r1; r++) {
    const y = (r + 0.5) * T.cs;
    xs.length = 0;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[j];
      const [bx, by] = pts[i];
      if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const c0 = Math.max(0, Math.ceil(xs[k] / T.cs - 0.5));
      const c1 = Math.min(T.cols - 1, Math.floor(xs[k + 1] / T.cs - 0.5));
      for (let c = c0; c <= c1; c++) T.mask[r * T.cols + c] = val;
    }
  }
}

export function solidAt(T, x, y) {
  if (x < 0 || x >= T.w) return true;
  if (y < 0) return false;
  if (y >= T.h) return true;
  return T.mask[((y / T.cs) | 0) * T.cols + ((x / T.cs) | 0)] === 1;
}

// ---------- shape builders (return point lists, clockwise in screen space) ----------
function wobble(r, amp) {
  const p1 = r() * 6;
  const p2 = r() * 6;
  const f1 = 0.01 + r() * 0.02;
  const f2 = 0.04 + r() * 0.05;
  return (t) => amp * (0.65 * Math.sin(t * f1 + p1) + 0.35 * Math.sin(t * f2 + p2));
}

// Floating island: mostly flat grassy top, rocky body tapering to a point underneath.
export function island(x0, x1, top, depth, seed) {
  const r = rng(seed);
  const w = wobble(r, 7);
  const pts = [];
  const step = 18;
  for (let x = x0; x <= x1; x += step) pts.push([x, top + w(x) + (x === x0 || x + step > x1 ? 10 : 0)]);
  const cx = (x0 + x1) / 2;
  const n = 14;
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const ang = k * Math.PI;
    const rx = (x1 - x0) / 2;
    const tip = Math.pow(Math.sin(ang), 0.7);
    const jag = (r() - 0.5) * 22;
    pts.push([cx + Math.cos(ang) * rx * (1 - 0.35 * Math.sin(ang)) + jag * 0.4, top + 12 + tip * depth + jag]);
  }
  return pts;
}

// Ground with a height function y(x), filled down to the bottom of the map.
export function groundPoly(x0, x1, bottom, yAt) {
  const pts = [[x0, bottom]];
  for (let x = x0; x <= x1; x += 16) pts.push([x, yAt(x)]);
  pts.push([x1, yAt(x1)], [x1, bottom]);
  return pts;
}

// Wobbly rock column from top to bottom.
export function pillar(cx, top, bottom, width, seed) {
  const r = rng(seed);
  const w = wobble(r, 10);
  const left = [];
  const right = [];
  for (let y = top; y <= bottom; y += 22) {
    left.push([cx - width / 2 + w(y), y]);
    right.push([cx + width / 2 + w(y + 300), y]);
  }
  const cap = [[cx - width / 2 - 6, top + 4], [cx, top - 8], [cx + width / 2 + 6, top + 4]];
  return [...cap, ...right, ...left.reverse()];
}

export function mirrorPts(pts, W) {
  return pts.map(([x, y]) => [W - x, y]).reverse();
}

// ---------- rendering ----------
const CHUNK = 512;

function edgeNormals(T, pts) {
  // outward normal per edge, found by probing the mask on either side
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % pts.length];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    let nx = dy / len;
    let ny = -dx / len;
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    if (solidAt(T, mx + nx * 9, my + ny * 9) && !solidAt(T, mx - nx * 9, my - ny * 9)) { nx = -nx; ny = -ny; }
    out.push([nx, ny]);
  }
  return out;
}

function pathOf(g, pts) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
}

// Faceted cartoon rock: irregular outline, a lit top facet and a dark ink line.
function stone(g, x, y, rad, r, fill, line, lit = '#c9c3b6') {
  const n = 5 + ((r() * 3) | 0);
  const a0 = r() * 6;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * Math.PI * 2;
    const rr = rad * (0.72 + r() * 0.4);
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.82]);
  }
  g.beginPath();
  pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  // lit facet: the upper-left part of the rock catches the sky
  g.save();
  g.clip();
  g.fillStyle = lit;
  g.beginPath();
  g.moveTo(x - rad * 1.2, y - rad * 1.2);
  g.lineTo(x + rad * 0.5, y - rad * 1.2);
  g.lineTo(x - rad * 0.15, y + rad * 0.05);
  g.lineTo(x - rad * 1.2, y + rad * 0.25);
  g.closePath();
  g.fill();
  g.restore();
  g.beginPath();
  pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
  g.closePath();
  g.strokeStyle = line;
  g.lineWidth = Math.max(1.6, rad * 0.16);
  g.lineJoin = 'round';
  g.stroke();
}

function bush(g, x, y, s, r, dark, light) {
  const blobs = [[-14, -6, 13], [0, -12, 16], [14, -6, 12], [-6, -2, 11], [8, -1, 10]];
  for (const [bx, by, br] of blobs) {
    g.fillStyle = by < -8 ? light : dark;
    g.beginPath();
    g.arc(x + bx * s, y + by * s, br * s * (0.9 + r() * 0.2), 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.beginPath();
  g.arc(x - 2 * s, y - 18 * s, 6 * s, 0, Math.PI * 2);
  g.fill();
}

function palm(g, x, y, h, r) {
  // curved trunk
  const lean = (r() - 0.5) * 50;
  g.strokeStyle = '#6b5236';
  g.lineWidth = 9;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + lean * 0.2, y - h * 0.5, x + lean, y - h);
  g.stroke();
  g.strokeStyle = 'rgba(40,28,16,0.45)';
  g.lineWidth = 2;
  for (let k = 1; k < 8; k++) {
    const t = k / 8;
    const px = x + lean * t * t;
    const py = y - h * t;
    g.beginPath();
    g.moveTo(px - 4, py);
    g.lineTo(px + 4, py + 2);
    g.stroke();
  }
  // fronds
  const tx = x + lean;
  const ty = y - h;
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.5 + (r() - 0.5) * 0.2;
    const L = 42 + r() * 18;
    const ex = tx + Math.cos(a) * L;
    const ey = ty + Math.sin(a) * L * 0.55 + L * 0.35;
    g.fillStyle = i % 2 ? '#4f8a35' : '#5f9e40';
    g.beginPath();
    g.moveTo(tx, ty);
    g.quadraticCurveTo((tx + ex) / 2 + Math.sin(a) * 10, (ty + ey) / 2 - 14, ex, ey);
    g.quadraticCurveTo((tx + ex) / 2 - Math.sin(a) * 6, (ty + ey) / 2 + 2, tx, ty);
    g.fill();
    g.strokeStyle = '#2f4a24';
    g.lineWidth = 1.5;
    g.stroke();
  }
}

// Build everything that is drawn once per map: per-shape render data.
export function prepareTerrain(map) {
  const T = map.terrain;
  const shapes = map.shapes.map((s, i) => ({ ...s, normals: edgeNormals(T, s.pts), seed: 101 + i * 37 }));
  // decor on upward-facing grassy edges
  const decor = [];
  const r = rng(map.name.length * 53 + 11);
  for (const s of shapes) {
    if (s.carve) continue;
    for (let i = 0; i < s.pts.length; i++) {
      const [nx, ny] = s.normals[i];
      if (ny > -0.85) continue;
      const [ax, ay] = s.pts[i];
      const [bx] = s.pts[(i + 1) % s.pts.length];
      if (Math.abs(bx - ax) < 10) continue;
      const roll = r();
      if (roll < 0.05) decor.push({ kind: 'palm', x: ax, y: ay + 6, h: 110 + r() * 70 });
      else if (roll < 0.17) decor.push({ kind: 'bush', x: ax, y: ay + 8, s: 0.7 + r() * 0.6 });
    }
  }
  map.render = { shapes, decor, chunks: new Map() };
}

function renderChunk(map, cx, cy, makeCanvas) {
  const T = map.terrain;
  const R = map.render;
  const c = makeCanvas(CHUNK, CHUNK);
  const g = c.getContext('2d');
  g.translate(-cx * CHUNK, -cy * CHUNK);
  const x0 = cx * CHUNK;
  const y0 = cy * CHUNK;
  const inChunk = (bb) => bb[2] >= x0 - 120 && bb[0] <= x0 + CHUNK + 120 && bb[3] >= y0 - 220 && bb[1] <= y0 + CHUNK + 120;

  // decor behind the terrain (palms and bushes are planted into the ground)
  for (const d of R.decor) {
    if (d.x < x0 - 160 || d.x > x0 + CHUNK + 160 || d.y < y0 - 40 || d.y - 220 > y0 + CHUNK) continue;
    const rr = rng(Math.round(d.x * 7 + d.y));
    if (d.kind === 'palm') palm(g, d.x, d.y, d.h, rr);
  }

  const INK = '#2a2219';
  for (const s of R.shapes) {
    if (!inChunk(s.bb)) continue;
    const r = rng(s.seed);
    const w = s.bb[2] - s.bb[0];
    const h = s.bb[3] - s.bb[1];
    pathOf(g, s.pts);
    if (s.carve) {
      // cave: deep shadow toward the back, rocks studding the walls
      const cg = g.createLinearGradient(0, s.bb[1], 0, s.bb[3]);
      cg.addColorStop(0, '#2b2219');
      cg.addColorStop(0.5, '#3d3127');
      cg.addColorStop(1, '#2b2219');
      g.fillStyle = cg;
      g.fill();
      g.save();
      g.clip();
      for (let k = 0; k < w / 26; k++) {
        const px = s.bb[0] + r() * w;
        const py = s.bb[1] + r() * h;
        stone(g, px, py, 6 + r() * 9, r, '#4e463d', '#1c1712', '#655c51');
      }
      const vg = g.createLinearGradient(0, s.bb[1], 0, s.bb[1] + h * 0.4);
      vg.addColorStop(0, 'rgba(0,0,0,0.45)');
      vg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = vg;
      g.fillRect(s.bb[0], s.bb[1], w, h * 0.4);
      g.restore();
      pathOf(g, s.pts);
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.stroke();
      continue;
    }
    // earth body: dark jungle soil, lighter toward the sunlit top
    const bg = g.createLinearGradient(0, s.bb[1], 0, s.bb[3]);
    bg.addColorStop(0, '#7a6449');
    bg.addColorStop(0.4, '#5e4c38');
    bg.addColorStop(1, '#45372a');
    g.fillStyle = bg;
    g.fill();
    g.save();
    g.clip();
    // buried stones and pebbles
    const area = w * h;
    const count = Math.min(420, area / 2600);
    for (let k = 0; k < count; k++) {
      const px = s.bb[0] + r() * w;
      const py = s.bb[1] + r() * h;
      const rad = 4 + r() * 9;
      if (px < x0 - 30 || px > x0 + CHUNK + 30 || py < y0 - 30 || py > y0 + CHUNK + 30) continue;
      if (r() < 0.55) stone(g, px, py, rad, r, '#8b857a', '#2f2820', '#aaa397');
      else {
        g.fillStyle = r() < 0.5 ? 'rgba(30,20,12,0.35)' : 'rgba(255,230,190,0.12)';
        g.beginPath();
        g.ellipse(px, py, rad * 0.7, rad * 0.45, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    // rocky crust: bigger rocks packed just inside every edge
    for (let i = 0; i < s.pts.length; i++) {
      const [nx, ny] = s.normals[i];
      const [ax, ay] = s.pts[i];
      const [bx, by] = s.pts[(i + 1) % s.pts.length];
      const len = Math.hypot(bx - ax, by - ay);
      const n = Math.max(1, Math.round(len / 24));
      for (let k = 0; k < n; k++) {
        const t = (k + r()) / n;
        const px = ax + (bx - ax) * t - nx * (12 + r() * 8);
        const py = ay + (by - ay) * t - ny * (12 + r() * 8);
        if (px < x0 - 40 || px > x0 + CHUNK + 40 || py < y0 - 40 || py > y0 + CHUNK + 40) continue;
        stone(g, px, py, 9 + r() * 7, r, '#a19b8f', '#2c251d', '#c8c2b5');
      }
    }
    // inner rim shadow gives the landmass thickness
    g.strokeStyle = 'rgba(20,12,6,0.35)';
    g.lineWidth = 10;
    pathOf(g, s.pts);
    g.stroke();
    g.restore();
    // thick ink outline
    pathOf(g, s.pts);
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.lineJoin = 'round';
    g.stroke();

    // roots and vines hanging from undersides
    for (let i = 0; i < s.pts.length; i++) {
      const [nx, ny] = s.normals[i];
      if (ny < 0.6) continue;
      const [ax, ay] = s.pts[i];
      const [bx, by] = s.pts[(i + 1) % s.pts.length];
      const len = Math.hypot(bx - ax, by - ay);
      for (let k = 0; k < len / 70; k++) {
        if (r() < 0.45) continue;
        const t = r();
        const px = ax + (bx - ax) * t;
        const py = ay + (by - ay) * t;
        const L = 18 + r() * 46;
        const sway = (r() - 0.5) * 16;
        g.strokeStyle = INK;
        g.lineWidth = 4.5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(px, py);
        g.quadraticCurveTo(px + sway, py + L * 0.6, px + sway * 0.4, py + L);
        g.stroke();
        g.strokeStyle = '#4f7c34';
        g.lineWidth = 2.2;
        g.stroke();
        for (let q = 1; q < 4; q++) {
          const ly = py + (L * q) / 4;
          const lx = px + sway * (q / 4) * 0.8;
          g.fillStyle = '#5f9a3d';
          g.beginPath();
          g.ellipse(lx + (q % 2 ? 4 : -4), ly, 4, 2.2, q % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
          g.fill();
        }
      }
    }

    // spiky grass on upward-facing edges, inked like everything else
    for (let i = 0; i < s.pts.length; i++) {
      const [nx, ny] = s.normals[i];
      if (ny > -0.45) continue;
      const [ax, ay] = s.pts[i];
      const [bx, by] = s.pts[(i + 1) % s.pts.length];
      const len = Math.hypot(bx - ax, by - ay);
      const tx = (bx - ax) / (len || 1);
      const ty = (by - ay) / (len || 1);
      // sod strip
      g.lineCap = 'round';
      g.strokeStyle = INK;
      g.lineWidth = 15;
      g.beginPath();
      g.moveTo(ax - nx * 4, ay - ny * 4);
      g.lineTo(bx - nx * 4, by - ny * 4);
      g.stroke();
      g.strokeStyle = '#4c8a32';
      g.lineWidth = 10;
      g.stroke();
      // blades: alternating tall and short spikes pointing outward
      const blades = Math.max(2, Math.round(len / 9));
      const pts = [];
      for (let k = 0; k <= blades; k++) {
        const t = k / blades;
        const px = ax + (bx - ax) * t;
        const py = ay + (by - ay) * t;
        const hgt = k % 2 ? 5 + r() * 4 : 11 + r() * 8;
        const lean = (r() - 0.3) * 4;
        pts.push([px - nx * 1, py - ny * 1]);
        if (k < blades) pts.push([px + tx * 4.5 + nx * hgt + tx * lean, py + ty * 4.5 + ny * hgt + ty * lean]);
      }
      g.beginPath();
      pts.forEach(([px, py], j) => (j ? g.lineTo(px, py) : g.moveTo(px, py)));
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.lineJoin = 'round';
      g.stroke();
      g.fillStyle = '#6cb845';
      g.fill();
      // highlight along the blade tips
      g.strokeStyle = 'rgba(200,255,150,0.35)';
      g.lineWidth = 1;
      g.stroke();
    }
  }

  // bushes in front of the grass line
  for (const d of R.decor) {
    if (d.kind !== 'bush' || d.x < x0 - 60 || d.x > x0 + CHUNK + 60 || d.y < y0 - 40 || d.y > y0 + CHUNK + 40) continue;
    bush(g, d.x, d.y, d.s, rng(Math.round(d.x * 3 + d.y)), '#4c8436', '#5e9c42');
  }
  return c;
}

// Draw the visible part of the terrain, creating chunk images on demand.
export function drawTerrain(ctx, map, view, makeCanvas, budget = 2) {
  const R = map.render;
  const c0 = Math.max(0, Math.floor(view.x0 / CHUNK));
  const c1 = Math.floor(view.x1 / CHUNK);
  const r0 = Math.max(0, Math.floor(view.y0 / CHUNK));
  const r1 = Math.floor(view.y1 / CHUNK);
  for (let cy = r0; cy <= r1; cy++) {
    for (let cx = c0; cx <= c1; cx++) {
      const key = cx + ',' + cy;
      let ch = R.chunks.get(key);
      if (ch === undefined) {
        if (budget <= 0) continue;
        budget--;
        ch = chunkHasContent(map, cx, cy) ? renderChunk(map, cx, cy, makeCanvas) : null;
        R.chunks.set(key, ch);
      }
      if (ch) ctx.drawImage(ch, cx * CHUNK, cy * CHUNK);
    }
  }
  return budget;
}

function chunkHasContent(map, cx, cy) {
  const x0 = cx * CHUNK - 160;
  const y0 = cy * CHUNK - 240;
  const x1 = x0 + CHUNK + 320;
  const y1 = y0 + CHUNK + 400;
  return map.render.shapes.some((s) => s.bb[2] >= x0 && s.bb[0] <= x1 && s.bb[3] >= y0 && s.bb[1] <= y1);
}

// Render every chunk up front (used behind the loading screen).
export function warmTerrain(map, makeCanvas) {
  const cols = Math.ceil(map.w / CHUNK);
  const rows = Math.ceil(map.h / CHUNK);
  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      const key = cx + ',' + cy;
      if (!map.render.chunks.has(key)) map.render.chunks.set(key, chunkHasContent(map, cx, cy) ? renderChunk(map, cx, cy, makeCanvas) : null);
    }
  }
}

export function bboxOf(pts) {
  let a = Infinity;
  let b = Infinity;
  let c = -Infinity;
  let d = -Infinity;
  for (const [x, y] of pts) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; }
  return [a, b, c, d];
}
