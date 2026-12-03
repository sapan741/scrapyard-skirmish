// Shared painting kit for the map art: SVG helpers, materials and small drawn props.
// Everything is drawn in world units; the caller renders the SVG at the art scale.

export const INK = '#2b1d14';

export function makeKit(seed, solidFn) {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const rr = (a, b) => a + rnd() * (b - a);
  const pick = (arr) => arr[(rnd() * arr.length) | 0];
  let uid = 0;
  const defs = [];
  const id = (p) => `${p}${uid++}`;
  const solid = solidFn;
  const floorBelow = (x, y) => { while (y < 4000 && !solid(x, y)) y += 1; return y; };
  const ceilAbove = (x, y) => { while (y > -400 && !solid(x, y)) y -= 1; return y; };
  return { rnd, rr, pick, id, defs, solid, floorBelow, ceilAbove };
}

export const f1 = (n) => Math.round(n * 10) / 10;
export const D = (pts) => 'M' + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(' L') + ' Z';
export const L = (pts) => 'M' + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(' L');
export function bb(pts) {
  let a = Infinity; let b = Infinity; let c = -Infinity; let d = -Infinity;
  for (const [x, y] of pts) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; }
  return [a, b, c, d];
}
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255; let g = (n >> 8) & 255; let b = n & 255;
  if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
export function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16); const pb = parseInt(b.slice(1), 16);
  const c = [16, 8, 0].map((sh) => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}

// ---------------------------------------------------------------- materials
// Each returns SVG for the shape's bounding box; the caller clips it to the shape.

function gradient(K, [x0, y0, x1, y1], stops) {
  const g = K.id('g');
  K.defs.push(`<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" y1="${y0}" x2="0" y2="${y1}">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`);
  return `<rect x="${x0 - 4}" y="${y0 - 4}" width="${x1 - x0 + 8}" height="${y1 - y0 + 8}" fill="url(#${g})"/>`;
}

function strata(K, [x0, y0, x1, y1], cols, op = 0.5, gap = [24, 44], tilt = 0.03) {
  const out = [];
  let i = 0;
  for (let y = y0 + K.rr(10, 40); y < y1 + 30; y += K.rr(gap[0], gap[1]), i++) {
    const th = K.rr(8, 18);
    const ph = K.rnd() * 6;
    const t = (K.rnd() - 0.4) * tilt;
    const top = [];
    const bot = [];
    for (let x = x0 - 20; x <= x1 + 20; x += 24) {
      const w = 6 * Math.sin(x / 90 + ph) + 3 * Math.sin(x / 33 + ph * 2);
      top.push([x, y + w + (x - x0) * t]);
      bot.push([x, y + th + w * 0.8 + (x - x0) * t]);
    }
    out.push(`<path d="${L(top)} L${L(bot.reverse()).slice(1)} Z" fill="${cols[i % cols.length]}" opacity="${op}"/>`);
  }
  return out.join('');
}

function stones(K, [x0, y0, x1, y1], n, cols, edge, rmin = 3, rmax = 8) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const x = K.rr(x0, x1);
    const y = K.rr(y0, y1);
    const r = K.rr(rmin, rmax);
    if (![[0, 0], [r + 7, 0], [-r - 7, 0], [0, r + 7], [0, -r - 7]].every(([a, b]) => K.solid(x + a, y + b))) continue;
    const pts = [];
    const m = 6 + ((K.rnd() * 3) | 0);
    for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2; const q = r * K.rr(0.75, 1.1); pts.push([x + Math.cos(a) * q * 1.25, y + Math.sin(a) * q]); }
    out.push(`<path d="${D(pts)}" fill="${K.pick(cols)}" stroke="${edge}" stroke-width="1.4" stroke-linejoin="round"/>`);
  }
  return out.join('');
}

