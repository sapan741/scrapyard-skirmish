// Natural terrain: polygon shapes rasterised into a collision mask, plus chunked rendering.
import { rng } from './art.js';
import { clamp } from './util.js';
import * as City from './city.js';
import * as Factory from './factory.js';
import * as Mine from './mine.js';
import * as Jungle from './jungle.js';
import * as Temple from './temple.js';
import * as Baoli from './baoli.js';
import * as Ocean from './ocean.js';
import * as Lanka from './lanka.js';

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
// Ground palette: warm grey rock, pale outlined stones, cool dark caves.
export const ROCK = '#9a9283';
export const CAVE = '#454c50';
const STONE = '#cdc7ba';
const STONE_LIT = '#e4e0d6';
const PEBBLE = '#7e776a';
const CHUNK_RES = 2; // canvas pixels per world unit, so terrain stays sharp on dense phone screens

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
  g.strokeStyle = '#7a6a58';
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
    g.fillStyle = i % 2 ? '#5d9650' : '#6aa35b';
    g.beginPath();
    g.moveTo(tx, ty);
    g.quadraticCurveTo((tx + ex) / 2 + Math.sin(a) * 10, (ty + ey) / 2 - 14, ex, ey);
    g.quadraticCurveTo((tx + ex) / 2 - Math.sin(a) * 6, (ty + ey) / 2 + 2, tx, ty);
    g.fill();
    g.strokeStyle = '#2e3b2c';
    g.lineWidth = 1.5;
    g.stroke();
  }
}

// Build everything that is drawn once per map: per-shape render data.
export function prepareTerrain(map) {
  const T = map.terrain;
  const shapes = map.shapes.map((s, i) => {
    const out = { ...s, normals: edgeNormals(T, s.pts), seed: 101 + i * 37 };
    const bb = bboxOf(s.pts);
    // Floating landmasses on natural/Ramayana maps stay natural grass/stone instead of rusted metal.
    out.crust = s.carve ? s.crust : s.crust || (['jungle', 'temple', 'baoli', 'ocean', 'lanka'].includes(map.style) ? 'grass' : bb[3] < map.h - 60 && i % 2 === 0 ? 'metal' : 'grass');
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
      if (!solidAt(T, ax + (bx - ax) * 0.5, ay + 8)) continue; // edge over a cut-away gap
      const roll = r();
      if (s.crust === 'metal' && roll < 0.11) continue;
      if (map.style === 'temple' || map.style === 'baoli' || map.style === 'lanka') {
        if (map.style !== 'lanka' && roll < 0.08) decor.push({ kind: 'fern', x: ax + (bx - ax) * 0.5, y: ay + 2, s: 0.7 + r() * 0.4 });
        else if (map.style !== 'lanka' && roll < 0.14) decor.push({ kind: 'flowers', x: ax + (bx - ax) * 0.5, y: ay + 2, s: 0.8 + r() * 0.3 });
        continue;
      }
      if (roll < 0.035) decor.push({ kind: map.style === 'ocean' ? 'palm' : 'tree', x: ax, y: ay + 6, h: (map.style === 'ocean' ? 110 : 56) + r() * (map.style === 'ocean' ? 55 : 28) });
      else if (roll < 0.11 && map.style !== 'mine') decor.push({ kind: 'bush', x: ax, y: ay + 8, s: 0.7 + r() * 0.6 });
      else if ((map.style === 'jungle' || map.style === 'ocean') && roll < 0.3) decor.push({ kind: 'fern', x: ax + (bx - ax) * 0.5, y: ay + 3, s: 0.8 + r() * 0.5 });
      else if (map.style === 'jungle' && roll < 0.38) decor.push({ kind: 'flowers', x: ax + (bx - ax) * 0.5, y: ay + 2, s: 0.9 + r() * 0.4 });
      else if (map.style !== 'jungle' && map.style !== 'ocean' && roll < 0.2) decor.push({ kind: ['tires', 'barrel', 'beam'][(r() * 3) | 0], x: ax + (bx - ax) * 0.5, y: ay + 4, s: 0.8 + r() * 0.4, a: (r() - 0.5) * 0.5 });
    }
  }
  // tunnel floors follow the map's style: metal on built maps, grass on rocky ones
  const caveCrust = map.theme && map.theme.windows ? 'metal' : 'grass';
  const city = map.style === 'city';
  let streetY = map.h;
  if (city) {
    // roles: the full-width ground is the street, a floating shape is the helipad slab
    for (const s of shapes) {
      if (s.carve) continue;
      s.role = s.bb[0] <= 0 && s.bb[2] >= map.w ? 'street' : s.bb[3] < map.h - 60 ? 'slab' : 'building';
      if (s.role === 'street') streetY = s.bb[1];
    }
    decor.length = 0;
    const rc = rng(map.name.length * 97 + 5);
    for (const s of shapes) {
      if (s.role !== 'building') continue;
      // a couple of props per roof, kept off the edges
      const n = Math.max(1, Math.round((s.bb[2] - s.bb[0]) / 140));
      for (let k = 0; k < n; k++) {
        const roll = rc();
        const kind = roll < 0.4 ? 'ac' : roll < 0.65 ? 'vent' : roll < 0.85 ? 'antenna' : 'tank';
        const x = s.bb[0] + 24 + rc() * (s.bb[2] - s.bb[0] - 48);
        decor.push({ city: true, kind, x, y: s.bb[1] - 2 });
      }
    }
  }
  let groundY = map.h;
  const pits = [];
  const smokers = [];
  // placed props [x, kind, probeY]: stand on the first surface below probeY
  const top = (x, probe = 200) => { let y = probe; while (y < map.h && !solidAt(map.terrain, x, y)) y += 2; return y; };
  if (map.style === 'mine') for (const [x, kind, probe] of map.props || []) decor.push({ fac: true, kind, x, y: top(x, probe) + 1 });
  if (map.style === 'factory') {
    decor.length = 0;
    for (const s of shapes) {
      if (s.role === 'yard') groundY = s.bb[1] + 4;
      if (s.role === 'stack') smokers.push([(s.bb[0] + s.bb[2]) / 2, s.bb[1]]);
    }
    for (const hz of map.hazards || []) pits.push({ x0: hz.x - 6, x1: hz.x + hz.w + 6, top: groundY - 4, depth: 70 });
    for (const [x, kind] of map.props || []) decor.push({ fac: true, kind, x, y: top(x) + 1 });
  }
  if (map.style === 'jungle') {
    map.waterfalls = (map.props || []).filter((p) => p[0] === 'waterfall').map(([, x, y, h]) => ({ x, y, h }));
  }
  if (map.style === 'temple' || map.style === 'baoli' || map.style === 'lanka') {
    const diyas = [];
    const braziers = [];
    let shrine = null;
    for (const [kind, x, probe] of map.props || []) {
      const py = top(x, probe ?? 200);
      if (kind === 'shrine') shrine = { x, y: py };
      else if (kind === 'diya') diyas.push({ x, y: py });
      else if (kind === 'brazier') braziers.push({ x, y: py });
      else decor.push({ fac: true, kind, x, y: py + 1 });
    }
    map.shrine = shrine;
    map.diyas = diyas;
    map.braziers = braziers;
  }
  if (map.style === 'ocean') {
    for (const [kind, x, probe] of map.props || []) {
      const py = top(x, probe ?? 200);
      decor.push({ fac: true, kind, x, y: py + 1 });
    }
  }
  map.smokers = smokers;
  map.render = { shapes, decor, chunks: new Map(), caveCrust, city, streetY, style: map.style, groundY, pits, seaY: map.seaY || 0, poolTop: map.pool ? map.pool.y : 0 };
}

