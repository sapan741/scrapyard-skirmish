// Natural terrain: polygon shapes rasterised into a collision mask, plus chunked rendering.
import { rng } from './art.js';
import { IMG, tilePattern } from './sprites.js';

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
const CHUNK_RES = 1.5; // canvas pixels per world unit, so terrain stays sharp on dense screens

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

// An edge is buried when the ground just outside its middle is solid (it sits inside other rock).
function buried(T, a, b, n) {
  const mx = (a[0] + b[0]) / 2 + n[0] * 8;
  const my = (a[1] + b[1]) / 2 + n[1] * 8;
  return solidAt(T, mx, my);
}

function pathOf(g, pts) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
}

const INK = '#363645';
const GRASS = '#2fc25b';
const GRASS_LIT = '#5be07e';
const TEX = 48; // world units covered by one ground texture tile
const STRIP = 20; // world height of the metal trim strip

// Decor sprites: image key and world height; all stand on the surface.
const DECOR = {
  bush: { img: 'bush', h: 34 },
  grass: { img: 'grass', h: 22 },
  stone: { img: 'stone', h: 24 },
  crate: { img: 'crate', h: 28 },
  fence: { img: 'fence', h: 34 },
  mushroom: { img: 'mushroomRed', h: 22 },
};

function drawDecor(g, d) {
  const def = DECOR[d.kind];
  const im = def && IMG[def.img];
  if (!im || im.stub || !im.width) return;
  const h = def.h * d.s;
  const w = (im.width / im.height) * h;
  g.save();
  g.translate(d.x, d.y);
  g.rotate(d.a || 0);
  if (d.flip) g.scale(-1, 1);
  g.drawImage(im, -w / 2, -h + 2, w, h);
  g.restore();
}

// Edge from a to b oriented so local +y points into the ground.
function edgeFrame(a, b, n) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let [p, q] = [a, b];
  const tx = (b[0] - a[0]) / len;
  const ty = (b[1] - a[1]) / len;
  if (-ty * n[0] + tx * n[1] > 0) [p, q] = [b, a];
  return { p, ang: Math.atan2(q[1] - p[1], q[0] - p[0]), len };
}

// Riveted steel plates laid along one top edge.
function metalTrim(g, a, b, n) {
  const im = IMG.metalTop;
  const pat = tilePattern(g, im, STRIP * 1.6);
  const { p, ang, len } = edgeFrame(a, b, n);
  g.save();
  g.translate(p[0], p[1]);
  g.rotate(ang);
  g.beginPath();
  g.rect(-1, -3, len + 2, STRIP);
  g.fillStyle = pat || '#b8c4c4';
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 2.5;
  g.stroke();
  g.restore();
}

// Grass band following all exposed top edges of a shape as one smooth stroke.
function grassBand(g, s, T) {
  const runs = [];
  let run = null;
  for (let i = 0; i < s.pts.length; i++) {
    const a = s.pts[i];
    const b = s.pts[(i + 1) % s.pts.length];
    const n = s.normals[i];
    if (n[1] > -0.45 || buried(T, a, b, n)) { run = null; continue; }
    const off = (pt) => [pt[0] - n[0] * 5, pt[1] - n[1] * 5];
    if (!run) { run = [off(a)]; runs.push(run); }
    run.push(off(b));
  }
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const [w, col] of [[17, INK], [12, GRASS]]) {
    g.beginPath();
    for (const r of runs) r.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.strokeStyle = col;
    g.lineWidth = w;
    g.stroke();
  }
  g.beginPath();
  for (const r of runs) r.forEach(([x, y], k) => (k ? g.lineTo(x, y - 3) : g.moveTo(x, y - 3)));
  g.strokeStyle = GRASS_LIT;
  g.lineWidth = 3;
  g.stroke();
}

// Build everything that is drawn once per map: per-shape render data.
export function prepareTerrain(map) {
  const T = map.terrain;
  const shapes = map.shapes.map((s, i) => {
    const out = { ...s, normals: edgeNormals(T, s.pts), seed: 101 + i * 37 };
    const bb = bboxOf(s.pts);
    // floating landmasses alternate between rusted plating and grass on top
    out.crust = bb[3] < map.h - 60 && i % 2 === 0 ? 'metal' : 'grass';
    return out;
  });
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
      if (solidAt(T, ax + (bx - ax) * 0.5, ay - 10)) continue;
      const roll = r();
      const x = ax + (bx - ax) * r();
      const y = ay + (s.pts[(i + 1) % s.pts.length][1] - ay) * ((x - ax) / (bx - ax || 1));
      const flip = r() < 0.5;
      const sc = 0.8 + r() * 0.5;
      const kind = roll < 0.06 ? 'bush' : roll < 0.16 ? 'grass' : roll < 0.2 ? 'stone' : roll < 0.22 ? 'crate' : roll < 0.24 ? 'fence' : roll < 0.26 ? 'mushroom' : null;
      if (kind) decor.push({ kind, x, y: y + (kind === 'crate' ? 1 : 3), s: sc, flip, back: kind === 'fence' || kind === 'bush', a: kind === 'crate' ? 0 : Math.atan2(s.pts[(i + 1) % s.pts.length][1] - ay, bx - ax) * 0.6 });
    }
  }
  map.render = { shapes, decor, chunks: new Map() };
}