function blocks(K, [x0, y0, x1, y1], { base, mortar, bw, bh, vary = 0.07, band = 0 }) {
  const out = [`<rect x="${x0 - 2}" y="${y0 - 2}" width="${x1 - x0 + 4}" height="${y1 - y0 + 4}" fill="${base}"/>`];
  let row = 0;
  for (let y = y0; y < y1; y += bh, row++) {
    const off = row % 2 ? bw / 2 : 0;
    if (band && row % band === band - 1) {
      out.push(`<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${bh}" fill="${shade(base, -0.08)}"/>`);
      out.push(`<path d="M${x0} ${y + bh * 0.5} L${x1} ${y + bh * 0.5}" stroke="${shade(base, 0.25)}" stroke-width="2"/>`);
      continue;
    }
    for (let x = x0 - off; x < x1; x += bw) {
      const t = (K.rnd() - 0.5) * vary * 2;
      if (Math.abs(t) > vary * 0.4) out.push(`<rect x="${f1(x)}" y="${y}" width="${bw}" height="${bh}" fill="${shade(base, t)}"/>`);
    }
    out.push(`<path d="M${x0} ${y} L${x1} ${y}" stroke="${mortar}" stroke-width="1.6"/>`);
    for (let x = x0 - off; x < x1; x += bw) out.push(`<path d="M${f1(x)} ${y} L${f1(x)} ${y + bh}" stroke="${mortar}" stroke-width="1.6"/>`);
  }
  return out.join('');
}

function plaster(K, [x0, y0, x1, y1], base, { dado, dadoH = 44, cornice, blotch = 0.06 } = {}) {
  const out = [`<rect x="${x0 - 2}" y="${y0 - 2}" width="${x1 - x0 + 4}" height="${y1 - y0 + 4}" fill="${base}"/>`];
  const n = Math.ceil(((x1 - x0) * (y1 - y0)) / 9000);
  for (let i = 0; i < n; i++) {
    out.push(`<ellipse cx="${f1(K.rr(x0, x1))}" cy="${f1(K.rr(y0, y1))}" rx="${f1(K.rr(14, 46))}" ry="${f1(K.rr(8, 22))}" fill="${K.rnd() < 0.5 ? shade(base, -0.12) : shade(base, 0.12)}" opacity="${blotch * 2}"/>`);
  }
  if (dado) out.push(`<rect x="${x0 - 2}" y="${y1 - dadoH}" width="${x1 - x0 + 4}" height="${dadoH + 2}" fill="${dado}"/><path d="M${x0} ${y1 - dadoH} L${x1} ${y1 - dadoH}" stroke="${shade(dado, -0.3)}" stroke-width="2"/>`);
  if (cornice) out.push(`<rect x="${x0 - 2}" y="${y0 - 2}" width="${x1 - x0 + 4}" height="16" fill="${cornice}"/><path d="M${x0} ${y0 + 14} L${x1} ${y0 + 14}" stroke="${shade(cornice, -0.3)}" stroke-width="2"/>`);
  return out.join('');
}

function strokes(K, [x0, y0, x1, y1], base, cols, n, len, angle = 0.3) {
  const out = [`<rect x="${x0 - 2}" y="${y0 - 2}" width="${x1 - x0 + 4}" height="${y1 - y0 + 4}" fill="${base}"/>`];
  for (let i = 0; i < n; i++) {
    const x = K.rr(x0, x1); const y = K.rr(y0, y1); const a = (K.rnd() - 0.5) * angle + Math.PI / 2; const l = K.rr(len * 0.5, len);
    out.push(`<path d="M${f1(x)} ${f1(y)} l${f1(Math.cos(a) * l)} ${f1(Math.sin(a) * l)}" stroke="${K.pick(cols)}" stroke-width="${f1(K.rr(1.2, 2.4))}" stroke-linecap="round"/>`);
  }
  return out.join('');
}

