// Painted art for Scrap Canyon, drawn from the same curves as the collision (js/canyon-shape.js).
// Writes tools/maps/out/canyon-fg.svg and canyon-bg.svg and renders them at 2x to
// assets/maps/canyon-fg.webp (solid rock, props) and canyon-bg.webp (cave walls, sky decor).
// Run from the repo root: node tools/maps/canyon-art.mjs (needs puppeteer-core and Chrome).
import { mkdirSync, writeFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import { CW, CH, SHAPES, PITS } from '../../js/canyon-shape.js';
import { MAPS } from '../../js/maps.js';
import { solidAt } from '../../js/terrain.js';

const SCALE = 2;
const T = MAPS[1].terrain;
const solid = (x, y) => x >= 0 && x < CW && y >= 0 && y < CH && solidAt(T, x, y);

let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const f1 = (n) => Math.round(n * 10) / 10;
const d = (pts) => 'M' + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(' L') + ' Z';
const line = (pts) => 'M' + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(' L');

const BODY = d(SHAPES.body);
const HOLES = Object.values(SHAPES.holes).map(d);
const ISLANDS = Object.values(SHAPES.islands).map(d);
const INK = '#2b1d14';

// first solid point below (x, y)
function floorBelow(x, y) { while (y < CH && !solid(x, y)) y += 1; return y; }
function ceilAbove(x, y) { while (y > 0 && !solid(x, y)) y -= 1; return y; }

// exposed tops: the smooth upper edges of the rock body and the floating rocks wherever
// they face open sky (not the floors inside caves)
function skyOpen(x, y) {
  // open air with nothing solid straight above it
  for (let yy = y; yy > 0; yy -= 6) if (solid(x, yy)) return false;
  return true;
}
function exposedTops() {
  const runs = [];
  const shapes = [SHAPES.body, ...Object.values(SHAPES.islands)];
  for (const pts of shapes) {
    let run = [];
    const n = pts.length;
    for (let i = 0; i <= n; i++) {
      const [x, y] = pts[i % n];
      const [x2, y2] = pts[(i + 1) % n];
      const len = Math.hypot(x2 - x, y2 - y) || 1;
      let nx = -(y2 - y) / len;
      let ny = (x2 - x) / len;
      if (solid(x + nx * 6, y + ny * 6)) { nx = -nx; ny = -ny; }
      const ok = ny < -0.55 && x > 0 && x < CW && solid(x - nx * 6, y - ny * 6) && skyOpen(x + nx * 5, y + ny * 5);
      if (ok) run.push([x, y]);
      else { if (run.length > 2) runs.push(run); run = []; }
    }
    if (run.length > 2) runs.push(run);
  }
  return runs;
}
function isIsland(x, y) {
  return Object.values(SHAPES.islands).some((pts) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i]; const [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  });
}