// Background scrapyard props: purely visual, drawn behind soldiers.
function prop(g, d) {
  g.save();
  g.translate(d.x, d.y);
  g.scale(d.s, d.s);
  g.lineJoin = 'round';
  g.strokeStyle = '#2e2f2e';
  if (d.kind === 'tires') {
    for (const [tx, ty] of [[-9, -7], [9, -7], [0, -21]]) {
      g.lineWidth = 2.5;
      g.fillStyle = '#26252a';
      g.beginPath();
      g.ellipse(tx, ty, 10, 7, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#4a4850';
      g.beginPath();
      g.ellipse(tx, ty, 4.5, 3, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
  } else if (d.kind === 'barrel') {
    g.rotate(d.a * 0.4);
    const bg = g.createLinearGradient(-9, 0, 9, 0);
    bg.addColorStop(0, '#7a3418');
    bg.addColorStop(0.4, '#c0622d');
    bg.addColorStop(1, '#5a2410');
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect ? g.roundRect(-9, -26, 18, 26, 3) : g.rect(-9, -26, 18, 26);
    g.fill();
    g.lineWidth = 2.2;
    g.stroke();
    g.fillStyle = 'rgba(30,14,6,0.55)';
    g.fillRect(-9, -19, 18, 2);
    g.fillRect(-9, -8, 18, 2);
    g.fillStyle = 'rgba(70,40,20,0.5)';
    g.beginPath();
    g.ellipse(-2, -14, 3, 5, 0.3, 0, Math.PI * 2);
    g.fill();
  } else {
    // steel I-beam leaning on the ground
    g.rotate(-0.25 + d.a * 0.5);
    g.fillStyle = '#6f7476';
    g.fillRect(-26, -5, 52, 10);
    g.fillStyle = '#9a9fa1';
    g.fillRect(-26, -5, 52, 3);
    g.fillStyle = '#4f5355';
    g.fillRect(-26, 2, 52, 3);
    g.lineWidth = 2;
    g.strokeRect(-26, -5, 52, 10);
    g.fillStyle = '#d0d4d5';
    for (const hx of [-18, -6, 6, 18]) {
      g.beginPath();
      g.arc(hx, 0, 1.3, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
}

// Top trim: a band of rusted, riveted steel plates along one edge.
function crustMetal(g, ax, ay, bx, by, nx, ny, r) {
  const len = Math.hypot(bx - ax, by - ay);
  if (len < 1) return;
  const tx = (bx - ax) / len;
  const ty = (by - ay) / len;
  const d = 11;
  const quad = [[ax + nx * 3, ay + ny * 3], [bx + nx * 3, by + ny * 3], [bx - nx * d, by - ny * d], [ax - nx * d, ay - ny * d]];
  g.beginPath();
  quad.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
  g.closePath();
  const mg = g.createLinearGradient(ax + nx * 3, ay + ny * 3, ax - nx * d, ay - ny * d);
  mg.addColorStop(0, '#c3c7c8');
  mg.addColorStop(0.35, '#8f9496');
  mg.addColorStop(1, '#5f6466');
  g.fillStyle = mg;
  g.fill();
  g.strokeStyle = '#2e2f2e';
  g.lineWidth = 4;
  g.stroke();
  // plate seams, rivets and rust streaks running down into the earth
  for (let k = 0; k < len; k += 34 + r() * 18) {
    const sx = ax + tx * k;
    const sy = ay + ty * k;
    g.strokeStyle = 'rgba(46,47,46,0.7)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(sx + nx * 2, sy + ny * 2);
    g.lineTo(sx - nx * (d - 1), sy - ny * (d - 1));
    g.stroke();
    for (const o of [6, -6]) {
      if (k + o < 2 || k + o > len - 2) continue;
      g.fillStyle = '#e4e7e7';
      g.beginPath();
      g.arc(sx + tx * o - nx * 4, sy + ty * o - ny * 4, 1.3, 0, Math.PI * 2);
      g.fill();
    }
    if (r() < 0.55) {
      g.strokeStyle = 'rgba(150,92,56,0.32)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(sx + tx * 14 - nx * d, sy + ty * 14 - ny * d);
      g.lineTo(sx + tx * 14 - nx * (d + 10 + r() * 22), sy + ty * 14 - ny * (d + 10 + r() * 22));
      g.stroke();
    }
  }
  g.fillStyle = 'rgba(255,255,255,0.45)';
  g.beginPath();
  g.moveTo(ax + nx * 2, ay + ny * 2);
  g.lineTo(bx + nx * 2, by + ny * 2);
  g.lineTo(bx + nx * 0.5, by + ny * 0.5);
  g.lineTo(ax + nx * 0.5, ay + ny * 0.5);
  g.closePath();
  g.fill();
}

// Top trim: sod with inked spiky blades.
// grass colours: green by default, dry olive on the canyon
let GRASS = ['#4f8f45', '#62a456'];
function crustGrass(g, ax, ay, bx, by, nx, ny, r) {
  const len = Math.hypot(bx - ax, by - ay);
  if (len < 1) return;
  const tx = (bx - ax) / len;
  const ty = (by - ay) / len;
  g.lineCap = 'round';
  g.strokeStyle = '#2e2f2e';
  g.lineWidth = 17;
  g.beginPath();
  g.moveTo(ax - nx * 4, ay - ny * 4);
  g.lineTo(bx - nx * 4, by - ny * 4);
  g.stroke();
  g.strokeStyle = GRASS[0];
  g.lineWidth = 10;
  g.stroke();
  const blades = Math.max(2, Math.round(len / 9));
  const pts = [];
  for (let k = 0; k <= blades; k++) {
    const t = k / blades;
    const px = ax + (bx - ax) * t;
    const py = ay + (by - ay) * t;
    const hgt = k % 2 ? 6 + r() * 4 : 13 + r() * 9;
    const lean = (r() - 0.3) * 4;
    pts.push([px - nx, py - ny]);
    if (k < blades) pts.push([px + tx * (4.5 + lean) + nx * hgt, py + ty * (4.5 + lean) + ny * hgt]);
  }
  g.beginPath();
  pts.forEach(([px, py], j) => (j ? g.lineTo(px, py) : g.moveTo(px, py)));
  g.strokeStyle = '#2e2f2e';
  g.lineWidth = 4;
  g.lineJoin = 'round';
  g.stroke();
  g.fillStyle = GRASS[1];
  g.fill();
  g.strokeStyle = 'rgba(220,255,200,0.3)';
  g.lineWidth = 1;
  g.stroke();
}

// Grass tufts flopping over the side where a grassy top ends at a cliff.
function hangingTufts(g, x, y, side, r) {
  for (let k = 0; k < 4; k++) {
    const sx = x + side * (2 + k * 3);
    const L = 9 + r() * 10;
    g.beginPath();
    g.moveTo(sx - 3, y - 2);
    g.quadraticCurveTo(sx + side * 7, y + L * 0.3, sx + side * (4 + r() * 4), y + L);
    g.quadraticCurveTo(sx + side * 2, y + L * 0.5, sx + 3, y - 2);
    g.closePath();
    g.fillStyle = k % 2 ? '#56994b' : '#62a456';
    g.fill();
    g.strokeStyle = '#2e2f2e';
    g.lineWidth = 1.6;
    g.stroke();
  }
}

function renderChunk(map, cx, cy, makeCanvas) {
  GRASS = map.style === 'mine' ? ['#8a8a3c', '#a9a64c'] : map.style === 'ocean' ? ['#4b9464', '#68b474'] : ['#4f8f45', '#62a456'];
  const T = map.terrain;
  const R = map.render;
  const c = makeCanvas(CHUNK * CHUNK_RES, CHUNK * CHUNK_RES);
  const g = c.getContext('2d');
  g.scale(CHUNK_RES, CHUNK_RES);
  g.translate(-cx * CHUNK, -cy * CHUNK);
  const x0 = cx * CHUNK;
  const y0 = cy * CHUNK;
  const inChunk = (bb) => bb[2] >= x0 - 120 && bb[0] <= x0 + CHUNK + 120 && bb[3] >= y0 - 220 && bb[1] <= y0 + CHUNK + 120;

  // decor behind the terrain (palms, forest trees and bushes are planted into the ground)
  for (const d of R.decor) {
    if (d.x < x0 - 160 || d.x > x0 + CHUNK + 160 || d.y < y0 - 40 || d.y - 220 > y0 + CHUNK) continue;
    const rr = rng(Math.round(d.x * 7 + d.y));
    if (d.kind === 'palm') palm(g, d.x, d.y, d.h, rr);
    else if (d.kind === 'tree') Jungle.forestTree(g, d.x, d.y, d.h, rr);
  }

  const INK = '#2e2f2e';
  for (const s of R.shapes) {
    if (!inChunk(s.bb)) continue;
    const r = rng(s.seed);
    const w = s.bb[2] - s.bb[0];
    const h = s.bb[3] - s.bb[1];
    pathOf(g, s.pts);
    if (s.carve) {
      // outside the roof span the cut is open to the sky: remove the rock there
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
      // under the roof: paint the cavity only over rock already drawn, never over open sky
      g.save();
      g.beginPath();
      g.rect(r0, s.bb[1] - 4, r1 - r0, s.bb[3] - s.bb[1] + 8);
      g.clip();
      pathOf(g, s.pts);
      g.clip();
      g.globalCompositeOperation = 'source-atop';
      if (R.style === 'city') City.interior(g, s, r0, r1);
      else if (R.style === 'factory') Factory.hallInside(g, s, r0, r1);
      else if (R.style === 'mine') Mine.tunnel(g, s, r0, r1);
      else if (R.style === 'temple') Temple.interior(g, s, r0, r1);
      else if (R.style === 'baoli') Baoli.interior(g, s, r0, r1);
      else if (R.style === 'ocean') Ocean.interior(g, s, r0, r1);
      else if (R.style === 'lanka') Lanka.interior(g, s, r0, r1);
      const cg = g.createLinearGradient(0, s.bb[1], 0, s.bb[3]);
      cg.addColorStop(0, '#3b4245');
      cg.addColorStop(0.6, CAVE);
      cg.addColorStop(1, '#4b5357');
      g.fillStyle = cg;
      if (!R.style || R.style === 'jungle') g.fill();
      g.save();
      g.clip();
      // a few big, faint stones in the back wall
      if (!R.style || R.style === 'jungle') for (let k = 0; k < (w * h) / 26000; k++) stone(g, s.bb[0] + r() * w, s.bb[1] + r() * h, 9 + r() * 12, r, '#4f575b', 'rgba(30,34,36,0.7)', '#596266');
      // soft shadow inside every edge: the cave reads as recessed, deepest under the ceiling
      pathOf(g, s.pts);
      g.strokeStyle = 'rgba(12,16,18,0.32)';
      g.lineWidth = 34;
      g.stroke();
      const ao = g.createLinearGradient(0, s.bb[1], 0, s.bb[1] + 60);
      ao.addColorStop(0, 'rgba(10,14,16,0.45)');
      ao.addColorStop(1, 'rgba(10,14,16,0)');
      g.fillStyle = ao;
      g.fillRect(s.bb[0], s.bb[1], w, 60);
      g.restore();
      pathOf(g, s.pts);
      g.strokeStyle = INK;
      g.lineWidth = 11;
      g.stroke();
      g.restore();
      // outline the open-air part of the cut too (only over rock, so it stays on the edge)
      g.save();
      g.beginPath();
      g.rect(s.bb[0] - 4, s.bb[1] - 4, r0 - s.bb[0] + 4, s.bb[3] - s.bb[1] + 8);
      g.rect(r1, s.bb[1] - 4, s.bb[2] - r1 + 4, s.bb[3] - s.bb[1] + 8);
      g.clip();
      pathOf(g, s.pts);
      g.globalCompositeOperation = 'source-atop';
      g.strokeStyle = INK;
      g.lineWidth = 11;
      g.stroke();
      g.restore();
      // jungle caves: vines hanging from the ceiling
      if (R.style === 'jungle') {
        for (let i = 0; i < s.pts.length; i++) {
          const [ax, ay] = s.pts[i];
          const [bx, by] = s.pts[(i + 1) % s.pts.length];
          if (Math.abs(by - ay) > Math.abs(bx - ax)) continue;
          const len = Math.hypot(bx - ax, by - ay);
          for (let k = 0; k < len / 50; k++) {
            if (r() > 0.45) continue;
            const t = r();
            const px = ax + (bx - ax) * t;
            const py = ay + (by - ay) * t;
            if (!solidAt(T, px, py - 8) || solidAt(T, px, py + 8)) continue;
            Jungle.vine(g, px, py, 20 + r() * 40, r);
          }
        }
      }
      // tunnel floors get the same trim as the tops outside
      for (let i = 0; i < s.pts.length; i++) {
        // the probed normal can point the wrong way where a machine stands on the floor, so take the upward side
        let [nx, ny] = s.normals[i];
        if (Math.abs(ny) < 0.45) continue;
        if (ny > 0) { nx = -nx; ny = -ny; }
        const [ax, ay] = s.pts[i];
        const [bx, by] = s.pts[(i + 1) % s.pts.length];
        // only where there really is floor: rock below, open space above
        const len = Math.hypot(bx - ax, by - ay);
        const ok = (t) => {
          const px = ax + (bx - ax) * t;
          const py = ay + (by - ay) * t;
          return !solidAt(T, px + nx * 8, py + ny * 8) && solidAt(T, px - nx * 8, py - ny * 8);
        };
        const steps = Math.max(1, Math.round(len / 8));
        let run = -1;
        for (let k = 0; k <= steps; k++) {
          const good = k < steps && ok((k + 0.5) / steps);
          if (good && run < 0) run = k;
          if (!good && run >= 0) {
            if ((k - run) * 8 >= 16) {
              const t0 = run / steps;
              const t1 = k / steps;
              const args = [ax + (bx - ax) * t0, ay + (by - ay) * t0, ax + (bx - ax) * t1, ay + (by - ay) * t1, nx, ny, r];
              if (R.style === 'jungle' && r() < 0.35) Jungle.mushrooms(g, (args[0] + args[2]) / 2, Math.min(args[1], args[3]) - 2, r);
              if (R.style === 'city') City.woodFloor(g, args[0], args[1], args[2], args[3]);
              else if (R.style === 'factory') Factory.grate(g, args[0], args[1], args[2], args[3]);
              else if (R.style === 'mine') Mine.floor(g, args[0], args[1], args[2], args[3]);
              else if (R.style === 'temple') Temple.floor(g, args[0], args[1], args[2], args[3]);
              else if (R.style === 'baoli') Baoli.floor(g, args[0], args[1], args[2], args[3]);
              else if (R.style === 'ocean') Ocean.floor(g, args[0], args[1], args[2], args[3]);
              else if (R.style === 'lanka') Lanka.floor(g, args[0], args[1], args[2], args[3]);
              else if ((s.crust || R.caveCrust) === 'metal') crustMetal(g, ...args);
              else crustGrass(g, ...args);
            }
            run = -1;
          }
        }
      }
      continue;
    }
    if (R.style === 'city') { cityShape(g, s, T, R, r, x0, y0); continue; }
    if (R.style === 'factory') { factoryShape(g, s, T, R, r); continue; }
    if (R.style === 'temple') { templeShape(g, s, T, R, r); continue; }
    if (R.style === 'baoli') { baoliShape(g, s, T, R, r); continue; }
    if (R.style === 'lanka') { lankaShape(g, s, T, R, r); continue; }
    // layer 1: solid dark earth or coastal limestone
    g.fillStyle = ROCK;
    g.fill();
    g.save();
    g.clip();
    const mine = R.style === 'mine';
    if (mine) Mine.strata(g, Math.max(s.bb[0], x0 - 10), Math.max(s.bb[1], y0 - 10), Math.min(s.bb[2], x0 + CHUNK + 10), Math.min(s.bb[3], y0 + CHUNK + 10));
    if (R.style === 'ocean') Ocean.rockFill(g, s, R.seaY);
    // layer 2: stones on a world-space grid; thick near open edges, sparse deep inside
    const step = 54;
    const gx0 = Math.max(s.bb[0], x0 - 60);
    const gx1 = Math.min(s.bb[2], x0 + CHUNK + 60);
    const gy0 = Math.max(s.bb[1], y0 - 60);
    const gy1 = Math.min(s.bb[3], y0 + CHUNK + 60);
    for (let gy = Math.floor(gy0 / step) * step; gy < gy1; gy += step) {
      for (let gx = Math.floor(gx0 / step) * step; gx < gx1; gx += step) {
        const cr = rng((gx * 73856093) ^ (gy * 19349663) ^ s.seed);
        const px = gx + cr() * step;
        const py = gy + cr() * step;
        if (!solidAt(T, px, py)) continue;
        const near = [[56, 0], [-56, 0], [0, 56], [0, -56]].some(([dx, dy]) => !solidAt(T, px + dx, py + dy));
        const roll = cr();
        if (roll < (mine ? (near ? 0.22 : 0.03) : near ? 0.5 : 0.1)) stone(g, px, py, (near ? 7 : 6) + cr() * 7, cr, mine ? '#d9c3a0' : STONE, INK, mine ? '#efe0c4' : STONE_LIT);
        else if (!mine && roll < (near ? 0.75 : 0.32)) stone(g, px, py, 3 + cr() * 3, cr, PEBBLE, 'rgba(46,47,46,0.55)', '#8d8679');
      }
    }
    // inner shading: light from the sky above, depth toward the bottom
    const sh = g.createLinearGradient(0, s.bb[1], 0, s.bb[3]);
    sh.addColorStop(0, 'rgba(255,255,255,0.1)');
    sh.addColorStop(0.5, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(0,0,0,0.22)');
    g.fillStyle = sh;
    g.fillRect(s.bb[0], s.bb[1], w, h);
    g.strokeStyle = 'rgba(40,42,40,0.22)';
    g.lineWidth = 12;
    pathOf(g, s.pts);
    g.stroke();
    if (R.style === 'jungle' && s.crust !== 'metal') {
      const jr = rng(s.seed + x0 * 7 + y0);
      Jungle.mossPatches(g, Math.max(s.bb[0], x0), Math.max(s.bb[1], y0), Math.min(s.bb[2], x0 + CHUNK), Math.min(s.bb[3], y0 + CHUNK), (px, py) => solidAt(T, px, py), jr);
      const mr = rng(s.seed * 3 + 1);
      for (let i = 0; i < s.pts.length; i++) {
        if (s.normals[i][1] > -0.45) continue;
        const a = s.pts[i];
        const b = s.pts[(i + 1) % s.pts.length];
        if (buried(T, a, b, s.normals[i])) continue;
        Jungle.mossBand(g, a[0], a[1], b[0], b[1], mr);
      }
    }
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
    g.lineWidth = 6;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.stroke();

    // pale stones studding the sides and undersides, half over the outline (skip underwater ocean base)
    for (let i = 0; i < s.pts.length; i++) {
      if (s.normals[i][1] <= -0.45) continue;
      const [ax, ay] = s.pts[i];
      const [bx, by] = s.pts[(i + 1) % s.pts.length];
      if (R.seaY && Math.min(ay, by) >= R.seaY - 4) continue;
      if (buried(T, s.pts[i], s.pts[(i + 1) % s.pts.length], s.normals[i])) continue;
      const len = Math.hypot(bx - ax, by - ay);
      for (let k = 10; k < len - 6; k += 20 + r() * 16) {
        const t = k / len;
        const py = ay + (by - ay) * t;
        if (R.seaY && py >= R.seaY - 4) continue;
        stone(g, ax + (bx - ax) * t, py, 6 + r() * 5, r, STONE, INK, STONE_LIT);
      }
    }

    // vines down the cliff faces
    if (R.style === 'jungle' && s.crust !== 'metal') {
      const vr = rng(s.seed * 11 + 5);
      for (let i = 0; i < s.pts.length; i++) {
        const [nx, ny] = s.normals[i];
        if (Math.abs(ny) > 0.5) continue;
        const a = s.pts[i];
        const b = s.pts[(i + 1) % s.pts.length];
        if (buried(T, a, b, s.normals[i]) || vr() > 0.4) continue;
        const up = a[1] < b[1] ? a : b;
        const len = Math.abs(b[1] - a[1]);
        Jungle.vine(g, up[0] + nx * 3, up[1], Math.min(110, 30 + len * 0.8 + vr() * 30), vr);
      }
    }
    // roots and vines hanging from undersides
    for (let i = 0; i < s.pts.length; i++) {
      const [, ny] = s.normals[i];
      if (ny < 0.6) continue;
      const [ax, ay] = s.pts[i];
      const [bx, by] = s.pts[(i + 1) % s.pts.length];
      if (buried(T, s.pts[i], s.pts[(i + 1) % s.pts.length], s.normals[i])) continue;
      const len = Math.hypot(bx - ax, by - ay);
      for (let k = 0; k < len / 70; k++) {
        if (r() < 0.45) continue;
        const t = r();
        const px = ax + (bx - ax) * t;
        const py = ay + (by - ay) * t;
        const L = (s.hanging ? 30 : 18) + r() * (s.hanging ? 64 : 46);
        if (s.hanging && r() < 0.45) { Jungle.hangingRoot(g, px, py, L, r); continue; }
        const sway = (r() - 0.5) * 16;
        g.strokeStyle = INK;
        g.lineWidth = 4.5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(px, py);
        g.quadraticCurveTo(px + sway, py + L * 0.6, px + sway * 0.4, py + L);
        g.stroke();
        g.strokeStyle = s.crust === 'metal' ? '#5b5d5b' : '#4f8f45';
        g.lineWidth = 2.2;
        g.stroke();
        if (s.crust === 'metal') continue; // cables, no leaves
        for (let q = 1; q < 4; q++) {
          g.fillStyle = '#62a456';
          g.beginPath();
          g.ellipse(px + sway * (q / 4) * 0.8 + (q % 2 ? 4 : -4), py + (L * q) / 4, 4, 2.2, q % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
          g.fill();
        }
      }
    }

    // layer 3: top crust trim, with tufts flopping over cliff edges
    const top = (i) => s.normals[(i + s.pts.length) % s.pts.length][1] <= -0.45;
    for (let i = 0; i < s.pts.length; i++) {
      if (!top(i)) continue;
      const [nx, ny] = s.normals[i];
      const [ax, ay] = s.pts[i];
      const [bx, by] = s.pts[(i + 1) % s.pts.length];
      if (buried(T, s.pts[i], s.pts[(i + 1) % s.pts.length], s.normals[i])) continue;
      if (s.crust === 'metal') crustMetal(g, ax, ay, bx, by, nx, ny, r);
      else {
        crustGrass(g, ax, ay, bx, by, nx, ny, r);
        if (!top(i - 1)) hangingTufts(g, ax, ay + 2, ax < bx ? -1 : 1, r);
        if (!top(i + 1)) hangingTufts(g, bx, by + 2, ax < bx ? 1 : -1, r);
      }
    }
  }

  // rooftop clutter on the city map
  for (const d of R.decor) {
    if (!(d.city || d.fac) || d.x < x0 - 60 || d.x > x0 + CHUNK + 60 || d.y < y0 - 90 || d.y > y0 + CHUNK + 40) continue;
    if (d.fac && ['drums', 'cylinders', 'crate'].includes(d.kind)) Factory.yardProp(g, d);
    else if (d.fac && ['cart', 'crates'].includes(d.kind)) Mine.mineProp(g, d);
    else if (d.fac && ['broken_pillar', 'kalash_urn'].includes(d.kind)) Temple.prop(g, d);
    else if (d.fac && ['step_pillar', 'chhatri'].includes(d.kind)) Baoli.prop(g, d);
    else if (d.fac && ['sea_pillar', 'coral'].includes(d.kind)) Ocean.prop(g, d);
    else if (d.fac && ['kalash_spire', 'banner'].includes(d.kind)) Lanka.prop(g, d);
    else City.roofProp(g, d);
  }
  // scrapyard props stand on the tops, in front of the trim
  for (const d of R.decor) {
    if ((d.kind !== 'tires' && d.kind !== 'barrel' && d.kind !== 'beam') || d.x < x0 - 60 || d.x > x0 + CHUNK + 60 || d.y < y0 - 60 || d.y > y0 + CHUNK + 40) continue;
    prop(g, d);
  }

  // bushes in front of the grass line
  for (const d of R.decor) {
    if (d.kind !== 'bush' || d.x < x0 - 60 || d.x > x0 + CHUNK + 60 || d.y < y0 - 40 || d.y > y0 + CHUNK + 40) continue;
    bush(g, d.x, d.y, d.s, rng(Math.round(d.x * 3 + d.y)), '#6f9a5c', '#86ad6f');
  }
  for (const d of R.decor) {
    if ((d.kind !== 'fern' && d.kind !== 'flowers') || d.x < x0 - 60 || d.x > x0 + CHUNK + 60 || d.y < y0 - 40 || d.y > y0 + CHUNK + 40) continue;
    Jungle.plant(g, d);
  }
  return c;
}

// One solid shape on the city map: the street, a building or the helipad slab.
function cityShape(g, s, T, R, r, x0, y0) {
  const INK = '#2e2f2e';
  const solid = (x, y) => solidAt(T, x, y);
  const role = s.role;
  g.save();
  pathOf(g, s.pts);
  g.clip();
  if (role === 'street') City.street(g, s, s.bb[1]);
  else if (role === 'slab') City.slab(g, s);
  else City.facade(g, s, solid, R.streetY);
  g.restore();
  // ink outline on every open edge
  g.beginPath();
  for (let i = 0; i < s.pts.length; i++) {
    const a = s.pts[i];
    const b = s.pts[(i + 1) % s.pts.length];
    if (buried(T, a, b, s.normals[i])) continue;
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
  }
  g.strokeStyle = INK;
  g.lineWidth = 6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.stroke();
  if (role === 'building') {
    City.cornice(g, s.bb[0], s.bb[2], s.bb[1]);
    return;
  }
  if (role === 'slab') {
    for (let i = 0; i < s.pts.length; i++) {
      if (s.normals[i][1] < 0.5) continue;
      const [ax, ay] = s.pts[i];
      const [bx, by] = s.pts[(i + 1) % s.pts.length];
      if (r() < 0.5) City.rebar(g, (ax + bx) / 2, (ay + by) / 2, r);
    }
    City.helipadTop(g, s.bb[0], s.bb[2], s.bb[1]);
    return;
  }
  // street: sidewalk along every open top edge
  for (let i = 0; i < s.pts.length; i++) {
    if (s.normals[i][1] > -0.45) continue;
    const a = s.pts[i];
    const b = s.pts[(i + 1) % s.pts.length];
    if (buried(T, a, b, s.normals[i])) continue;
    City.sidewalk(g, Math.min(a[0], b[0]), a[0] < b[0] ? a[1] : b[1], Math.max(a[0], b[0]), a[0] < b[0] ? b[1] : a[1]);
  }
}

// One solid shape on the factory map: the yard, the hall, the press, a smokestack or a
// container stack. Roles are set in the map definition.
function factoryShape(g, s, T, R, r) {
  const INK = '#2e2f2e';
  const solid = (x, y) => solidAt(T, x, y);
  g.save();
  pathOf(g, s.pts);
  g.clip();
  if (s.role === 'yard') {
    Factory.yard(g, s);
    // warning stripes down the walls of each sludge pit
    for (const p of R.pits) {
      Factory.stripes(g, p.x0 - 9, p.top + 4, 9, p.depth, 7);
      Factory.stripes(g, p.x1, p.top + 4, 9, p.depth, 7);
    }
  } else if (s.role === 'hall') Factory.hallWall(g, s, solid, R.groundY);
  else if (s.role === 'machine') Factory.press(g, s);
  else if (s.role === 'stack') Factory.stack(g, s);
  else Factory.containers(g, s, R.groundY);
  g.restore();
  g.beginPath();
  for (let i = 0; i < s.pts.length; i++) {
    const a = s.pts[i];
    const b = s.pts[(i + 1) % s.pts.length];
    if (!s.over && buried(T, a, b, s.normals[i])) continue;
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
  }
  g.strokeStyle = INK;
  g.lineWidth = 6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.stroke();
  if (s.role === 'hall') Factory.roofCap(g, s.bb[0], s.bb[2], s.bb[1]);
  if (s.role === 'tower') Factory.roofCap(g, s.bb[0], s.bb[2], s.bb[1]);
  if (s.role !== 'yard') return;
  for (let i = 0; i < s.pts.length; i++) {
    if (s.normals[i][1] > -0.45) continue;
    const a = s.pts[i];
    const b = s.pts[(i + 1) % s.pts.length];
    if (buried(T, a, b, s.normals[i])) continue;
    Factory.curb(g, Math.min(a[0], b[0]), a[0] < b[0] ? a[1] : b[1], Math.max(a[0], b[0]), a[0] < b[0] ? b[1] : a[1], r);
  }
}

// One solid shape on the temple ruins map: carved sandstone walls, stone top caps and banyan roots.
function templeShape(g, s, T, R, r) {
  const INK = '#2e2f2e';
  g.save();
  pathOf(g, s.pts);
  g.clip();
  Temple.wall(g, s);
  g.restore();
  g.beginPath();
  for (let i = 0; i < s.pts.length; i++) {
    const a = s.pts[i];
    const b = s.pts[(i + 1) % s.pts.length];
    if (!s.over && buried(T, a, b, s.normals[i])) continue;
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
  }
  g.strokeStyle = INK;
  g.lineWidth = 6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.stroke();
  if (s.role !== 'courtyard') Temple.cap(g, s.bb[0], s.bb[2], s.bb[1]);
  // Banyan roots draping down undersides and overhangs
  for (let i = 0; i < s.pts.length; i++) {
    if (s.normals[i][1] < 0.6) continue;
    const [ax, ay] = s.pts[i];
    const [bx, by] = s.pts[(i + 1) % s.pts.length];
    if (buried(T, s.pts[i], s.pts[(i + 1) % s.pts.length], s.normals[i])) continue;
    const len = Math.hypot(bx - ax, by - ay);
    for (let k = 0; k < len / 85; k++) {
      if (r() < 0.35) continue;
      const t = r();
      Temple.banyanRoot(g, ax + (bx - ax) * t, ay + (by - ay) * t, 22 + r() * 44, r);
    }
  }
}

// Stepped sandstone shape for Surya Baoli: caps every open horizontal terrace ledge.
function baoliShape(g, s, T, R, r) {
  const INK = '#2e2f2e';
  g.save();
  pathOf(g, s.pts);
  g.clip();
  Baoli.wall(g, s, R.poolTop);
  g.restore();
  g.beginPath();
  for (let i = 0; i < s.pts.length; i++) {
    const a = s.pts[i];
    const b = s.pts[(i + 1) % s.pts.length];
    if (!s.over && buried(T, a, b, s.normals[i])) continue;
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
  }
  g.strokeStyle = INK;
  g.lineWidth = 6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.stroke();
  for (let i = 0; i < s.pts.length; i++) {
    if (s.normals[i][1] > -0.45) continue;
    const a = s.pts[i];
    const b = s.pts[(i + 1) % s.pts.length];
    if (buried(T, a, b, s.normals[i])) continue;
    Baoli.cap(g, a[0], a[1], b[0], b[1]);
  }
  for (let i = 0; i < s.pts.length; i++) {
    if (s.normals[i][1] < 0.6) continue;
    const [ax, ay] = s.pts[i];
    const [bx, by] = s.pts[(i + 1) % s.pts.length];
    if (buried(T, s.pts[i], s.pts[(i + 1) % s.pts.length], s.normals[i])) continue;
    const len = Math.hypot(bx - ax, by - ay);
    for (let k = 0; k < len / 95; k++) {
      if (r() < 0.45) continue;
      Temple.banyanRoot(g, ax + (bx - ax) * r(), ay + (by - ay) * r(), 20 + r() * 38, r);
    }
  }
}

// Golden fortress shape for Sone ki Lanka: caps every flat terrace/parapet edge.
function lankaShape(g, s, T) {
  const INK = '#2e2f2e';
  g.save();
  pathOf(g, s.pts);
  g.clip();
  Lanka.wall(g, s);
  g.restore();
  g.beginPath();
  for (let i = 0; i < s.pts.length; i++) {
    const a = s.pts[i];
    const b = s.pts[(i + 1) % s.pts.length];
    if (!s.over && buried(T, a, b, s.normals[i])) continue;
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
  }
  g.strokeStyle = INK;
  g.lineWidth = 6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.stroke();
  if (s.role !== 'courtyard') {
    for (let i = 0; i < s.pts.length; i++) {
      if (s.normals[i][1] > -0.45) continue;
      const a = s.pts[i];
      const b = s.pts[(i + 1) % s.pts.length];
      if (buried(T, a, b, s.normals[i])) continue;
      Lanka.cap(g, Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]));
    }
  }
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