export function material(K, mat, pts, palette = {}) {
  const b = bb(pts);
  const [x0, y0, x1, y1] = b;
  const area = (x1 - x0) * (y1 - y0);
  switch (mat) {
    case 'rock': {
      const p = palette.rock || ['#c98f5e', '#ac7046', '#83512f'];
      return gradient(K, b, p) + strata(K, b, [shade(p[0], 0.1), shade(p[1], -0.06), shade(p[0], -0.04)], 0.45)
        + stones(K, b, area / 2600, [shade(p[0], 0.45), shade(p[0], 0.32)], shade(p[2], -0.2), 3, 9)
        + cracks(K, b, area / 60000, shade(p[2], -0.15));
    }
    case 'earth': {
      const p = palette.earth || ['#ba8b59', '#9b6f45', '#7b5535'];
      return gradient(K, b, p) + strata(K, b, [shade(p[0], 0.06), shade(p[1], -0.05)], 0.35, [30, 60], 0.01)
        + stones(K, b, area / 3600, [shade(p[0], 0.38), shade(p[0], 0.25), '#b8b2a6'], shade(p[2], -0.2), 2.5, 7);
    }
    case 'sandstone':
      return blocks(K, b, { base: palette.sandstone || '#dba865', mortar: '#a5703b', bw: 46, bh: 23, vary: 0.06 })
        + `<rect x="${x0}" y="${y1 - 70}" width="${x1 - x0}" height="70" fill="#5b3418" opacity="0.12"/>`;
    case 'stone':
      return blocks(K, b, { base: palette.stone || '#d6bd8c', mortar: '#a38a5f', bw: 64, bh: 32, vary: 0.05, band: 5 });
    case 'plinth':
      return blocks(K, b, { base: '#b4ab9a', mortar: '#857d6d', bw: 40, bh: 20, vary: 0.06 });
    case 'brick':
      return blocks(K, b, { base: '#b85d40', mortar: '#e0c9a8', bw: 24, bh: 12, vary: 0.08 });
    // golden facade: warm gold blocks with bright trim lines
    case 'gold':
      return blocks(K, b, { base: '#e8b84a', mortar: '#b8862a', bw: 56, bh: 28, vary: 0.06, band: 5 })
        + `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="10" fill="#fff0b8"/><rect x="${x0}" y="${y0 + 10}" width="${x1 - x0}" height="4" fill="#a8741e"/>`;
    case 'goldDome':
      return gradient(K, b, ['#ffe58a', '#f0b83c', '#c98a1e'])
        + Array.from({ length: Math.round((x1 - x0) / 16) }, (_, i) => `<path d="M${f1(x0 + 8 + i * 16)} ${y0} L${f1(x0 + 8 + i * 16)} ${y1}" stroke="#b07a1c" stroke-width="1.6" opacity="0.6"/>`).join('')
        + `<ellipse cx="${f1(x0 + (x1 - x0) * 0.35)}" cy="${f1(y0 + (y1 - y0) * 0.35)}" rx="${f1((x1 - x0) * 0.12)}" ry="${f1((y1 - y0) * 0.18)}" fill="#fff6cc" opacity="0.7"/>`
        + `<rect x="${x0}" y="${y1 - 12}" width="${x1 - x0}" height="12" fill="#b8862a"/>`;
    case 'dome':
      return plaster(K, b, palette.dome || '#eedfbd', { blotch: 0.03 })
        + Array.from({ length: Math.round((x1 - x0) / 16) }, (_, i) => `<path d="M${f1(x0 + 8 + i * 16)} ${y0} L${f1(x0 + 8 + i * 16)} ${y1}" stroke="#c9b48a" stroke-width="1.6" opacity="0.7"/>`).join('')
        + `<rect x="${x0}" y="${y1 - 12}" width="${x1 - x0}" height="12" fill="#c9a66d"/>`;
    case 'plaster':
      return plaster(K, b, palette.plaster || '#ecd08e', { dado: '#c07a45', dadoH: 40, cornice: '#fff4dc' });
    case 'haveli':
      return plaster(K, b, '#e2a27b', { dado: '#b9673f', dadoH: 40, cornice: '#fbeedd' })
        + `<path d="M${x0} ${y0 + 200} L${x1} ${y0 + 200}" stroke="#fbeedd" stroke-width="6"/>`;
    case 'mud':
      return plaster(K, b, '#c38b56', { dado: '#a8703f', dadoH: 26, blotch: 0.1 })
        + mandana(K, x0, x1, y1 - 30);
    case 'limewash':
      return plaster(K, b, '#e1ebf0', { dado: '#6f9bcc', dadoH: 48, cornice: '#ffffff', blotch: 0.04 });
    case 'tank':
      return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#2d3035"/>` + [0.25, 0.5, 0.75].map((t) => `<path d="M${x0} ${f1(y0 + (y1 - y0) * t)} L${x1} ${f1(y0 + (y1 - y0) * t)}" stroke="#4a4f57" stroke-width="3"/>`).join('')
        + `<rect x="${x0 + 6}" y="${y0}" width="8" height="${y1 - y0}" fill="#545a63" opacity="0.7"/>`;
    case 'thatch':
      return strokes(K, b, '#c49b4b', ['#9c7633', '#ddb865', '#b18838'], area / 30, 22, 0.6);
    case 'hay':
      return strokes(K, b, '#d8b45a', ['#b8913e', '#ecd185', '#c9a24a'], area / 26, 18, 1.2);
    case 'bark':
      return `<rect x="${x0 - 2}" y="${y0 - 2}" width="${x1 - x0 + 4}" height="${y1 - y0 + 4}" fill="#8f6d50"/>`
        + Array.from({ length: Math.ceil((x1 - x0) / 7) }, (_, i) => {
          const x = x0 + i * 7 + K.rr(-2, 2);
          return `<path d="M${f1(x)} ${y0} Q${f1(x + K.rr(-6, 6))} ${f1((y0 + y1) / 2)} ${f1(x + K.rr(-3, 3))} ${y1}" stroke="${K.pick(['#6e5038', '#a5825f', '#7a5a40'])}" stroke-width="${f1(K.rr(1.4, 2.6))}" fill="none"/>`;
        }).join('');
    case 'wood':
      return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#a06d3e"/>` + Array.from({ length: Math.ceil((x1 - x0) / 26) }, (_, i) => `<path d="M${x0 + i * 26} ${y0} L${x0 + i * 26} ${y1}" stroke="#6e4524" stroke-width="1.6"/>`).join('')
        + `<path d="M${x0} ${y0 + 2} L${x1} ${y0 + 2}" stroke="#c99a63" stroke-width="2"/>`;
    case 'concrete':
      return plaster(K, b, '#c9c3b6', { blotch: 0.08 }) + [0.33, 0.66].map((t) => `<path d="M${x0} ${f1(y0 + (y1 - y0) * t)} L${x1} ${f1(y0 + (y1 - y0) * t)}" stroke="#a59f92" stroke-width="2"/>`).join('')
        + Array.from({ length: 6 }, () => { const x = K.rr(x0, x1); return `<path d="M${f1(x)} ${y0 + 10} l${f1(K.rr(-3, 3))} ${f1(K.rr(20, (y1 - y0) * 0.7))}" stroke="#8f887b" stroke-width="5" opacity="0.25" stroke-linecap="round"/>`; }).join('');
    case 'ballast': {
      const out = [gradient(K, b, ['#7c6650', '#6a5540', '#54412f'])];
      out.push(`<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="30" fill="#8b8780"/>`);
      for (let i = 0; i < (x1 - x0) / 3; i++) out.push(`<circle cx="${f1(K.rr(x0, x1))}" cy="${f1(y0 + K.rr(2, 30))}" r="${f1(K.rr(1.8, 3.8))}" fill="${K.pick(['#a7a39b', '#6f6b64', '#97928a', '#5f5b55'])}"/>`);
      out.push(stones(K, [x0, y0 + 40, x1, y1], area / 9000, ['#9c8a74', '#8a7864'], '#4a3a2b', 3, 7));
      return out.join('');
    }
    case 'road':
      return gradient(K, b, ['#7c6650', '#6a5540']) + `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="18" fill="#56595e"/><path d="M${x0} ${y0 + 2} L${x1} ${y0 + 2}" stroke="#777b80" stroke-width="2"/>`;
    case 'station':
      return plaster(K, b, '#efd394', { dado: '#8e302b', dadoH: 46, cornice: '#8e302b', blotch: 0.04 })
        + Array.from({ length: Math.floor((x1 - x0) / 92) + 1 }, (_, i) => `<rect x="${f1(x0 + i * 92 - 7)}" y="${y0 + 16}" width="14" height="${f1(y1 - y0 - 62)}" fill="#f7e2b0"/>`).join('');
    case 'platform':
      return blocks(K, b, { base: '#a39d93', mortar: '#7d776e', bw: 52, bh: 26, vary: 0.05 }) + `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="12" fill="#cfc9bd"/>`;
    case 'coach':
      return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#2d5fa6"/><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="8" fill="#b8c0c8"/>`;
    case 'loco':
      return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#93362a"/><rect x="${x0}" y="${y1 - 34}" width="${x1 - x0}" height="10" fill="#f0d46a"/>`;
    case 'cabin':
      return plaster(K, b, '#ead9ac', { dado: '#8e302b', dadoH: 18, cornice: '#8e302b' });
    case 'steel':
      return `<rect x="${x0 - 2}" y="${y0 - 2}" width="${x1 - x0 + 4}" height="${y1 - y0 + 4}" fill="#6f817a"/>`;
    case 'tin':
      return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#9aa4aa"/>` + Array.from({ length: Math.ceil((x1 - x0) / 10) }, (_, i) => `<path d="M${x0 + i * 10} ${y0} L${x0 + i * 10} ${y1}" stroke="#7d878d" stroke-width="2"/>`).join('');
    // grey boulders bedded in soil
    case 'boulders': {
      let s = '';
      for (let i = 0; i < area / 700; i++) {
        const x = K.rr(x0, x1); const y = K.rr(y0, y1); const r = K.rr(12, 26);
        const pts = []; const m = 6 + ((K.rnd() * 3) | 0);
        for (let k = 0; k < m; k++) { const a = (k / m) * Math.PI * 2 + K.rnd() * 0.3; const q = r * K.rr(0.75, 1.1); pts.push([x + Math.cos(a) * q * 1.3, y + Math.sin(a) * q]); }
        s += `<path d="${D(pts)}" fill="${K.pick(['#8d8e8f', '#7a7b7d', '#9b9c9b', '#6c6d70'])}" stroke="#3e3f42" stroke-width="1.8" stroke-linejoin="round"/>`;
      }
      return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#6f6f70"/>` + s;
    }
    // dressed grey stone for tunnel portals
    case 'portal':
      return blocks(K, b, { base: '#8e8f8b', mortar: '#4f504c', bw: 30, bh: 15, vary: 0.07 })
        + `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="8" fill="#a9aaa5"/><rect x="${x0}" y="${y1 - 26}" width="${x1 - x0}" height="26" fill="#1a1a1a" opacity="0.18"/>`;
    // linings around tunnels: hard fractured rock, charcoal masonry, poured concrete
    case 'liningRock': {
      let s = gradient(K, b, ['#6f7074', '#5a5b60', '#46474b']);
      const n = area / 420;
      for (let i = 0; i < n; i++) {
        const x = K.rr(x0, x1); const y = K.rr(y0, y1); const r = K.rr(7, 15);
        const pts = []; const m = 5 + ((K.rnd() * 3) | 0);
        for (let k = 0; k < m; k++) { const a = (k / m) * Math.PI * 2 + K.rnd() * 0.4; const q = r * K.rr(0.7, 1.15); pts.push([x + Math.cos(a) * q * 1.3, y + Math.sin(a) * q]); }
        s += `<path d="${D(pts)}" fill="${K.pick(['#7d7e82', '#66676b', '#55565a', '#8a8b8e'])}" stroke="#36373a" stroke-width="1.3" stroke-linejoin="round"/>`;
      }
      return s;
    }
    case 'liningStone':
      return blocks(K, b, { base: '#5e6065', mortar: '#34363a', bw: 30, bh: 15, vary: 0.08 });
    case 'liningConcrete':
      return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#9c9f9c"/>` + Array.from({ length: Math.ceil((x1 - x0) / 120) }, (_, i) => `<path d="M${x0 + i * 120} ${y0} L${x0 + i * 120} ${y1}" stroke="#7d807d" stroke-width="2"/>`).join('');
    default:
      return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#999"/>`;
  }
}