// ---------------- foreground: the solid rock ----------------
function foreground() {
  const out = [];
  // strata bands, gently tilted and wavy (not level, not mirrored)
  const bands = [];
  for (let y = 240, i = 0; y < CH + 40; y += 26 + rnd() * 22, i++) {
    const th = 10 + rnd() * 16;
    const ph = rnd() * 6;
    const tilt = (rnd() - 0.4) * 0.05;
    const top = [];
    const bot = [];
    for (let x = -20; x <= CW + 20; x += 20) {
      const w = 7 * Math.sin(x / 90 + ph) + 4 * Math.sin(x / 31 + ph * 2);
      top.push([x, y + w + x * tilt]);
      bot.push([x, y + th + w * 0.8 + x * tilt]);
    }
    const col = ['#c98f5a', '#b27a49', '#d7a16b', '#a86f42', '#bf8653'][i % 5];
    bands.push(`<path d="${line(top)} L${line(bot.reverse()).slice(1)} Z" fill="${col}" opacity="0.55"/>`);
  }
  // pebbles and stones inside the rock, away from its edges
  const stones = [];
  for (let k = 0; k < 240; k++) {
    const x = rnd() * CW;
    const y = 260 + rnd() * (CH - 260);
    const r = 3 + rnd() * 7;
    if (![[0, 0], [r + 8, 0], [-r - 8, 0], [0, r + 8], [0, -r - 8]].every(([a, b]) => solid(x + a, y + b))) continue;
    const pts = [];
    const n = 6 + ((rnd() * 3) | 0);
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const rr = r * (0.75 + rnd() * 0.35); pts.push([x + Math.cos(a) * rr * 1.25, y + Math.sin(a) * rr]); }
    stones.push(`<path d="${d(pts)}" fill="${rnd() < 0.5 ? '#e7cfa8' : '#d9bb8f'}" stroke="#6e4528" stroke-width="1.6" stroke-linejoin="round"/>`);
  }
  // cracks
  const cracks = [];
  for (let k = 0; k < 26; k++) {
    let x = rnd() * CW;
    let y = 300 + rnd() * (CH - 300);
    if (!solid(x, y)) continue;
    const pts = [[x, y]];
    for (let i = 0; i < 4; i++) { x += (rnd() - 0.5) * 30; y += 8 + rnd() * 14; pts.push([x, y]); }
    cracks.push(`<path d="${line(pts)}" fill="none" stroke="#6b4226" stroke-width="1.6" stroke-linecap="round" opacity="0.6"/>`);
  }
  // rock darkens toward the cave edges, so caves read as cut into it
  const edgeShade = HOLES.map((h) => `<path d="${h}" fill="none" stroke="#5a3620" stroke-width="30" opacity="0.32"/>`).join('');
  const tops = exposedTops();
  const rim = tops.map((r) => `<path d="${line(r.map(([x, y]) => [x, y + 4]))}" fill="none" stroke="#f3cf98" stroke-width="7" stroke-linecap="round" opacity="0.9"/>`).join('');

  out.push(`<defs>
    <linearGradient id="rockG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8a26c"/><stop offset="0.45" stop-color="#bb8152"/><stop offset="1" stop-color="#8f5c38"/></linearGradient>
    <mask id="rock" maskUnits="userSpaceOnUse" x="0" y="0" width="${CW}" height="${CH}">
      <rect width="${CW}" height="${CH}" fill="#000"/>
      <path d="${BODY}" fill="#fff"/>
      ${HOLES.map((h) => `<path d="${h}" fill="#000"/>`).join('')}
      ${ISLANDS.map((h) => `<path d="${h}" fill="#fff"/>`).join('')}
    </mask>
    <filter id="ink" filterUnits="userSpaceOnUse" x="0" y="0" width="${CW}" height="${CH}">
      <feMorphology in="SourceAlpha" operator="dilate" radius="3.2" result="fat"/>
      <feComposite in="fat" in2="SourceAlpha" operator="out" result="ring"/>
      <feFlood flood-color="${INK}"/>
      <feComposite in2="ring" operator="in"/>
    </filter>
  </defs>`);
  // the ink outline sits just outside the rock, around its final shape only
  out.push(`<g filter="url(#ink)"><rect width="${CW}" height="${CH}" fill="#000" mask="url(#rock)"/></g>`);
  out.push(`<g mask="url(#rock)">
    <rect width="${CW}" height="${CH}" fill="url(#rockG)"/>
    ${bands.join('')}
    ${edgeShade}
    ${cracks.join('')}
    ${stones.join('')}
    ${rim}
  </g>`);
  // dry scrub on every surface open to the sky
  const grass = [];
  for (const r of tops) {
    for (let i = 0; i < r.length; i++) {
      if (rnd() < 0.35) continue;
      const [x, y] = r[i];
      const n = 2 + ((rnd() * 3) | 0);
      for (let k = 0; k < n; k++) {
        const bx = x + (rnd() - 0.5) * 6;
        const h = 6 + rnd() * 11;
        const lean = (rnd() - 0.5) * 8;
        grass.push(`<path d="M${f1(bx - 2.4)} ${f1(y + 2)} Q${f1(bx + lean * 0.4)} ${f1(y - h * 0.6)} ${f1(bx + lean)} ${f1(y - h)} Q${f1(bx + lean * 0.2 + 1)} ${f1(y - h * 0.4)} ${f1(bx + 2.4)} ${f1(y + 2)} Z" fill="${['#8e8a3a', '#a9a44a', '#bcb35a', '#7c7a32'][k % 4]}" stroke="${INK}" stroke-width="0.9"/>`);
      }
    }
  }
  out.push(grass.join(''));
  out.push(props());
  return svg(out.join('\n'));
}

