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
    const th = K.rr(9, 20);
    const ph = K.rnd() * 6;
    const t = (K.rnd() - 0.4) * tilt;
    const top = [];
    const bot = [];
    for (let x = x0 - 20; x <= x1 + 20; x += 22) {
      const w = 6 * Math.sin(x / 88 + ph) + 3 * Math.sin(x / 31 + ph * 2);
      top.push([x, y + w + (x - x0) * t]);
      bot.push([x, y + th + w * 0.8 + (x - x0) * t]);
    }
    const c = cols[i % cols.length];
    out.push(`<path d="${L(top)} L${L(bot.reverse()).slice(1)} Z" fill="${c}" opacity="${op}"/>`);
    if (i % 2 === 0) {
      out.push(`<path d="${L(top)}" fill="none" stroke="${shade(c, 0.22)}" stroke-width="1.3" opacity="${f1(op * 0.7)}"/>`);
      out.push(`<path d="${L(bot)}" fill="none" stroke="${shade(c, -0.35)}" stroke-width="1.5" opacity="${f1(op * 0.6)}"/>`);
    }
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
    const ang = K.rnd() * 0.6;
    for (let i = 0; i < m; i++) {
      const a = ang + (i / m) * Math.PI * 2;
      const q = r * K.rr(0.75, 1.1);
      pts.push([x + Math.cos(a) * q * 1.3, y + Math.sin(a) * q]);
    }
    const c = K.pick(cols);
    out.push(`<path d="${D(pts)}" fill="${c}" stroke="${edge}" stroke-width="1.3" stroke-linejoin="round" opacity="0.88"/>`);
    if (r > 4.5) {
      out.push(`<path d="M${f1(x - r * 0.65)} ${f1(y - r * 0.25)} Q${f1(x)} ${f1(y - r * 0.72)} ${f1(x + r * 0.55)} ${f1(y - r * 0.3)}" fill="none" stroke="${shade(c, 0.26)}" stroke-width="1.2" stroke-linecap="round" opacity="0.65"/>`);
    }
  }
  return out.join('');
}

function blocks(K, [x0, y0, x1, y1], { base, mortar, bw, bh, vary = 0.07, band = 0, bevel = true }) {
  const out = [`<rect x="${x0 - 2}" y="${y0 - 2}" width="${x1 - x0 + 4}" height="${y1 - y0 + 4}" fill="${base}"/>`];
  let row = 0;
  for (let y = y0; y < y1; y += bh, row++) {
    const off = row % 2 ? bw / 2 : 0;
    if (band && row % band === band - 1) {
      out.push(`<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${bh}" fill="${shade(base, -0.1)}"/>`);
      out.push(`<path d="M${x0} ${y + 2} L${x1} ${y + 2}" stroke="${shade(base, 0.24)}" stroke-width="1.8" opacity="0.7"/>`);
      out.push(`<path d="M${x0} ${f1(y + bh * 0.5)} L${x1} ${f1(y + bh * 0.5)}" stroke="${shade(base, 0.22)}" stroke-width="2"/>`);
      out.push(`<path d="M${x0} ${y + bh - 1} L${x1} ${y + bh - 1}" stroke="${mortar}" stroke-width="1.6"/>`);
      continue;
    }
    for (let x = x0 - off; x < x1; x += bw) {
      const t = (K.rnd() - 0.5) * vary * 2;
      if (Math.abs(t) > vary * 0.3) out.push(`<rect x="${f1(x)}" y="${y}" width="${bw}" height="${bh}" fill="${shade(base, t)}"/>`);
      if (bevel && K.rnd() < 0.35) {
        out.push(`<path d="M${f1(x + 2)} ${y + 2} h${bw - 5}" stroke="${shade(base, 0.2)}" stroke-width="1.2" opacity="0.45"/>`);
      }
    }
    out.push(`<path d="M${x0} ${y} L${x1} ${y}" stroke="${mortar}" stroke-width="1.6"/>`);
    if (bevel) out.push(`<path d="M${x0} ${y + 1.5} L${x1} ${y + 1.5}" stroke="${shade(base, 0.16)}" stroke-width="1" opacity="0.5"/>`);
    for (let x = x0 - off; x < x1; x += bw) out.push(`<path d="M${f1(x)} ${y} L${f1(x)} ${y + bh}" stroke="${mortar}" stroke-width="1.5"/>`);
  }
  return out.join('');
}

