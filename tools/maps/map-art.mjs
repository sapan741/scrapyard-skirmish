// Paints the art for the maps in js/maps/ from the same shapes the game collides with.
// For each map it writes four images to assets/maps/:
//   <key>-fg.webp   solid ground and buildings, outlined in ink, with props in front
//   <key>-bg.webp   the back walls of rooms, tunnels and the well, with props behind
//   <key>-far.webp  distant scenery (slow parallax)
//   <key>-mid.webp  nearer scenery
// The SVG sources go to tools/maps/out/ for inspection.
// Run from the repo root: node tools/maps/map-art.mjs [village|jungle|stepwell|goldcity|caves ...]
import { mkdirSync, writeFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import { MAPS } from '../../js/maps.js';
import { solidAt } from '../../js/terrain.js';
import { makeKit, material, interior, D, L, f1, bb, INK, shade, mix } from './paint.mjs';
import { PROPS } from './props.mjs';
import { BACKDROPS } from './backdrops.mjs';

const KEYS = { village: 'Village', jungle: 'Jungle Kingdom', stepwell: 'Stepwell', goldcity: 'Golden City', caves: 'Waterfall Caves' };
const PALETTES = {
  village: { grass: ['#5c9a44', '#76b052', '#4a8236'], rim: '#cfe39a', earth: ['#b98b57', '#9a6e44', '#795333'], cave: ['#4e3a2a', '#30241a'], roomWall: '#9b6b45' },
  fort: { grass: ['#9a9a48', '#b4ad55', '#7f7f3a'], rim: '#f3d39d', rock: ['#c98f5e', '#ab6d45', '#82502f'], cave: ['#5a3d2a', '#3b281b'], roomWall: '#a8673e' },
  stepwell: { grass: ['#5c9a44', '#76b052', '#4a8236'], rim: '#cfe39a', earth: ['#b3804f', '#956640', '#744e31'], stone: '#dcbf8a', cave: ['#5c4632', '#3a2c1f'], roomWall: '#9a7a52' },
  jungle: { grass: ['#3f8a3a', '#56a24a', '#2f702c'], rim: '#b9e08a', earth: ['#9a6e46', '#7c5636', '#5d3f27'], rock: ['#8e8b7c', '#757262', '#59574a'], cave: ['#463a2e', '#2a221a'], roomWall: '#8a6a48' },
  caves: { grass: ['#4f9a3e', '#68b24e', '#3d7f30'], rim: '#c3e48e', rock: ['#8f8c80', '#76736a', '#5b5952'], cave: ['#4c473f', '#302c27'], roomWall: '#7d6a52' },
  goldcity: { grass: ['#6f9a44', '#86b052', '#5a8236'], rim: '#f6e7b8', rock: ['#a89a84', '#8c7f6b', '#6c6252'], cave: ['#4a3d31', '#2e261f'], roomWall: '#a8783e' },
  railyard: { grass: ['#7d9a48', '#94b056', '#66803a'], rim: '#e8e2d2', cave: ['#4a3d31', '#2e261f'], roomWall: '#a08a64' },
};
const NATURAL = new Set(['rock', 'earth']);

function paintMap(key) {
  const def = MAPSRC[key];
  const map = MAPS.find((m) => m.name === KEYS[key]);
  const { w: W, h: H } = map;
  const pal = PALETTES[key];
  const solid = (x, y) => x >= 0 && x < W && y >= 0 && y < H + 40 && solidAt(map.terrain, x, y);
  const K = makeKit(key.length * 977 + 13, solid);
  // is this point inside natural ground (earth or rock), rather than a building or a tree?
  const pip = (pts, x, y) => { let k = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i]; const [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) k = !k; } return k; };
  const nat = def.shapes.filter((s) => !s.carve && !s.ghost && NATURAL.has(s.mat));
  const built = def.shapes.filter((s) => !s.carve && !s.ghost && !NATURAL.has(s.mat));
  K.natural = (x, y) => nat.some((s) => pip(s.pts, x, y)) && !built.some((s) => pip(s.pts, x, y));

  const shapes = def.shapes.filter((s) => !s.ghost);
  const ghosts = def.shapes.filter((s) => s.ghost);
  const base = shapes.filter((s) => !s.carve && !s.over);
  const early = shapes.filter((s) => s.carve && !s.late);
  const overs = shapes.filter((s) => s.over);
  const late = shapes.filter((s) => s.carve && s.late);
  const planks = (def.planks || []).map(([x, y, w, h, mat]) => ({ pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], mat: mat || 'wood' }));

  // ---------------- foreground ----------------
  const fg = [];
  const maskId = K.id('solid');
  K.defs.push(`<mask id="${maskId}" maskUnits="userSpaceOnUse" x="-50" y="-50" width="${W + 100}" height="${H + 200}">
    <rect x="-50" y="-50" width="${W + 100}" height="${H + 200}" fill="#000"/>
    ${base.map((s) => `<path d="${D(s.pts)}" fill="#fff"/>`).join('')}
    ${early.map((s) => `<path d="${D(s.pts)}" fill="#000"/>`).join('')}
    ${overs.map((s) => `<path d="${D(s.pts)}" fill="#fff"/>`).join('')}
    ${late.map((s) => `<path d="${D(s.pts)}" fill="#000"/>`).join('')}
    ${planks.map((s) => `<path d="${D(s.pts)}" fill="#fff"/>`).join('')}
  </mask>`);
  const paintShape = (s) => {
    const c = K.id('c');
    K.defs.push(`<clipPath id="${c}"><path d="${D(s.pts)}"/></clipPath>`);
    return `<g clip-path="url(#${c})">${material(K, s.mat, s.pts, pal)}</g>`;
  };
  const body = [];
  for (const s of base) body.push(paintShape(s));
  for (const s of overs) body.push(paintShape(s));
  for (const s of planks) body.push(paintShape(s));
  // material darkens towards caves and rooms, so they read as cut into it
  for (const s of [...early, ...late]) {
    if (s.tunnel) continue;
    const natural = s.bg === 'cave' || s.bg === 'cellar' || s.bg === 'wellshaft' || s.bg === 'well';
    body.push(`<path d="${D(s.pts)}" fill="none" stroke="#2a160b" stroke-width="${natural ? 30 : 14}" stroke-linejoin="round" opacity="${natural ? 0.28 : 0.2}"/>`);
  }
  // tunnels: a band of rock, masonry or concrete lining around each one, a soft shadow where
  // the lining meets the soil, and a lit bevel on its inner edge
  const LINE = { rock: [26, 'liningRock'], stone: [20, 'liningStone'], concrete: [16, 'liningConcrete'] };
  const tunnels = [...early, ...late].filter((s) => s.tunnel);
  for (const s of tunnels) {
    const [T] = LINE[s.tunnel];
    body.push(`<path d="${D(s.pts)}" fill="none" stroke="#120c08" stroke-width="${T * 2 + 10}" stroke-linejoin="round" opacity="0.22"/>`);
  }
  for (const s of tunnels) {
    const [T, mat] = LINE[s.tunnel];
    const mk = K.id('ln');
    K.defs.push(`<mask id="${mk}" maskUnits="userSpaceOnUse" x="-50" y="-50" width="${W + 100}" height="${H + 200}"><path d="${D(s.pts)}" fill="none" stroke="#fff" stroke-width="${T * 2}" stroke-linejoin="round"/></mask>`);
    const [a, b2, c, d] = bb(s.pts);
    const box = [[a - T, b2 - T], [c + T, b2 - T], [c + T, d + T], [a - T, d + T]];
    body.push(`<g mask="url(#${mk})">${material(K, mat, box, pal)}</g>`);
  }
  for (const s of tunnels) body.push(`<path d="${D(s.pts)}" fill="none" stroke="${s.tunnel === 'concrete' ? '#c9ccc8' : '#a3a5a9'}" stroke-width="7" stroke-linejoin="round" opacity="0.5"/>`);
  // lit top edges: grass on natural ground open to the sky, a light coping on built tops
  body.push(tops(K, [...base, ...overs, ...planks], pal, map));
  fg.push(`<g mask="url(#${maskId})">${body.join('')}</g>`);
  fg.push(grassTufts(K, base.filter((s) => NATURAL.has(s.mat)), pal, map));
  // ink outline just outside every solid edge
  const ring = K.id('ink');
  K.defs.push(`<filter id="${ring}" filterUnits="userSpaceOnUse" x="-50" y="-50" width="${W + 100}" height="${H + 200}">
    <feMorphology in="SourceAlpha" operator="dilate" radius="2.8" result="fat"/>
    <feComposite in="fat" in2="SourceAlpha" operator="out" result="ring"/>
    <feFlood flood-color="${INK}"/><feComposite in2="ring" operator="in"/></filter>`);
  fg.unshift(`<g filter="url(#${ring})"><rect x="-50" y="-50" width="${W + 100}" height="${H + 200}" fill="#000" mask="url(#${maskId})"/></g>`);

  // ---------------- background ----------------
  const bg = [];
  // outdoor scenery goes behind the room interiors; lights and doors go inside them
  const INSIDE = new Set(['torch', 'lamp', 'lantern', 'tubelight', 'gateDoors', 'treasure', 'stalactites', 'ladder']);
  const props = (def.decor || []).map((d) => {
    const fn = PROPS[d.k];
    if (!fn) { console.warn('no prop', d.k); return { d, out: {} }; }
    return { d, out: fn(K, d, map) };
  });
  for (const { d, out } of props) if (out.bg && !INSIDE.has(d.k) && !d.inside) bg.push(out.bg);
  // scenery shapes painted with their material behind the soldiers, outlined in ink
  for (const g of ghosts) {
    const c = K.id('c');
    K.defs.push(`<clipPath id="${c}"><path d="${D(g.pts)}"/></clipPath>`);
    bg.push(`<g clip-path="url(#${c})">${material(K, g.mat, g.pts, pal)}</g><path d="${D(g.pts)}" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`);
  }
  const unionId = K.id('u');
  K.defs.push(`<clipPath id="${unionId}">${[...base, ...overs].map((s) => `<path d="${D(s.pts)}"/>`).join('')}</clipPath>`);
  const inner = [];
  for (const s of [...early, ...late]) {
    if (s.bg === 'open') continue; // a hole you see straight through
    const c = K.id('c');
    K.defs.push(`<clipPath id="${c}"><path d="${D(s.pts)}"/></clipPath>`);
    const kind = s.tunnel === 'rock' ? 'tunnelRock' : s.tunnel === 'stone' && s.bg !== 'cellar' ? 'tunnelStone' : s.bg;
    const ao = s.tunnel ? '#050506' : '#140b05';
    inner.push(`<g clip-path="url(#${c})">${interior(K, kind, s.pts, pal)}${[56, 34, 18].map((wd) => `<path d="${D(s.pts)}" fill="none" stroke="${ao}" stroke-width="${wd}" stroke-linejoin="round" opacity="${s.tunnel ? 0.22 : 0.18}"/>`).join('')}</g>`);
  }
  bg.push(`<g clip-path="url(#${unionId})">${inner.join('')}</g>`);

  // ---------------- props ----------------
  for (const { d, out } of props) {
    if (out.bg && (INSIDE.has(d.k) || d.inside)) bg.push(out.bg);
    if (out.fg) fg.push(out.fg);
  }

  const svg = (parts, w = W, h = H) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${K.defs.join('')}</defs>${parts.join('\n')}</svg>`;
  const layers = { fg: svg(fg), bg: svg(bg) };
  const bd = BACKDROPS[def.backdrop === 'green' ? 'village' : (def.backdrop || key)](K, map, def);
  return { W, H, layers, backdrops: bd, scale: def.art.scale, svgFor: svg };
}

// Upward-facing edges of solid shapes: grass and a sunlit rim on natural ground under open
// sky, a pale coping line on buildings.
function upEdges(K, s, map) {
  const out = [];
  const pts = s.pts;
  const n = pts.length;
  let run = [];
  const flush = () => { if (run.length > 1) out.push(run); run = []; };
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.5) continue;
    const steps = Math.max(1, Math.round(len / 6));
    for (let k = 0; k < steps; k++) {
      const x = a[0] + ((b[0] - a[0]) * k) / steps;
      const y = a[1] + ((b[1] - a[1]) * k) / steps;
      let nx = -(b[1] - a[1]) / len;
      let ny = (b[0] - a[0]) / len;
      if (K.solid(x + nx * 5, y + ny * 5)) { nx = -nx; ny = -ny; }
      const ok = ny < -0.5 && x > 0 && x < map.w && !K.solid(x + nx * 4, y + ny * 4) && K.solid(x - nx * 4, y - ny * 4);
      if (ok) run.push([x, y]); else flush();
    }
  }
  flush();
  return out;
}

function skyOpen(K, x, y) {
  for (let yy = y - 6; yy > -50; yy -= 8) if (K.solid(x, yy)) return false;
  return true;
}

function tops(K, shapes, pal, map) {
  const out = [];
  for (const s of shapes) {
    for (const run of upEdges(K, s, map)) {
      if (NATURAL.has(s.mat)) {
        // split into open-sky parts (grass) and covered parts (plain rim)
        let seg = [];
        let open = null;
        const emit = () => {
          if (seg.length > 1) {
            if (open) {
              out.push(`<path d="${L(seg.map(([x, y]) => [x, y + 12]))}" fill="none" stroke="#301b0e" stroke-width="8" stroke-linecap="round" opacity="0.28"/>`);
              out.push(`<path d="${L(seg.map(([x, y]) => [x, y + 8]))}" fill="none" stroke="${pal.grass[2]}" stroke-width="15" stroke-linecap="round"/>`);
              out.push(`<path d="${L(seg.map(([x, y]) => [x, y + 5]))}" fill="none" stroke="${pal.grass[0]}" stroke-width="10" stroke-linecap="round"/>`);
              out.push(`<path d="${L(seg.map(([x, y]) => [x, y + 2.5]))}" fill="none" stroke="${pal.grass[1]}" stroke-width="4.5" stroke-linecap="round"/>`);
            } else {
              out.push(`<path d="${L(seg.map(([x, y]) => [x, y + 3]))}" fill="none" stroke="${pal.rim}" stroke-width="4" stroke-linecap="round" opacity="0.28"/>`);
            }
          }
          seg = [];
        };
        for (const p of run) {
          const o = skyOpen(K, p[0], p[1]);
          if (open !== null && o !== open) { emit(); }
          open = o;
          seg.push(p);
        }
        emit();
      } else {
        out.push(`<path d="${L(run.map(([x, y]) => [x, y + 2.5]))}" fill="none" stroke="#fff6e0" stroke-width="4" opacity="0.55" stroke-linecap="round"/>`);
      }
    }
  }
  return out.join('');
}

function grassTufts(K, shapes, pal, map) {
  const out = [];
  for (const s of shapes) {
    for (const run of upEdges(K, s, map)) {
      for (let i = 0; i < run.length; i += 2) {
        const [x, y] = run[i];
        if (!skyOpen(K, x, y) || K.rnd() < 0.45) continue;
        const nb = 1 + ((K.rnd() * 3) | 0);
        for (let k = 0; k < nb; k++) {
          const bx = x + K.rr(-4, 4);
          const h = K.rr(6, 13);
          const lean = K.rr(-5, 5);
          out.push(`<path d="M${f1(bx - 2.2)} ${f1(y + 3)} Q${f1(bx + lean * 0.4)} ${f1(y - h * 0.6)} ${f1(bx + lean)} ${f1(y - h)} Q${f1(bx + lean * 0.2 + 1)} ${f1(y - h * 0.4)} ${f1(bx + 2.2)} ${f1(y + 3)} Z" fill="${pal.grass[k % 3]}" stroke="${INK}" stroke-width="0.8"/>`);
        }
        if (K.rnd() < 0.14) {
          out.push(`<circle cx="${f1(x + K.rr(-4, 4))}" cy="${f1(y - K.rr(4, 9))}" r="2" fill="${K.pick(['#f6de68', '#fff4d6', '#ee7a52'])}" stroke="${INK}" stroke-width="0.5"/>`);
        }
      }
    }
  }
  return out.join('');
}

// ---------------- main ----------------
const MAPSRC = {};
for (const k of Object.keys(KEYS)) MAPSRC[k] = (await import(`../../js/maps/${k}.js`)).default;
const which = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(KEYS);
mkdirSync('tools/maps/out', { recursive: true });
mkdirSync('assets/maps', { recursive: true });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
async function render(svgText, w, h, scale, file, quality = 90) {
  await page.setViewport({ width: Math.ceil(w), height: Math.ceil(h), deviceScaleFactor: scale });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svgText}</body></html>`, { waitUntil: 'load' });
  const png = await page.screenshot({ type: 'png', omitBackground: true, clip: { x: 0, y: 0, width: Math.ceil(w), height: Math.ceil(h) } });
  await sharp(png).webp({ quality, alphaQuality: 100, effort: 5 }).toFile(file);
}
for (const key of which) {
  const t0 = Date.now();
  const P = paintMap(key);
  writeFileSync(`tools/maps/out/${key}-fg.svg`, P.layers.fg);
  writeFileSync(`tools/maps/out/${key}-bg.svg`, P.layers.bg);
  await render(P.layers.fg, P.W, P.H, P.scale, `assets/maps/${key}-fg.webp`);
  await render(P.layers.bg, P.W, P.H, 1, `assets/maps/${key}-bg.webp`, 86);
  for (const [name, L0] of Object.entries(P.backdrops)) {
    writeFileSync(`tools/maps/out/${key}-${name}.svg`, L0.svg);
    await render(L0.svg, L0.w, L0.h, L0.res, `assets/maps/${key}-${name}.webp`, 82);
  }
  console.log(key, 'done', ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
await browser.close();