function cracks(K, [x0, y0, x1, y1], n, col) {
  const out = [];
  for (let k = 0; k < n; k++) {
    let x = K.rr(x0, x1); let y = K.rr(y0, y1);
    if (!K.solid(x, y)) continue;
    const pts = [[x, y]];
    for (let i = 0; i < 4; i++) { x += K.rr(-15, 15); y += K.rr(8, 22); pts.push([x, y]); }
    out.push(`<path d="${L(pts)}" fill="none" stroke="${col}" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>`);
  }
  return out.join('');
}

// white folk-art dots and triangles along the foot of a mud wall
function mandana(K, x0, x1, y) {
  const out = [];
  for (let x = x0 + 14; x < x1 - 10; x += 26) {
    out.push(`<path d="M${x - 8} ${y + 10} L${x} ${y - 2} L${x + 8} ${y + 10}" fill="none" stroke="#f5efe2" stroke-width="2"/>`);
    out.push(`<circle cx="${x}" cy="${y + 16}" r="2.2" fill="#f5efe2"/>`);
  }
  return out.join('');
}

// ---------------------------------------------------------------- interiors (bg)
export function interior(K, kind, pts, theme = {}) {
  const b = bb(pts);
  const [x0, y0, x1, y1] = b;
  const area = (x1 - x0) * (y1 - y0);
  const wall = theme.roomWall || '#7a5236';
  switch (kind) {
    // the back wall of the stepwell: sandstone courses with rows of arched galleries
    case 'wellFacade': {
      let s = blocks(K, b, { base: '#d9bb86', mortar: '#a88a5c', bw: 48, bh: 24, vary: 0.05 });
      const rows = [[620, 690], [730, 790], [840, 900], [930, 1000]];
      rows.forEach(([ta, tb], i) => {
        const n = 4 + i;
        const span = (x1 - x0) * (0.86 - i * 0.12);
        const cx = (x0 + x1) / 2;
        const w = span / n;
        for (let k = 0; k < n; k++) {
          const ax = cx - span / 2 + k * w + w * 0.18;
          const aw = w * 0.64;
          s += `<path d="M${f1(ax)} ${tb} L${f1(ax)} ${f1(ta + (tb - ta) * 0.4)} Q${f1(ax)} ${ta} ${f1(ax + aw / 2)} ${ta} Q${f1(ax + aw)} ${ta} ${f1(ax + aw)} ${f1(ta + (tb - ta) * 0.4)} L${f1(ax + aw)} ${tb} Z" fill="#6a5238" stroke="#4a3a26" stroke-width="2.4"/>`;
        }
        s += `<rect x="${x0}" y="${tb}" width="${x1 - x0}" height="8" fill="#e9d2a2" opacity="0.9"/>`;
      });
      return s + `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="url(#${depthGrad(K, b)})"/>`;
    }
    // back wall of a main tunnel cut through hard rock: charcoal stone, faint beds and cracks
    case 'tunnelRock': {
      let s = gradient(K, b, ['#4a4c51', '#393b3f', '#2b2d30']);
      for (let i = 0; i < area / 2600; i++) s += `<ellipse cx="${f1(K.rr(x0, x1))}" cy="${f1(K.rr(y0, y1))}" rx="${f1(K.rr(18, 40))}" ry="${f1(K.rr(10, 22))}" fill="${K.pick(['#55575c', '#43454a'])}" stroke="#26282b" stroke-width="1.6" opacity="0.55"/>`;
      s += strata(K, b, ['#5a5c61', '#2a2c2f'], 0.22, [26, 44], 0.02);
      for (let i = 0; i < area / 7000; i++) {
        let x = K.rr(x0, x1); let y = K.rr(y0, y1);
        const p = [[x, y]];
        for (let k = 0; k < 3; k++) { x += K.rr(-14, 14); y += K.rr(6, 16); p.push([x, y]); }
        s += `<path d="${L(p)}" fill="none" stroke="#1b1c1e" stroke-width="1.6" opacity="0.6"/>`;
      }
      for (let i = 0; i < area / 9000; i++) s += `<ellipse cx="${f1(K.rr(x0, x1))}" cy="${f1(K.rr(y0, y1))}" rx="${f1(K.rr(10, 26))}" ry="${f1(K.rr(5, 12))}" fill="#5c5e63" opacity="0.25"/>`;
      return s;
    }
    // back wall of a lined passage or shaft: charcoal masonry with support arches
    case 'tunnelStone': {
      let s = blocks(K, b, { base: '#4a4d51', mortar: '#303236', bw: 40, bh: 20, vary: 0.06 });
      const wide = x1 - x0 > y1 - y0;
      if (wide) {
        for (let x = x0 + 90; x < x1 - 40; x += 180) {
          s += `<rect x="${x - 9}" y="${y0}" width="18" height="${y1 - y0}" fill="#5a5d62"/><path d="M${x - 9} ${y0} L${x - 9} ${y1} M${x + 9} ${y0} L${x + 9} ${y1}" stroke="#2a2c30" stroke-width="2"/>`;
          if (x + 180 < x1) s += `<path d="M${x + 9} ${y0 + 26} Q${x + 90} ${y0 - 4} ${x + 171} ${y0 + 26}" fill="none" stroke="#5a5d62" stroke-width="8"/>`;
        }
      } else {
        for (let y = y0 + 60; y < y1; y += 90) s += `<path d="M${x0} ${y} L${x1} ${y - 30}" stroke="#5a5d62" stroke-width="6"/>`;
      }
      return s + `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="url(#${depthGrad(K, b)})"/>`;
    }
    case 'cave':
    case 'cellar':
    case 'wellshaft': {
      const base = kind === 'cave' ? (theme.cave || ['#5a3d2a', '#3b281b']) : ['#4b3a2c', '#2f241b'];
      let s = kind === 'cellar' ? interior(K, 'tunnelStone', pts, theme) : gradient(K, b, base) + strata(K, b, ['#ffd9a8'], 0.05, [20, 30], 0.01);
      if (kind === 'cellar') for (let i = 0; i < (x1 - x0) / 120; i++) s += sack(K, K.rr(x0 + 30, x1 - 30), K.floorBelow(K.rr(x0 + 30, x1 - 30) | 0, (y0 + y1) / 2));
      return s;
    }
    case 'stairwell':
      return gradient(K, b, ['#5f4a39', '#3e3024']) + Array.from({ length: Math.ceil((y1 - y0) / 24) }, (_, i) => `<path d="M${x0} ${y0 + i * 24} l${x1 - x0} ${-((x1 - x0) * 0.5)}" stroke="#7c6450" stroke-width="3" opacity="0.6"/>`).join('');
    case 'gate':
      return gradient(K, b, ['#3e2a1c', '#24180f']);
    case 'room':
    case 'hall':
    case 'office':
    case 'limeroom':
    case 'mudroom': {
      const base = kind === 'office' ? '#b9a27a' : kind === 'mudroom' ? '#8e6440' : kind === 'limeroom' ? '#a9bcc8' : wall;
      let s = plaster(K, b, base, { dado: shade(base, -0.25), dadoH: Math.min(30, (y1 - y0) * 0.25), blotch: 0.05 });
      // arched niches along the back wall
      if (kind !== 'office' && y1 - y0 > 70) for (let x = x0 + 40; x < x1 - 40; x += 90) s += niche(x, y1 - Math.min(30, (y1 - y0) * 0.25) - 8, Math.min(46, (y1 - y0) * 0.45), shade(base, -0.3));
      if (kind === 'office' && y1 - y0 > 60) for (let x = x0 + 50; x < x1 - 50; x += 140) s += `<rect x="${x}" y="${y0 + 18}" width="44" height="30" fill="#f3ead6" stroke="${INK}" stroke-width="1.6" opacity="0.8"/><path d="M${x + 6} ${y0 + 28} h30 M${x + 6} ${y0 + 36} h24" stroke="#888" stroke-width="2"/>`;
      return s;
    }
    case 'well': {
      // the back wall of the stepwell: rows of tiny zig-zag stair flights, darker with depth
      let s = gradient(K, b, ['#d8be8d', '#a98a5d', '#5f4c36']);
      const rows = Math.ceil((y1 - y0) / 46);
      for (let r = 0; r < rows; r++) {
        const y = y0 + 16 + r * 46;
        const dark = shade('#8d7350', -Math.min(0.5, (r / rows) * 0.6));
        s += `<path d="M${x0} ${y + 30} L${x1} ${y + 30}" stroke="${shade('#cdb284', -r / rows * 0.45)}" stroke-width="10"/>`;
        for (let x = x0 + (r % 2 ? 0 : 30); x < x1; x += 60) {
          s += `<path d="M${x} ${y + 26} l15 -10 l15 10" fill="none" stroke="${dark}" stroke-width="3"/>`;
          for (let k = 0; k < 4; k++) s += `<path d="M${f1(x + 2 + k * 3.5)} ${f1(y + 24 - k * 2.6)} h3" stroke="${dark}" stroke-width="1.5"/>`;
        }
      }
      return s;
    }
    case 'gallery':
      return gradient(K, b, ['#a88d65', '#6f5a40']) + Array.from({ length: Math.floor((x1 - x0) / 70) }, (_, i) => niche(x0 + 50 + i * 70, y1 - 14, 60, '#5a4733')).join('');
    case 'subway':
      return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#8e9491"/>` + blocksTile(x0, y0, x1, y1) + `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="12" fill="#5d6260"/><rect x="${x0}" y="${y1 - 26}" width="${x1 - x0}" height="26" fill="#5f6462"/>` + `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="url(#${depthGrad(K, b)})"/>`;
    case 'coach':
      return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#9dbbd0"/>` + Array.from({ length: Math.floor((x1 - x0) / 56) }, (_, i) => {
        const x = x0 + 14 + i * 56;
        return `<rect x="${x}" y="${y1 - 30}" width="36" height="12" rx="3" fill="#4d7fb3" stroke="${INK}" stroke-width="1.2"/><rect x="${x}" y="${y1 - 46}" width="8" height="22" rx="2" fill="#4d7fb3" stroke="${INK}" stroke-width="1.2"/><rect x="${x}" y="${y0 + 10}" width="36" height="6" fill="#6f8fa8"/>`;
      }).join('');
    case 'gangway':
      return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#2f3337"/>` + Array.from({ length: Math.ceil((x1 - x0) / 6) }, (_, i) => `<path d="M${x0 + i * 6} ${y0} L${x0 + i * 6} ${y1}" stroke="#454a50" stroke-width="2"/>`).join('');
    default:
      return gradient(K, b, ['#5a3d2a', '#3b281b']);
  }
}