// mine props sitting on tunnel floors: rails, carts, crates, and warning posts at the pit
function props() {
  const out = [];
  const rails = [[140, 520, 830], [930, 1290, 840], [200, 560, 520], [920, 1320, 640]];
  for (const [a, b, probe] of rails) {
    // follow the floor, and stop the rail where the floor drops away or climbs a wall
    let pts = [];
    const flush = () => { if (pts.length > 3) out.push(`<path d="${line(pts)}" fill="none" stroke="#3a3f44" stroke-width="3"/>`); pts = []; };
    let prev = null;
    for (let x = a; x <= b; x += 6) {
      const y = floorBelow(x, probe);
      if (prev != null && Math.abs(y - prev) > 10) flush();
      if (y - probe < 260) {
        pts.push([x, y - 3]);
        if ((x - a) % 24 === 0) out.push(`<rect x="${x - 6}" y="${y - 4}" width="12" height="4" rx="1" fill="#6b4a2e" stroke="${INK}" stroke-width="1"/>`);
      } else flush();
      prev = y;
    }
    flush();
  }
  const cart = (x, probe) => {
    const y = floorBelow(x, probe) - 4;
    return `<g transform="translate(${x} ${y})">
      <path d="M-30 -30 L30 -30 L24 -6 L-24 -6 Z" fill="#7c858c" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M-26 -26 L26 -26" stroke="#a7b0b6" stroke-width="2"/>
      <path d="M-24 -34 Q-12 -46 0 -36 Q14 -48 24 -34 Z" fill="#8a6a4a" stroke="${INK}" stroke-width="2"/>
      <circle cx="-15" cy="-4" r="6" fill="#3b4045" stroke="${INK}" stroke-width="2"/><circle cx="15" cy="-4" r="6" fill="#3b4045" stroke="${INK}" stroke-width="2"/>
    </g>`;
  };
  const crate = (x, probe, s = 1) => {
    const y = floorBelow(x, probe);
    return `<g transform="translate(${x} ${y}) scale(${s})">
      <rect x="-15" y="-30" width="30" height="30" rx="2" fill="#b07a45" stroke="${INK}" stroke-width="2.4"/>
      <path d="M-15 -30 L15 0 M15 -30 L-15 0" stroke="#7a4f2a" stroke-width="2.4"/>
      <rect x="-15" y="-30" width="30" height="30" rx="2" fill="none" stroke="${INK}" stroke-width="2.4"/>
    </g>`;
  };
  out.push(cart(380, 830), cart(1100, 840), crate(300, 470), crate(330, 470, 0.8), crate(1250, 640), crate(1020, 440, 0.9));
  // warning posts on both rims of the pit
  for (const [x0, x1, top] of PITS) {
    for (const [x, flip] of [[x0 - 16, 1], [x1 + 16, -1]]) {
      const y = floorBelow(x, top - 60);
      out.push(`<g transform="translate(${x} ${y})">
        <rect x="-3" y="-48" width="6" height="48" fill="#6b4a2e" stroke="${INK}" stroke-width="2"/>
        <path d="M${-20 * flip} -52 L${20 * flip} -52 L${20 * flip} -34 L${-20 * flip} -34 Z" fill="#f2c94c" stroke="${INK}" stroke-width="2.2"/>
        <path d="M${-14 * flip} -36 L${-6 * flip} -50 M${-2 * flip} -36 L${6 * flip} -50 M${10 * flip} -36 L${18 * flip} -50" stroke="#2b2b2b" stroke-width="3"/>
      </g>`);
    }
  }
  return out.join('\n');
}