function plaster(K, [x0, y0, x1, y1], base, { dado, dadoH = 44, cornice, blotch = 0.06 } = {}) {
  const out = [`<rect x="${x0 - 2}" y="${y0 - 2}" width="${x1 - x0 + 4}" height="${y1 - y0 + 4}" fill="${base}"/>`];
  const n = Math.ceil(((x1 - x0) * (y1 - y0)) / 7500);
  for (let i = 0; i < n; i++) {
    out.push(`<ellipse cx="${f1(K.rr(x0, x1))}" cy="${f1(K.rr(y0, y1))}" rx="${f1(K.rr(16, 52))}" ry="${f1(K.rr(8, 26))}" fill="${K.rnd() < 0.5 ? shade(base, -0.14) : shade(base, 0.1)}" opacity="${blotch * 2}"/>`);
  }
  if (dado) {
    out.push(`<rect x="${x0 - 2}" y="${y1 - dadoH}" width="${x1 - x0 + 4}" height="${dadoH + 2}" fill="${dado}"/>`);
    out.push(`<path d="M${x0} ${y1 - dadoH} L${x1} ${y1 - dadoH}" stroke="${shade(dado, -0.35)}" stroke-width="2.2"/>`);
    out.push(`<path d="M${x0} ${y1 - dadoH + 2} L${x1} ${y1 - dadoH + 2}" stroke="${shade(dado, 0.25)}" stroke-width="1.4" opacity="0.7"/>`);
  }
  if (cornice) {
    out.push(`<rect x="${x0 - 2}" y="${y0 - 2}" width="${x1 - x0 + 4}" height="16" fill="${cornice}"/>`);
    out.push(`<path d="M${x0} ${y0 + 14} L${x1} ${y0 + 14}" stroke="${shade(cornice, -0.32)}" stroke-width="2"/>`);
    out.push(`<rect x="${x0}" y="${y0 + 15}" width="${x1 - x0}" height="12" fill="#2b1d14" opacity="0.1"/>`);
  }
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
      const seep = Array.from({ length: Math.min(28, Math.ceil((x1 - x0) / 110)) }, () => {
        const sx = K.rr(x0 + 20, x1 - 20);
        const sy = K.rr(y0 + 20, Math.min(y1 - 60, y0 + (y1 - y0) * 0.55));
        if (!K.solid(sx, sy)) return '';
        return `<path d="M${f1(sx)} ${f1(sy)} q${f1(K.rr(-6, 6))} ${f1(K.rr(40, 90))} ${f1(K.rr(-4, 4))} ${f1(K.rr(90, 190))}" stroke="${shade(p[2], -0.25)}" stroke-width="${f1(K.rr(3, 8))}" fill="none" opacity="0.22" stroke-linecap="round"/>`;
      }).join('');
      return gradient(K, b, p) + strata(K, b, [shade(p[0], 0.12), shade(p[1], -0.07), shade(p[0], -0.05)], 0.48)
        + seep
        + stones(K, b, area / 3200, [shade(p[0], 0.22), shade(p[1], 0.1), shade(p[1], -0.06)], shade(p[2], -0.25), 3, 9.5)
        + cracks(K, b, area / 48000, shade(p[2], -0.22));
    }
    case 'earth': {
      const p = palette.earth || ['#ba8b59', '#9b6f45', '#7b5535'];
      return gradient(K, b, p) + strata(K, b, [shade(p[0], 0.08), shade(p[1], -0.06)], 0.36, [30, 56], 0.015)
        + stones(K, b, area / 4000, [shade(p[0], 0.2), shade(p[1], 0.08), '#9b9487'], shade(p[2], -0.25), 2.5, 7)
        + cracks(K, b, area / 75000, shade(p[2], -0.2));
    }
    case 'sandstone':
      return blocks(K, b, { base: palette.sandstone || '#dba865', mortar: '#9e6833', bw: 46, bh: 23, vary: 0.08, band: 6 })
        + `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="10" fill="#f5d393" opacity="0.7"/>`
        + `<rect x="${x0}" y="${y1 - 75}" width="${x1 - x0}" height="75" fill="#4f2a10" opacity="0.18"/>`;
    case 'stone':
      return blocks(K, b, { base: palette.stone || '#d6bd8c', mortar: '#9c8357', bw: 64, bh: 32, vary: 0.065, band: 5 })
        + `<rect x="${x0}" y="${y1 - 48}" width="${x1 - x0}" height="48" fill="#3b2c1a" opacity="0.14"/>`;
    case 'plinth':
      return blocks(K, b, { base: '#b4ab9a', mortar: '#7c7464', bw: 40, bh: 20, vary: 0.07 });
    case 'brick':
      return blocks(K, b, { base: '#b85d40', mortar: '#e0c9a8', bw: 24, bh: 12, vary: 0.09 });
    // golden facade: burnished sandstone-gold blocks with carved frieze moldings
    case 'gold':
      return blocks(K, b, { base: '#dfa93d', mortar: '#a4701c', bw: 54, bh: 27, vary: 0.07, band: 5 })
        + `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="11" fill="#fce494"/><rect x="${x0}" y="${y0 + 11}" width="${x1 - x0}" height="5" fill="#9a6717"/>`
        + `<rect x="${x0}" y="${y1 - 44}" width="${x1 - x0}" height="44" fill="#6b4208" opacity="0.18"/>`;
    case 'goldDome': {
      const dg = K.id('gd');
      const w = x1 - x0; const h = y1 - y0;
      const cx = (x0 + x1) / 2;
      K.defs.push(`<radialGradient id="${dg}" cx="36%" cy="30%" r="72%"><stop offset="0%" stop-color="#fff4bf"/><stop offset="32%" stop-color="#f2bf49"/><stop offset="72%" stop-color="#c9891e"/><stop offset="100%" stop-color="#8f580c"/></radialGradient>`);
      const ribs = Array.from({ length: Math.max(4, Math.round(w / 18)) }, (_, i) => {
        const t = (i + 1) / (Math.max(4, Math.round(w / 18)) + 1);
        const bx = x0 + w * t;
        const tx = cx + (bx - cx) * 0.25;
        return `<path d="M${f1(tx)} ${y0 + 6} Q${f1(cx + (bx - cx) * 0.85)} ${f1(y0 + h * 0.48)} ${f1(bx)} ${y1 - 12}" fill="none" stroke="#9b6715" stroke-width="1.5" opacity="0.5"/>`;
      }).join('');
      const petals = Array.from({ length: Math.max(4, Math.floor(w / 14)) }, (_, i) => {
        const px = x0 + i * 14 + 7;
        return `<path d="M${f1(px - 6)} ${y1 - 12} Q${f1(px)} ${y1 - 24} ${f1(px + 6)} ${y1 - 12}" fill="#f7d36c" stroke="#966213" stroke-width="1.2" opacity="0.8"/>`;
      }).join('');
      return `<rect x="${x0 - 2}" y="${y0 - 2}" width="${w + 4}" height="${h + 4}" fill="url(#${dg})"/>`
        + ribs + petals
        + `<path d="M${f1(x0 + w * 0.22)} ${f1(y0 + h * 0.56)} Q${f1(x0 + w * 0.28)} ${f1(y0 + h * 0.2)} ${f1(x0 + w * 0.44)} ${f1(y0 + h * 0.14)}" fill="none" stroke="#fff8d6" stroke-width="${f1(Math.max(3, w * 0.05))}" stroke-linecap="round" opacity="0.45"/>`
        + `<rect x="${x0}" y="${y1 - 12}" width="${w}" height="12" fill="#a8731a"/><path d="M${x0} ${y1 - 12} H${x1}" stroke="#ffe694" stroke-width="1.8"/>`;
    }
    case 'dome': {
      const dg = K.id('dm');
      const w = x1 - x0; const h = y1 - y0;
      const cx = (x0 + x1) / 2;
      const base = palette.dome || '#eedfbd';
      K.defs.push(`<radialGradient id="${dg}" cx="35%" cy="28%" r="74%"><stop offset="0%" stop-color="${shade(base, 0.3)}"/><stop offset="45%" stop-color="${base}"/><stop offset="85%" stop-color="${shade(base, -0.18)}"/><stop offset="100%" stop-color="${shade(base, -0.32)}"/></radialGradient>`);
      const ribs = Array.from({ length: Math.max(4, Math.round(w / 18)) }, (_, i) => {
        const t = (i + 1) / (Math.max(4, Math.round(w / 18)) + 1);
        const bx = x0 + w * t;
        const tx = cx + (bx - cx) * 0.25;
        return `<path d="M${f1(tx)} ${y0 + 6} Q${f1(cx + (bx - cx) * 0.85)} ${f1(y0 + h * 0.48)} ${f1(bx)} ${y1 - 12}" fill="none" stroke="${shade(base, -0.26)}" stroke-width="1.5" opacity="0.55"/>`;
      }).join('');
      const petals = Array.from({ length: Math.max(4, Math.floor(w / 16)) }, (_, i) => {
        const px = x0 + i * 16 + 8;
        return `<path d="M${f1(px - 7)} ${y1 - 12} Q${f1(px)} ${y1 - 22} ${f1(px + 7)} ${y1 - 12}" fill="${shade(base, 0.14)}" stroke="${shade(base, -0.28)}" stroke-width="1.2" opacity="0.7"/>`;
      }).join('');
      return `<rect x="${x0 - 2}" y="${y0 - 2}" width="${w + 4}" height="${h + 4}" fill="url(#${dg})"/>`
        + ribs + petals
        + `<rect x="${x0}" y="${y1 - 12}" width="${w}" height="12" fill="${shade(base, -0.22)}"/><path d="M${x0} ${y1 - 12} H${x1}" stroke="${shade(base, 0.25)}" stroke-width="1.5"/>`;
    }
    case 'plaster':
      return plaster(K, b, palette.plaster || '#ecd08e', { dado: '#c07a45', dadoH: 40, cornice: '#fff4dc' });
    case 'haveli':
      return plaster(K, b, '#e2a27b', { dado: '#b9673f', dadoH: 44, cornice: '#fbeedd' })
        + `<rect x="${x0}" y="${y0 + 196}" width="${x1 - x0}" height="10" fill="#fbeedd"/><path d="M${x0} ${y0 + 206} L${x1} ${y0 + 206}" stroke="#a85b35" stroke-width="2.5"/>`
        + Array.from({ length: Math.floor((x1 - x0) / 28) }, (_, i) => `<rect x="${x0 + 8 + i * 28}" y="${y0 + 206}" width="10" height="7" fill="#d28f68"/>`).join('');
    case 'mud':
      return plaster(K, b, '#c38b56', { dado: '#a8703f', dadoH: 28, blotch: 0.12 })
        + mandana(K, x0, x1, y1 - 30);
    case 'limewash':
      return plaster(K, b, '#dce7ed', { dado: '#5e88b8', dadoH: 48, cornice: '#ffffff', blotch: 0.06 })
        + Array.from({ length: Math.min(6, Math.floor((x1 - x0) / 60)) }, (_, i) => `<rect x="${f1(x0 + 30 + i * 75)}" y="${f1(y0 + 50 + (i % 2) * 80)}" width="34" height="16" fill="#c9b49c" opacity="0.22"/>`).join('');
    case 'tank': {
      const w = x1 - x0; const h = y1 - y0;
      const tg = K.id('tk');
      K.defs.push(`<linearGradient id="${tg}" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#22252a"/><stop offset="28%" stop-color="#3f454e"/><stop offset="62%" stop-color="#2e3239"/><stop offset="100%" stop-color="#191b1f"/></linearGradient>`);
      return `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="url(#${tg})"/>`
        + `<rect x="${x0 + w * 0.18}" y="${y0 - 4}" width="${w * 0.64}" height="8" rx="3" fill="#464d57"/>`
        + [0.22, 0.44, 0.66, 0.85].map((t) => `<rect x="${x0}" y="${f1(y0 + h * t - 2)}" width="${w}" height="4" fill="#181a1e" opacity="0.65"/><path d="M${x0} ${f1(y0 + h * t - 2)} H${x1}" stroke="#59616d" stroke-width="1.4" opacity="0.7"/>`).join('');
    }
    case 'thatch':
      return strokes(K, b, '#be9243', ['#8e682a', '#dcb763', '#a87d32', '#6f4f1c'], area / 24, 24, 0.65);
    case 'hay':
      return strokes(K, b, '#d8b45a', ['#b8913e', '#ecd185', '#c9a24a'], area / 24, 18, 1.2);
    case 'bark': {
      const bg = K.id('bk');
      const wide = (x1 - x0) < (y1 - y0);
      K.defs.push(`<linearGradient id="${bg}" x1="0" y1="0" x2="${wide ? 1 : 0}" y2="${wide ? 0 : 1}"><stop offset="0%" stop-color="#a27c5b"/><stop offset="45%" stop-color="#856142"/><stop offset="100%" stop-color="#583c26"/></linearGradient>`);
      return `<rect x="${x0 - 2}" y="${y0 - 2}" width="${x1 - x0 + 4}" height="${y1 - y0 + 4}" fill="url(#${bg})"/>`
        + Array.from({ length: Math.ceil((x1 - x0) / 8) }, (_, i) => {
          const x = x0 + i * 8 + K.rr(-2, 2);
          return `<path d="M${f1(x)} ${y0} Q${f1(x + K.rr(-7, 7))} ${f1((y0 + y1) / 2)} ${f1(x + K.rr(-4, 4))} ${y1}" stroke="${K.pick(['#4d3420', '#9f7b58', '#684930'])}" stroke-width="${f1(K.rr(1.4, 2.8))}" fill="none" opacity="0.85"/>`;
        }).join('')
        + Array.from({ length: Math.max(1, Math.floor((y1 - y0) / 140)) }, () => {
          const kx = K.rr(x0 + 14, x1 - 14); const ky = K.rr(y0 + 30, y1 - 30);
          return `<ellipse cx="${f1(kx)}" cy="${f1(ky)}" rx="${f1(K.rr(5, 9))}" ry="${f1(K.rr(9, 16))}" fill="#4d3420" opacity="0.45"/><ellipse cx="${f1(kx)}" cy="${f1(ky)}" rx="${f1(K.rr(3, 5))}" ry="${f1(K.rr(5, 9))}" fill="#7a583c" opacity="0.65"/>`;
        }).join('');
    }
    case 'wood':
      return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#9c6839"/>`
        + Array.from({ length: Math.ceil((x1 - x0) / 28) }, (_, i) => `<path d="M${x0 + i * 28} ${y0} L${x0 + i * 28} ${y1}" stroke="#684120" stroke-width="1.6"/><circle cx="${x0 + i * 28 + 6}" cy="${y0 + 6}" r="1.4" fill="#3a2310"/>`).join('')
        + Array.from({ length: Math.ceil((y1 - y0) / 10) }, (_, i) => `<path d="M${x0} ${y0 + i * 10 + 4} Q${(x0 + x1) / 2} ${y0 + i * 10 + 2} ${x1} ${y0 + i * 10 + 5}" stroke="#7e4f28" stroke-width="1" fill="none" opacity="0.35"/>`).join('')
        + `<path d="M${x0} ${y0 + 2} L${x1} ${y0 + 2}" stroke="#d1a068" stroke-width="2"/>`;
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
      for (let i = 0; i < area / 680; i++) {
        const x = K.rr(x0, x1); const y = K.rr(y0, y1); const r = K.rr(12, 26);
        const pts = []; const m = 6 + ((K.rnd() * 3) | 0);
        for (let k = 0; k < m; k++) { const a = (k / m) * Math.PI * 2 + K.rnd() * 0.3; const q = r * K.rr(0.75, 1.1); pts.push([x + Math.cos(a) * q * 1.3, y + Math.sin(a) * q]); }
        const c = K.pick(['#8b8d8f', '#77797b', '#989a99', '#696b6e']);
        s += `<path d="${D(pts)}" fill="${c}" stroke="#383a3d" stroke-width="1.8" stroke-linejoin="round"/>`;
        s += `<path d="M${f1(x - r * 0.7)} ${f1(y - r * 0.2)} Q${f1(x)} ${f1(y - r * 0.85)} ${f1(x + r * 0.7)} ${f1(y - r * 0.25)}" fill="none" stroke="${shade(c, 0.28)}" stroke-width="1.8" stroke-linecap="round" opacity="0.6"/>`;
      }
      return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#626366"/>` + s;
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
      let s = blocks(K, b, { base: '#d9bb86', mortar: '#9e8052', bw: 48, bh: 24, vary: 0.07 });
      const rows = [[620, 690], [730, 790], [840, 900], [930, 1000]];
      rows.forEach(([ta, tb], i) => {
        const n = 4 + i;
        const span = (x1 - x0) * (0.86 - i * 0.12);
        const cx = (x0 + x1) / 2;
        const w = span / n;
        for (let k = 0; k < n; k++) {
          const ax = cx - span / 2 + k * w + w * 0.16;
          const aw = w * 0.68;
          const midY = f1(ta + (tb - ta) * 0.38);
          const apexX = f1(ax + aw / 2);
          s += `<path d="M${f1(ax - 3)} ${tb} L${f1(ax - 3)} ${midY} Q${f1(ax - 3)} ${ta - 4} ${apexX} ${ta - 6} Q${f1(ax + aw + 3)} ${ta - 4} ${f1(ax + aw + 3)} ${midY} L${f1(ax + aw + 3)} ${tb} Z" fill="#9c7e52" stroke="#4a3723" stroke-width="1.8"/>`;
          s += `<path d="M${f1(ax)} ${tb} L${f1(ax)} ${midY} Q${f1(ax)} ${ta} ${apexX} ${ta} Q${f1(ax + aw)} ${ta} ${f1(ax + aw)} ${midY} L${f1(ax + aw)} ${tb} Z" fill="#4f3b27" stroke="#2d2013" stroke-width="2"/>`;
          s += `<path d="M${f1(ax + 4)} ${tb} L${f1(ax + 4)} ${f1(midY + 4)} Q${f1(ax + 4)} ${ta + 6} ${apexX} ${ta + 6} Q${f1(ax + aw - 4)} ${ta + 6} ${f1(ax + aw - 4)} ${f1(midY + 4)} L${f1(ax + aw - 4)} ${tb} Z" fill="#2c2015"/>`;
          s += `<path d="M${f1(ax - 6)} ${ta - 8} L${f1(ax + aw + 6)} ${ta - 8}" stroke="#f0d9a8" stroke-width="3" stroke-linecap="round"/>`;
        }
        s += `<rect x="${x0}" y="${tb - 2}" width="${x1 - x0}" height="9" fill="#e9d2a2" stroke="#7c613d" stroke-width="1.2"/>`;
        s += `<rect x="${x0}" y="${tb + 7}" width="${x1 - x0}" height="6" fill="#2b1d14" opacity="0.22"/>`;
      });
      s += `<rect x="${x0}" y="${y1 - 78}" width="${x1 - x0}" height="78" fill="#1e2a1e" opacity="0.28"/>`;
      return s + `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="url(#${depthGrad(K, b)})"/>`;
    }
    // back wall of a main tunnel cut through hard rock: charcoal stone, stratified ridges and wet glints
    case 'tunnelRock': {
      let s = gradient(K, b, ['#46484d', '#34363a', '#24262a']);
      for (let i = 0; i < area / 2400; i++) {
        const cx = K.rr(x0, x1); const cy = K.rr(y0, y1); const rx = K.rr(18, 42); const ry = K.rr(10, 22);
        s += `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${K.pick(['#525459', '#3f4146'])}" stroke="#232528" stroke-width="1.6" opacity="0.58"/>`;
        s += `<path d="M${f1(cx - rx * 0.6)} ${f1(cy - ry * 0.4)} Q${f1(cx)} ${f1(cy - ry * 0.8)} ${f1(cx + rx * 0.5)} ${f1(cy - ry * 0.4)}" fill="none" stroke="#6d7076" stroke-width="1.2" opacity="0.4"/>`;
      }
      s += strata(K, b, ['#5a5c61', '#25272a'], 0.25, [24, 42], 0.02);
      for (let i = 0; i < area / 6000; i++) {
        let x = K.rr(x0, x1); let y = K.rr(y0, y1);
        const p = [[x, y]];
        for (let k = 0; k < 3; k++) { x += K.rr(-14, 14); y += K.rr(6, 16); p.push([x, y]); }
        s += `<path d="${L(p)}" fill="none" stroke="#18191b" stroke-width="1.8" opacity="0.65"/>`;
      }
      return s + `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="url(#${depthGrad(K, b)})"/>`;
    }
    // back wall of a lined passage or shaft: charcoal masonry with ribbed stone vaults
    case 'tunnelStone': {
      let s = blocks(K, b, { base: '#4a4d51', mortar: '#2a2c30', bw: 40, bh: 20, vary: 0.07 });
      const wide = x1 - x0 > y1 - y0;
      if (wide) {
        for (let x = x0 + 90; x < x1 - 40; x += 180) {
          s += `<rect x="${x - 10}" y="${y0}" width="20" height="${y1 - y0}" fill="#595d63"/><path d="M${x - 10} ${y0} L${x - 10} ${y1} M${x + 10} ${y0} L${x + 10} ${y1}" stroke="#24262a" stroke-width="2"/><path d="M${x - 6} ${y0} L${x - 6} ${y1}" stroke="#72777e" stroke-width="1.5" opacity="0.45"/>`;
          if (x + 180 < x1) s += `<path d="M${x + 10} ${y0 + 28} Q${x + 90} ${y0 - 4} ${x + 170} ${y0 + 28}" fill="none" stroke="#5d6167" stroke-width="9"/><path d="M${x + 10} ${y0 + 28} Q${x + 90} ${y0 - 4} ${x + 170} ${y0 + 28}" fill="none" stroke="#24262a" stroke-width="2"/>`;
        }
      } else {
        for (let y = y0 + 60; y < y1; y += 90) s += `<path d="M${x0} ${y} L${x1} ${y - 30}" stroke="#5a5d62" stroke-width="6"/><path d="M${x0} ${y + 3} L${x1} ${y - 27}" stroke="#232528" stroke-width="2"/>`;
      }
      return s + `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="url(#${depthGrad(K, b)})"/>`;
    }
    case 'cave':
    case 'cellar':
    case 'wellshaft': {
      const base = kind === 'cave' ? (theme.cave || ['#5a3d2a', '#352216']) : ['#4b3a2c', '#2a1f16'];
      let s = kind === 'cellar' ? interior(K, 'tunnelStone', pts, theme) : gradient(K, b, base) + strata(K, b, ['#ffd9a8', '#22140c'], 0.08, [18, 28], 0.015);
      if (kind === 'cellar') for (let i = 0; i < (x1 - x0) / 120; i++) s += sack(K, K.rr(x0 + 30, x1 - 30), K.floorBelow(K.rr(x0 + 30, x1 - 30) | 0, (y0 + y1) / 2));
      return s + `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="url(#${depthGrad(K, b)})"/>`;
    }
    case 'stairwell':
      return gradient(K, b, ['#5a4534', '#36291e'])
        + Array.from({ length: Math.ceil((y1 - y0) / 24) }, (_, i) => `<path d="M${x0} ${y0 + i * 24} l${x1 - x0} ${-((x1 - x0) * 0.5)}" stroke="#7c6450" stroke-width="3.5" opacity="0.65"/><path d="M${x0} ${y0 + i * 24 + 3} l${x1 - x0} ${-((x1 - x0) * 0.5)}" stroke="#241a12" stroke-width="2" opacity="0.5"/>`).join('');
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
      // stepped chand-baori triangular flights darkening into the pool
      let s = gradient(K, b, ['#d8be8d', '#a98a5d', '#54422e']);
      const rows = Math.ceil((y1 - y0) / 46);
      for (let r = 0; r < rows; r++) {
        const y = y0 + 16 + r * 46;
        const dark = shade('#7e6543', -Math.min(0.55, (r / rows) * 0.62));
        const lit = shade('#dfca9d', -Math.min(0.45, (r / rows) * 0.5));
        s += `<path d="M${x0} ${y + 30} L${x1} ${y + 30}" stroke="${lit}" stroke-width="9"/>`;
        s += `<path d="M${x0} ${y + 35} L${x1} ${y + 35}" stroke="${dark}" stroke-width="3"/>`;
        for (let x = x0 + (r % 2 ? 0 : 30); x < x1; x += 60) {
          s += `<path d="M${x} ${y + 26} l15 -14 l15 14 Z" fill="${dark}" opacity="0.72"/>`;
          s += `<path d="M${x} ${y + 26} l15 -14 l15 14" fill="none" stroke="${lit}" stroke-width="2"/>`;
          for (let k = 0; k < 4; k++) s += `<path d="M${f1(x + 3 + k * 3.5)} ${f1(y + 23 - k * 2.8)} h3" stroke="${lit}" stroke-width="1.4" opacity="0.75"/>`;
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