// a soft top-to-bottom darkening used over interior walls
function depthGrad(K, [x0, y0, x1, y1]) {
  const g = K.id('dg');
  K.defs.push(`<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" y1="${y0}" x2="0" y2="${y1}"><stop offset="0" stop-color="#000" stop-opacity="0.05"/><stop offset="1" stop-color="#000" stop-opacity="0.35"/></linearGradient>`);
  return g;
}

function blocksTile(x0, y0, x1, y1) {
  let s = '';
  for (let y = y0; y < y1 - 26; y += 16) s += `<path d="M${x0} ${y} L${x1} ${y}" stroke="#a4aaa7" stroke-width="1.2"/>`;
  return s;
}

function niche(cx, base, h, col) {
  const w = h * 0.55;
  return `<path d="M${f1(cx - w / 2)} ${base} L${f1(cx - w / 2)} ${f1(base - h * 0.62)} Q${f1(cx - w / 2)} ${f1(base - h)} ${cx} ${f1(base - h)} Q${f1(cx + w / 2)} ${f1(base - h)} ${f1(cx + w / 2)} ${f1(base - h * 0.62)} L${f1(cx + w / 2)} ${base} Z" fill="${col}" opacity="0.75"/>`;
}

function sack(K, x, y) {
  return `<path d="M${f1(x - 16)} ${y} Q${f1(x - 18)} ${f1(y - 30)} ${x} ${f1(y - 34)} Q${f1(x + 18)} ${f1(y - 30)} ${f1(x + 16)} ${y} Z" fill="#c9b17e" stroke="${INK}" stroke-width="1.6" opacity="0.8"/>`;
}