function renderChunk(map, cx, cy, makeCanvas) {
  const T = map.terrain;
  const R = map.render;
  const c = makeCanvas(CHUNK * CHUNK_RES, CHUNK * CHUNK_RES);
  const g = c.getContext('2d');
  g.scale(CHUNK_RES, CHUNK_RES);
  g.translate(-cx * CHUNK, -cy * CHUNK);
  const x0 = cx * CHUNK;
  const y0 = cy * CHUNK;
  const inChunk = (bb) => bb[2] >= x0 - 120 && bb[0] <= x0 + CHUNK + 120 && bb[3] >= y0 - 220 && bb[1] <= y0 + CHUNK + 120;
  const near = (d, pad) => d.x > x0 - pad && d.x < x0 + CHUNK + pad && d.y > y0 - 40 && d.y - 60 < y0 + CHUNK;

  for (const d of R.decor) if (d.back && near(d, 80)) drawDecor(g, d);

  const dirt = tilePattern(g, IMG.dirt, TEX);
  const rock = tilePattern(g, IMG.rock, TEX);
  for (const s of R.shapes) {
    if (!inChunk(s.bb)) continue;
    const h = s.bb[3] - s.bb[1];
    pathOf(g, s.pts);
    if (s.carve) {
      // open to the sky outside the roof: cut the rock away; under the roof: dark cave wall
      const [r0, r1] = s.roof || [s.bb[0], s.bb[2]];
      g.save();
      g.beginPath();
      g.rect(s.bb[0] - 4, s.bb[1] - 4, r0 - s.bb[0] + 4, s.bb[3] - s.bb[1] + 8);
      g.rect(r1, s.bb[1] - 4, s.bb[2] - r1 + 4, s.bb[3] - s.bb[1] + 8);
      g.clip();
      pathOf(g, s.pts);
      g.globalCompositeOperation = 'destination-out';
      g.fill();
      g.restore();
      g.save();
      g.beginPath();
      g.rect(r0, s.bb[1] - 4, r1 - r0, s.bb[3] - s.bb[1] + 8);
      g.clip();
      pathOf(g, s.pts);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = dirt || '#c96f3f';
      g.fill();
      g.fillStyle = 'rgba(28,22,34,0.55)';
      g.fill();
      g.restore();
      g.save();
      pathOf(g, s.pts);
      g.globalCompositeOperation = 'source-atop';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.stroke();
      g.restore();
      continue;
    }
    g.fillStyle = (s.crust === 'metal' ? rock : dirt) || (s.crust === 'metal' ? '#c9ccd0' : '#e08a55');
    g.fill();
    // gentle depth: a touch darker toward the bottom of each landmass
    g.save();
    g.clip();
    const sh = g.createLinearGradient(0, s.bb[1], 0, s.bb[3]);
    sh.addColorStop(0, 'rgba(0,0,0,0)');
    sh.addColorStop(1, `rgba(40,20,30,${h > 300 ? 0.28 : 0.18})`);
    g.fillStyle = sh;
    g.fillRect(s.bb[0], s.bb[1], s.bb[2] - s.bb[0], h);
    g.restore();
    g.beginPath();
    for (let i = 0; i < s.pts.length; i++) {
      const a = s.pts[i];
      const b = s.pts[(i + 1) % s.pts.length];
      if (buried(T, a, b, s.normals[i])) continue;
      g.moveTo(a[0], a[1]);
      g.lineTo(b[0], b[1]);
    }
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.stroke();

    if (s.crust === 'metal') {
      for (let i = 0; i < s.pts.length; i++) {
        const a = s.pts[i];
        const b = s.pts[(i + 1) % s.pts.length];
        if (s.normals[i][1] > -0.45 || buried(T, a, b, s.normals[i])) continue;
        metalTrim(g, a, b, s.normals[i]);
      }
    } else grassBand(g, s, T);
  }

  for (const d of R.decor) if (!d.back && near(d, 60)) drawDecor(g, d);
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
      if (ch) ctx.drawImage(ch, cx * CHUNK, cy * CHUNK, CHUNK, CHUNK);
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