// ---------------- background: cave walls and sky decor ----------------
function background() {
  const out = [];
  out.push(`<defs>
    <linearGradient id="caveG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3426"/><stop offset="1" stop-color="#2e2018"/></linearGradient>
    <linearGradient id="pitG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e2018" stop-opacity="0"/><stop offset="0.35" stop-color="#140d09"/><stop offset="1" stop-color="#050302"/></linearGradient>
    <radialGradient id="lamp"><stop offset="0" stop-color="#ffdc9a" stop-opacity="0.38"/><stop offset="0.5" stop-color="#ffc06a" stop-opacity="0.12"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient>
    <clipPath id="bodyClip"><path d="${BODY}"/></clipPath>
    <mask id="cave" maskUnits="userSpaceOnUse" x="0" y="0" width="${CW}" height="${CH}">
      <rect width="${CW}" height="${CH}" fill="#000"/>
      <g clip-path="url(#bodyClip)">${HOLES.map((h) => `<path d="${h}" fill="#fff"/>`).join('')}</g>
      ${ISLANDS.map((h) => `<path d="${h}" fill="#000"/>`).join('')}
    </mask>
    <filter id="soft" filterUnits="userSpaceOnUse" x="0" y="0" width="${CW}" height="${CH}"><feGaussianBlur stdDeviation="12"/></filter>
  </defs>`);
  // faint back-wall strata
  const strata = [];
  for (let y = 300; y < CH; y += 24) {
    const ph = rnd() * 6;
    const pts = [];
    for (let x = 0; x <= CW; x += 24) pts.push([x, y + 5 * Math.sin(x / 70 + ph)]);
    strata.push(`<path d="${line(pts)}" fill="none" stroke="#ffd9a8" stroke-width="2.5" opacity="0.06"/>`);
  }
  // faint timber frames and ladders: decoration only, no outlines, so nothing looks solid
  const timber = [];
  for (const [x, probe] of [[300, 480], [460, 520], [300, 820], [440, 830], [1000, 640], [1220, 630], [1010, 840], [1230, 850], [1080, 470]]) {
    const top = ceilAbove(x, probe);
    const bot = floorBelow(x, probe);
    if (bot - top > 220) continue;
    timber.push(`<rect x="${x - 6}" y="${top}" width="12" height="${bot - top}" fill="#7a5232" opacity="0.3"/>`);
    timber.push(`<rect x="${x - 30}" y="${top}" width="60" height="10" fill="#7a5232" opacity="0.3"/>`);
  }
  for (const [x, a, b] of [[150, 300, 880], [1205, 690, 840]]) {
    timber.push(`<g opacity="0.35" stroke="#9a6a40" stroke-width="3"><path d="M${x} ${a} L${x} ${b} M${x + 18} ${a} L${x + 18} ${b}"/>`);
    for (let y = a + 8; y < b; y += 16) timber.push(`<path d="M${x} ${y} L${x + 18} ${y}"/>`);
    timber.push('</g>');
  }
  // lanterns: a warm glow on the wall and a small lamp hanging from the ceiling
  const lamps = [];
  for (const [x, probe] of [[300, 480], [470, 520], [300, 820], [450, 830], [1000, 640], [1230, 630], [1000, 840], [1220, 850], [1060, 470], [880, 520], [600, 480]]) {
    const top = ceilAbove(x, probe);
    lamps.push(`<circle cx="${x}" cy="${top + 24}" r="58" fill="url(#lamp)"/>`);
    lamps.push(`<path d="M${x} ${top} L${x} ${top + 12}" stroke="#2b1d14" stroke-width="2"/><rect x="${x - 5}" y="${top + 12}" width="10" height="13" rx="2" fill="#ffd27a" stroke="#2b1d14" stroke-width="2"/>`);
  }
  out.push(`<g mask="url(#cave)">
    <rect width="${CW}" height="${CH}" fill="url(#caveG)"/>
    ${strata.join('')}
    ${timber.join('')}
    ${[64, 44, 26].map((w) => HOLES.map((h) => `<path d="${h}" fill="none" stroke="#120b07" stroke-width="${w}" stroke-linejoin="round" opacity="0.2"/>`).join('')).join('')}
    ${lamps.join('')}
    <path d="${d(SHAPES.holes.pit)}" fill="url(#pitG)"/>
  </g>`);
  // roots hanging under the floating rocks
  const roots = [];
  for (const pts of Object.values(SHAPES.islands)) {
    const xs = pts.map((p) => p[0]);
    const x0 = Math.min(...xs) + 16;
    const x1 = Math.max(...xs) - 16;
    for (let x = x0; x < x1; x += 14 + rnd() * 16) {
      let y = 0;
      while (y < CH && !isIsland(x, y)) y += 2;
      while (y < CH && isIsland(x, y)) y += 2;
      const len = 16 + rnd() * 40;
      roots.push(`<path d="M${f1(x)} ${y - 4} Q${f1(x + (rnd() - 0.5) * 14)} ${f1(y + len * 0.5)} ${f1(x + (rnd() - 0.5) * 10)} ${f1(y + len)}" fill="none" stroke="#6b4a2e" stroke-width="${f1(2 + rnd() * 2)}" stroke-linecap="round"/>`);
    }
  }
  out.push(roots.join(''));
  return svg(out.join('\n'));
}

function svg(body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CW}" height="${CH}" viewBox="0 0 ${CW} ${CH}">${body}</svg>`;
}

mkdirSync('tools/maps/out', { recursive: true });
mkdirSync('assets/maps', { recursive: true });
const layers = { fg: foreground(), bg: background() };
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: CW, height: CH, deviceScaleFactor: SCALE });
for (const [name, svgText] of Object.entries(layers)) {
  writeFileSync(`tools/maps/out/canyon-${name}.svg`, svgText);
  await p.setContent(`<html><body style="margin:0;background:transparent">${svgText}</body></html>`);
  await p.screenshot({ path: `/tmp/canyon-${name}.png`, type: 'png', omitBackground: true, clip: { x: 0, y: 0, width: CW, height: CH } });
  await sharp(`/tmp/canyon-${name}.png`).webp({ quality: 90, alphaQuality: 100, effort: 6, exact: true }).toFile(`assets/maps/canyon-${name}.webp`);
  console.log(name, 'done');
}
await b.close();
