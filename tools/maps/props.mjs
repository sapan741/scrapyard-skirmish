// Drawn-only props for the map art (no collision). Each returns { fg, bg } SVG strings:
// fg is painted in front of soldiers, bg behind them.
import { INK, f1, L, shade } from './paint.mjs';

const ink = (w = 2.2) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"`;
const glowDef = (K, col) => {
  const g = K.id('glow');
  K.defs.push(`<radialGradient id="${g}"><stop offset="0" stop-color="${col}" stop-opacity="0.5"/><stop offset="0.5" stop-color="${col}" stop-opacity="0.16"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`);
  return g;
};

// tree foliage as a cluster of overlapping blobs
function foliage(K, cx, cy, rx, ry, cols, n = 14) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = K.rnd() * Math.PI * 2;
    const d = Math.sqrt(K.rnd());
    const x = cx + Math.cos(a) * rx * d * 0.8;
    const y = cy + Math.sin(a) * ry * d * 0.8;
    const r = K.rr(0.28, 0.45) * Math.min(rx, ry) * 1.3;
    s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${cols[i % cols.length]}" ${ink(2)}/>`;
  }
  // re-fill the middle so inner outlines read as leaf clumps, not bubbles
  for (let i = 0; i < n / 2; i++) {
    const x = cx + K.rr(-rx, rx) * 0.45;
    const y = cy + K.rr(-ry, ry) * 0.4;
    s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(K.rr(0.25, 0.38) * Math.min(rx, ry) * 1.3)}" fill="${cols[(i + 1) % cols.length]}"/>`;
  }
  return s;
}

export const PROPS = {
  // darkness filling a deadly drop, so it reads as bottomless
  abyss(K, d) {
    const g = K.id('ab');
    K.defs.push(`<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" y1="${d.y0}" x2="0" y2="${d.y1}"><stop offset="0" stop-color="#1a0f08" stop-opacity="0"/><stop offset="0.45" stop-color="#1a0f08" stop-opacity="0.75"/><stop offset="1" stop-color="#0a0604" stop-opacity="1"/></linearGradient>`);
    return { bg: `<rect x="${d.x0}" y="${d.y0}" width="${d.x1 - d.x0}" height="${d.y1 - d.y0 + 60}" fill="url(#${g})"/>` };
  },
  merlons(K, d) {
    let s = '';
    for (let x = d.x0 + 4; x + 14 <= d.x1; x += 24) {
      if (d.skip && x + 14 > d.skip[0] && x < d.skip[1]) continue;
      s += `<path d="M${x} ${d.y} L${x} ${d.y - 12} Q${x + 7} ${d.y - 20} ${x + 14} ${d.y - 12} L${x + 14} ${d.y}" fill="#dba865" ${ink()}/>`;
    }
    return { fg: s };
  },
  // pillars and brackets holding up a domed roof pavilion (the dome itself is solid)
  pavilion(K, d) {
    const n = d.x1 - d.x0 > 110 ? 4 : 3;
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = d.x0 + 8 + (i * (d.x1 - d.x0 - 16)) / (n - 1);
      s += `<rect x="${f1(x - 5)}" y="${d.top}" width="10" height="${d.y - d.top}" fill="#e6d2a8" ${ink(1.8)}/>`;
      s += `<rect x="${f1(x - 8)}" y="${d.y - 6}" width="16" height="6" fill="#c9a66d" ${ink(1.4)}/>`;
    }
    // little arches between the pillars
    for (let i = 0; i < n - 1; i++) {
      const xa = d.x0 + 13 + (i * (d.x1 - d.x0 - 16)) / (n - 1);
      const xb = d.x0 + 3 + ((i + 1) * (d.x1 - d.x0 - 16)) / (n - 1);
      s += `<path d="M${f1(xa)} ${d.top + 14} Q${f1((xa + xb) / 2)} ${d.top - 4} ${f1(xb)} ${d.top + 14}" fill="none" stroke="#c9a66d" stroke-width="3"/>`;
    }
    // finial on the dome
    const cx = (d.x0 + d.x1) / 2;
    const domeTop = d.top - 12 - (d.x1 - d.x0) * 0.43;
    s += `<path d="M${cx} ${f1(domeTop - 18)} L${cx} ${f1(domeTop + 4)}" stroke="#b48a3e" stroke-width="3"/><circle cx="${cx}" cy="${f1(domeTop - 8)}" r="4" fill="#d9b25a" ${ink(1.4)}/>`;
    return { fg: s };
  },
  // pillars and cusped arches across the front of an open hall
  arcade(K, d) {
    let s = '';
    const n = d.n;
    const w = (d.x1 - d.x0) / n;
    for (let i = 0; i <= n; i++) {
      const x = d.x0 + i * w;
      s += `<rect x="${f1(x - 7)}" y="${d.top}" width="14" height="${d.y - d.top}" fill="#e2b877" ${ink(1.8)}/>`;
      s += `<rect x="${f1(x - 10)}" y="${d.y - 8}" width="20" height="8" fill="#c08a4a" ${ink(1.4)}/>`;
      s += `<rect x="${f1(x - 10)}" y="${d.top}" width="20" height="7" fill="#c08a4a" ${ink(1.4)}/>`;
    }
    for (let i = 0; i < n; i++) {
      const a = d.x0 + i * w + 7;
      const b = a + w - 14;
      const m = (a + b) / 2;
      s += `<path d="M${f1(a)} ${d.top + 30} Q${f1(a)} ${d.top + 6} ${f1(m - 10)} ${d.top + 10} Q${f1(m)} ${d.top - 2} ${f1(m + 10)} ${d.top + 10} Q${f1(b)} ${d.top + 6} ${f1(b)} ${d.top + 30} L${f1(b)} ${d.top + 7} L${f1(a)} ${d.top + 7} Z" fill="#dba865" ${ink(1.6)}/>`;
    }
    return { fg: s };
  },
  // balcony window frame: small canopy on top, brackets below, a fretted screen panel
  jharokha(K, d) {
    const w = d.x1 - d.x0;
    const px = d.side < 0 ? d.x0 - 10 : d.x0;
    const pw = w + 10;
    let s = `<path d="M${f1(px - 6)} ${d.y0 - 2} L${f1(px + pw / 2)} ${d.y0 - 18} L${f1(px + pw + 6)} ${d.y0 - 2} Z" fill="#c9893f" ${ink(1.8)}/>`;
    s += `<rect x="${f1(px - 6)}" y="${d.y0 - 4}" width="${f1(pw + 12)}" height="6" fill="#e9c58a" ${ink(1.6)}/>`;
    s += `<rect x="${f1(px - 4)}" y="${d.y1}" width="${f1(pw + 8)}" height="7" fill="#e9c58a" ${ink(1.6)}/>`;
    for (const t of [0.15, 0.85]) s += `<path d="M${f1(px + pw * t - 5)} ${d.y1 + 7} L${f1(px + pw * t + 5)} ${d.y1 + 7} L${f1(px + pw * t)} ${d.y1 + 20} Z" fill="#c9893f" ${ink(1.4)}/>`;
    return { fg: s };
  },
  gateDoors(K, d) {
    const h = d.y1 - d.y0;
    let s = '';
    for (const [x, dir] of [[d.x0, 1], [d.x1, -1]]) {
      const w = 22 * dir;
      s += `<path d="M${x} ${d.y0 + 6} L${x + w} ${d.y0 + 14} L${x + w} ${d.y1 - 2} L${x} ${d.y1} Z" fill="#7a4a26" ${ink(1.8)}/>`;
      for (let k = 1; k < 4; k++) s += `<circle cx="${f1(x + w / 2)}" cy="${f1(d.y0 + 10 + (k * h) / 4)}" r="2.4" fill="#d8c08a"/>`;
    }
    return { bg: s };
  },
  ruinPillars(K, d) {
    let s = '';
    for (const x of [d.x0 + 10, d.x1 - 10]) {
      const base = K.floorBelow(x, d.top + 10);
      s += `<rect x="${x - 14}" y="${d.top}" width="28" height="${base - d.top + 6}" fill="#d29c5c" ${ink()}/>`;
      for (let y = d.top + 22; y < base; y += 22) s += `<path d="M${x - 14} ${y} h28" stroke="#a5703b" stroke-width="1.6"/>`;
      s += `<rect x="${x - 18}" y="${base - 10}" width="36" height="14" fill="#b88449" ${ink(1.6)}/>`;
    }
    // a broken edge on the lintel and a carved band
    s += `<path d="M${d.x0 - 8} ${d.top - 15} L${d.x1 + 8} ${d.top - 15}" stroke="#a5703b" stroke-width="2"/>`;
    return { bg: s };
  },
  cannon(K, d) {
    const x = d.x; const y = d.y; const s0 = d.dir;
    let s = `<g transform="translate(${x} ${y}) scale(${s0} 1)">`;
    s += `<path d="M-14 -16 L40 -26 L42 -16 L-12 -6 Z" fill="#3c3f44" ${ink()}/><circle cx="40" cy="-21" r="5" fill="#2a2c30" ${ink(1.4)}/>`;
    s += `<circle cx="-2" cy="-9" r="10" fill="#7a4a26" ${ink()}/><circle cx="-2" cy="-9" r="3" fill="#3c3f44"/>`;
    s += '</g>';
    return { fg: s };
  },
  flag(K, d) {
    const top = d.y - d.h;
    return { bg: `<path d="M${d.x} ${d.y} L${d.x} ${top}" stroke="#5a3a20" stroke-width="4"/><path d="M${d.x} ${top + 2} Q${d.x + 26} ${top + 6} ${d.x + 48} ${top + 2} L${d.x + 40} ${top + 16} L${d.x + 48} ${top + 30} Q${d.x + 26} ${top + 26} ${d.x} ${top + 30} Z" fill="#e8762b" ${ink(1.8)}/>` };
  },
  bridgeRopes(K, d) {
    const sag = 14;
    const m = (d.x0 + d.x1) / 2;
    let s = `<path d="M${d.x0} ${d.y - 36} Q${m} ${d.y - 36 + sag} ${d.x1} ${d.y - 36}" fill="none" stroke="#8a6a3c" stroke-width="3"/>`;
    for (let x = d.x0 + 12; x < d.x1; x += 18) {
      const t = (x - d.x0) / (d.x1 - d.x0);
      const yy = d.y - 36 + sag * 4 * t * (1 - t);
      s += `<path d="M${x} ${f1(yy)} L${x} ${d.y}" stroke="#8a6a3c" stroke-width="1.6"/>`;
    }
    for (const x of [d.x0 + 4, d.x1 - 4]) s += `<rect x="${x - 4}" y="${d.y - 42}" width="8" height="44" fill="#6e4524" ${ink(1.6)}/>`;
    return { fg: s };
  },
  torch(K, d) {
    const g = glowDef(K, '#ffb54a');
    return { bg: `<circle cx="${d.x}" cy="${d.y}" r="70" fill="url(#${g})"/><path d="M${d.x - 3} ${d.y + 22} L${d.x + 3} ${d.y + 22} L${d.x + 5} ${d.y} L${d.x - 5} ${d.y} Z" fill="#5a3a20" ${ink(1.4)}/><path d="M${d.x} ${d.y - 16} Q${d.x + 8} ${d.y - 4} ${d.x} ${d.y + 2} Q${d.x - 8} ${d.y - 4} ${d.x} ${d.y - 16} Z" fill="#ffcf5c" stroke="#e07a22" stroke-width="1.6"/>` };
  },
  lamp(K, d) {
    const g = glowDef(K, '#ffd58a');
    return { bg: `<circle cx="${d.x}" cy="${d.y + 30}" r="62" fill="url(#${g})"/><path d="M${d.x} ${d.y} L${d.x} ${d.y + 14}" stroke="${INK}" stroke-width="1.6"/><path d="M${d.x - 7} ${d.y + 14} L${d.x + 7} ${d.y + 14} L${d.x + 5} ${d.y + 28} L${d.x - 5} ${d.y + 28} Z" fill="#ffd27a" ${ink(1.6)}/>` };
  },
  lantern(K, d) {
    const y = K.ceilAbove(d.x, d.y);
    const g = glowDef(K, '#ffcf7a');
    return { bg: `<circle cx="${d.x}" cy="${y + 34}" r="56" fill="url(#${g})"/><path d="M${d.x} ${y} L${d.x} ${y + 18}" stroke="${INK}" stroke-width="1.6"/><rect x="${d.x - 6}" y="${y + 18}" width="12" height="16" rx="3" fill="#ffd27a" ${ink(1.6)}/>` };
  },
  tubelight(K, d) {
    const g = glowDef(K, '#f4fbff');
    return { bg: `<ellipse cx="${d.x}" cy="${d.y + 20}" rx="90" ry="50" fill="url(#${g})"/><rect x="${d.x - 30}" y="${d.y}" width="60" height="6" rx="3" fill="#f6fbff" ${ink(1.4)}/>` };
  },
  tree(K, d) {
    const base = K.floorBelow(d.x, d.probe);
    const s0 = d.s || 1;
    const h = 150 * s0;
    const kind = d.kind || 'khejri';
    const cols = kind === 'mango' ? ['#3f7a3a', '#4f8f45', '#36692f'] : kind === 'neem' ? ['#5c9447', '#6fa653', '#4e823c'] : ['#7d8f4a', '#8fa257', '#6c7c3e'];
    let s = `<path d="M${d.x - 8 * s0} ${base + 4} Q${d.x - 4 * s0} ${base - h * 0.5} ${d.x - 10 * s0} ${base - h * 0.8} L${d.x + 8 * s0} ${base - h * 0.8} Q${d.x + 4 * s0} ${base - h * 0.5} ${d.x + 9 * s0} ${base + 4} Z" fill="#6b4a30" ${ink(2)}/>`;
    s += `<path d="M${d.x} ${base - h * 0.6} L${d.x - 40 * s0} ${base - h * 0.95} M${d.x} ${base - h * 0.65} L${d.x + 44 * s0} ${base - h}" stroke="#6b4a30" stroke-width="${f1(7 * s0)}" stroke-linecap="round"/>`;
    s += foliage(K, d.x, base - h * 1.02, 95 * s0, 52 * s0, cols, 16);
    return { [d.layer || 'bg']: s };
  },
  neem(K, d) { return PROPS.tree(K, { ...d, kind: 'neem', s: (d.s || 1) * 1.15 }); },
  palm(K, d) {
    const base = K.floorBelow(d.x, d.probe);
    let s = `<path d="M${d.x - 6} ${base + 4} Q${d.x + 10} ${base - 120} ${d.x + 4} ${base - 220} L${d.x + 12} ${base - 220} Q${d.x + 18} ${base - 120} ${d.x + 6} ${base + 4} Z" fill="#7d5a3c" ${ink(1.8)}/>`;
    const tx = d.x + 8; const ty = base - 222;
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI + (i / 8) * Math.PI;
      const l = 70;
      s += `<path d="M${tx} ${ty} Q${f1(tx + Math.cos(a) * l * 0.5)} ${f1(ty + Math.sin(a) * l * 0.5 - 10)} ${f1(tx + Math.cos(a) * l)} ${f1(ty + Math.sin(a) * l * 0.4 + 26)}" fill="none" stroke="#4f7d34" stroke-width="9" stroke-linecap="round"/>`;
    }
    return { bg: s };
  },
  shrubs(K, d) {
    let s = '';
    for (let x = d.x0 + K.rr(20, 80); x < d.x1; x += K.rr(90, 220)) {
      const y = K.floorBelow(x | 0, 0);
      if (y > 3000 || K.solid(x, y - 20)) continue;
      // open sky above only (no shrubs inside rooms)
      let open = true;
      for (let yy = y - 6; yy > 0; yy -= 10) if (K.solid(x, yy)) { open = false; break; }
      if (!open) continue;
      s += foliage(K, x, y - 8, 22, 12, ['#7f8f45', '#93a453', '#6d7c3a'], 6);
    }
    return { bg: s };
  },
  galleryFront(K, d) {
    let s = '';
    for (const [top, bot] of d.floors) {
      // carved pillars at the open front of each floor, and a bracketed cornice above
      for (const x of [d.x0 + 8, d.x0 + 150, d.x0 + 300]) {
        s += `<rect x="${x - 7}" y="${top}" width="14" height="${bot - top}" fill="#d9c08f" ${ink(1.8)}/>`;
        s += `<rect x="${x - 11}" y="${top}" width="22" height="10" fill="#b99c6a" ${ink(1.4)}/><rect x="${x - 11}" y="${bot - 10}" width="22" height="10" fill="#b99c6a" ${ink(1.4)}/>`;
      }
      s += `<rect x="${d.x0 - 12}" y="${top - 8}" width="320" height="8" fill="#e8d3a4" ${ink(1.6)}/>`;
      for (let x = d.x0 - 4; x < d.x0 + 300; x += 30) s += `<path d="M${x} ${top} l6 10 l6 -10" fill="#b99c6a" ${ink(1.2)}/>`;
    }
    return { fg: s };
  },
  water(K, d) {
    const [deep, top, rip] = d.murky ? ['#5d5a3c', '#8b8656', '#a39e6c'] : ['#2f6f73', '#6fb4ad', '#7fc2ba'];
    let s = `<rect x="${d.x0 - 2}" y="${d.y}" width="${d.x1 - d.x0 + 4}" height="400" fill="${deep}" opacity="0.92"/>`;
    s += `<rect x="${d.x0 - 2}" y="${d.y}" width="${d.x1 - d.x0 + 4}" height="10" fill="${top}"/>`;
    for (let i = 0; i < (d.x1 - d.x0) / 28; i++) { const x = K.rr(d.x0 + 4, Math.max(d.x0 + 6, d.x1 - 60)); const y = d.y + K.rr(22, 110); s += `<path d="M${f1(x)} ${f1(y)} q14 -6 28 0 q14 6 28 0" fill="none" stroke="${rip}" stroke-width="2.4" opacity="0.7"/>`; }
    s += `<path d="M${d.x0} ${d.y} L${d.x1} ${d.y}" stroke="${INK}" stroke-width="2.4"/>`;
    return { fg: s };
  },
  pulley(K, d) {
    const x = d.x; const y = d.y;
    let s = `<path d="M${x - 40} ${y} L${x - 30} ${y - 120} M${x + 40} ${y} L${x + 30} ${y - 120}" stroke="#7a4a26" stroke-width="8"/>`;
    s += `<path d="M${x - 44} ${y - 118} L${x + 44} ${y - 118}" stroke="#7a4a26" stroke-width="9"/><circle cx="${x}" cy="${y - 104}" r="12" fill="#5a3a20" ${ink(1.6)}/>`;
    s += `<path d="M${x - 10} ${y - 100} L${x - 120} ${y + 260}" stroke="#a8865a" stroke-width="2"/><path d="M${x - 132} ${y + 258} h24 l-4 20 h-16 Z" fill="#8a7a6a" ${ink(1.6)}/>`;
    return { fg: s };
  },
  pots(K, d) {
    const y = K.floorBelow(d.x, d.probe);
    let s = '';
    for (const [dx, r] of [[0, 13], [22, 11], [10, 9]]) {
      const yy = dx === 10 ? y - 24 : y;
      s += `<path d="M${d.x + dx - r} ${yy - r} Q${d.x + dx - r - 2} ${yy} ${d.x + dx} ${yy} Q${d.x + dx + r + 2} ${yy} ${d.x + dx + r} ${yy - r} Q${d.x + dx + r} ${yy - r * 2} ${d.x + dx + 4} ${yy - r * 2} L${d.x + dx + 5} ${yy - r * 2 - 5} L${d.x + dx - 5} ${yy - r * 2 - 5} L${d.x + dx - 4} ${yy - r * 2} Q${d.x + dx - r} ${yy - r * 2} ${d.x + dx - r} ${yy - r} Z" fill="#b8613a" ${ink(1.6)}/>`;
    }
    return { fg: s };
  },
  banyanCanopy(K, d) {
    const cx = (d.x0 + d.x1) / 2; const cy = (d.y0 + d.y1) / 2;
    return { bg: foliage(K, cx, cy, (d.x1 - d.x0) / 2, (d.y1 - d.y0) / 2, ['#3f7536', '#4a8540', '#376630', '#55924a'], 46) };
  },
  roots(K, d) {
    let s = '';
    for (const [a, b, ya, yb] of d.branches) {
      for (let x = Math.min(a, b) + 20; x < Math.max(a, b) - 20; x += K.rr(18, 34)) {
        const t = (x - a) / (b - a);
        const y = ya + (yb - ya) * t + 10;
        const g = K.floorBelow(x | 0, y + 20);
        const len = K.rnd() < 0.3 ? g - y : K.rr(40, 160);
        s += `<path d="M${f1(x)} ${f1(y)} Q${f1(x + K.rr(-8, 8))} ${f1(y + len / 2)} ${f1(x + K.rr(-4, 4))} ${f1(y + len)}" fill="none" stroke="#7d5e44" stroke-width="${f1(K.rr(1.6, 3.4))}"/>`;
      }
    }
    return { bg: s };
  },
  ladder(K, d) {
    let s = `<path d="M${d.x} ${d.y0 - 10} L${d.x + 4} ${d.y1} M${d.x + 22} ${d.y0 - 10} L${d.x + 26} ${d.y1}" stroke="#8a5a2c" stroke-width="5"/>`;
    for (let y = d.y0 + 8; y < d.y1; y += 20) s += `<path d="M${d.x + 1} ${y} L${d.x + 24} ${y}" stroke="#8a5a2c" stroke-width="4"/>`;
    return { bg: s };
  },
  charpai(K, d) {
    const y = d.y;
    let s = `<rect x="${d.x - 40}" y="${y - 22}" width="80" height="8" fill="#b07a42" ${ink(1.6)}/>`;
    for (let x = d.x - 36; x < d.x + 36; x += 8) s += `<path d="M${x} ${y - 21} l8 6" stroke="#e6d3a8" stroke-width="1.6"/>`;
    s += `<path d="M${d.x - 36} ${y - 14} L${d.x - 36} ${y} M${d.x + 36} ${y - 14} L${d.x + 36} ${y}" stroke="#7a4a26" stroke-width="5"/>`;
    return { fg: s };
  },
  handpump(K, d) {
    const y = K.floorBelow(d.x, d.probe);
    return { bg: `<rect x="${d.x - 5}" y="${y - 54}" width="10" height="54" fill="#3d6b3a" ${ink(1.6)}/><path d="M${d.x + 4} ${y - 38} l16 6 l0 6" fill="none" stroke="#3d6b3a" stroke-width="5"/><path d="M${d.x - 4} ${y - 52} L${d.x - 38} ${y - 66}" stroke="#3d6b3a" stroke-width="5" stroke-linecap="round"/><rect x="${d.x - 14}" y="${y - 6}" width="28" height="6" fill="#9c9a94" ${ink(1.4)}/>` };
  },
  roofParapet(K, d) {
    return { fg: `<rect x="${d.x0}" y="${d.y - 10}" width="${d.x1 - d.x0}" height="10" fill="#ffffff" ${ink(1.6)}/>` };
  },
  bicycle(K, d) {
    const y = K.floorBelow(d.x, d.probe);
    const w = (cx) => `<circle cx="${cx}" cy="${y - 14}" r="13" fill="none" stroke="#2b2b2b" stroke-width="2.4"/>`;
    return { bg: w(d.x - 20) + w(d.x + 22) + `<path d="M${d.x - 20} ${y - 14} L${d.x - 4} ${y - 34} L${d.x + 14} ${y - 34} L${d.x + 22} ${y - 14} M${d.x - 4} ${y - 34} L${d.x + 2} ${y - 14} L${d.x - 20} ${y - 14} M${d.x + 14} ${y - 34} L${d.x + 12} ${y - 42}" fill="none" stroke="#2f4f86" stroke-width="3"/>` };
  },
  hutDoor(K, d) {
    return { fg: `<rect x="${d.x - 14}" y="${d.y - 50}" width="28" height="50" rx="10" fill="#4a3322" ${ink(1.6)}/>` };
  },
  wellFrame(K, d) {
    const m = (d.x0 + d.x1) / 2;
    let s = `<path d="M${d.x0 + 10} ${d.y} L${d.x0 + 14} ${d.y - 90} M${d.x1 - 10} ${d.y} L${d.x1 - 14} ${d.y - 90}" stroke="#7a4a26" stroke-width="7"/>`;
    s += `<path d="M${d.x0 + 4} ${d.y - 88} L${d.x1 - 4} ${d.y - 88}" stroke="#7a4a26" stroke-width="7"/><circle cx="${m}" cy="${d.y - 80}" r="9" fill="#5a3a20" ${ink(1.4)}/>`;
    s += `<path d="M${m} ${d.y - 72} L${m} ${d.y - 30}" stroke="#a8865a" stroke-width="2"/><path d="M${m - 9} ${d.y - 30} h18 l-3 16 h-12 Z" fill="#9a8a78" ${ink(1.4)}/>`;
    return { fg: s };
  },
  cartWheels(K, d) {
    let s = '';
    for (const cx of [d.x0 + 34, d.x1 - 34]) {
      s += `<circle cx="${cx}" cy="${d.y + 16}" r="22" fill="none" stroke="#6e4524" stroke-width="5"/><circle cx="${cx}" cy="${d.y + 16}" r="22" fill="none" ${ink(1.4)}/>`;
      for (let a = 0; a < 6; a++) s += `<path d="M${cx} ${d.y + 16} l${f1(Math.cos(a) * 20)} ${f1(Math.sin(a) * 20)}" stroke="#6e4524" stroke-width="3"/>`;
    }
    s += `<path d="M${d.x0} ${d.y + 4} L${d.x0 - 90} ${d.y + 30}" stroke="#7a4a26" stroke-width="6" stroke-linecap="round"/>`;
    s += `<path d="M${d.x0 + 4} ${d.y} L${d.x0 + 4} ${d.y - 26} M${d.x1 - 4} ${d.y} L${d.x1 - 4} ${d.y - 26}" stroke="#7a4a26" stroke-width="4"/>`;
    return { fg: s };
  },
  tankTower(K, d) {
    const ground = d.ground || K.floorBelow((d.x0 + d.x1) / 2 | 0, d.y + 20);
    let s = '';
    const legs = [d.x0 + 14, d.x0 + (d.x1 - d.x0) * 0.38, d.x0 + (d.x1 - d.x0) * 0.62, d.x1 - 14];
    for (const x of legs) {
      const g = d.ground || K.floorBelow(x | 0, d.y + 20);
      s += `<rect x="${f1(x - 7)}" y="${d.y}" width="14" height="${f1(g - d.y)}" fill="#bdb6a8" ${ink(1.8)}/>`;
    }
    for (let y = d.y + 70; y < ground - 20; y += 90) s += `<path d="M${d.x0 + 10} ${y} L${d.x1 - 10} ${y}" stroke="#bdb6a8" stroke-width="8"/><path d="M${d.x0 + 10} ${y} L${d.x1 - 10} ${y}" stroke="${INK}" stroke-width="1.2" opacity="0.5"/>`;
    // ladder up one leg, and the dome cap on the tank
    for (let y = d.y + 10; y < ground; y += 16) s += `<path d="M${d.x1 + 4} ${y} h14" stroke="#7d7a72" stroke-width="3"/>`;
    s += `<path d="M${d.x1 + 4} ${d.y} L${d.x1 + 4} ${ground} M${d.x1 + 18} ${d.y} L${d.x1 + 18} ${ground}" stroke="#7d7a72" stroke-width="3"/>`;
    return { bg: s };
  },
  crops(K, d) {
    let s = '';
    for (let x = d.x0 + 6; x < d.x1; x += 9) {
      const y = K.floorBelow(x | 0, 0);
      if (y > 3000) continue;
      const h = K.rr(26, 40);
      s += `<path d="M${x} ${y + 2} Q${f1(x + K.rr(-3, 3))} ${f1(y - h / 2)} ${f1(x + K.rr(-4, 4))} ${f1(y - h)}" fill="none" stroke="${d.kind === 'mustard' ? '#6f8f3a' : '#a89a48'}" stroke-width="2"/>`;
      s += d.kind === 'mustard' ? `<circle cx="${f1(x)}" cy="${f1(y - h)}" r="4.5" fill="#f2cf2c"/>` : `<ellipse cx="${f1(x)}" cy="${f1(y - h)}" rx="2.6" ry="7" fill="#d8b856"/>`;
    }
    return { bg: s };
  },
  fence(K, d) {
    let s = '';
    for (let x = d.x0 + 10; x < d.x1; x += 34) {
      const y = K.floorBelow(x | 0, 0);
      s += `<path d="M${x} ${y + 2} L${x} ${y - 40}" stroke="#8a6a3c" stroke-width="4"/>`;
    }
    const y0 = K.floorBelow(d.x0 + 10, 0);
    s += `<path d="M${d.x0} ${y0 - 30} L${d.x1} ${y0 - 30} M${d.x0} ${y0 - 14} L${d.x1} ${y0 - 14}" stroke="#8a6a3c" stroke-width="3"/>`;
    return { bg: s };
  },
  kite(K, d) {
    return { bg: `<path d="M${d.x} ${d.y - 22} L${d.x + 18} ${d.y} L${d.x} ${d.y + 22} L${d.x - 18} ${d.y} Z" fill="${d.c}" ${ink(1.6)}/><path d="M${d.x} ${d.y - 22} L${d.x} ${d.y + 22} M${d.x - 18} ${d.y} L${d.x + 18} ${d.y}" stroke="${shade(d.c, -0.3)}" stroke-width="1.2"/><path d="M${d.x} ${d.y + 22} q-10 14 0 26 q10 12 -2 24" fill="none" stroke="${d.c}" stroke-width="2"/><path d="M${d.x} ${d.y} Q${d.x + 140} ${d.y + 200} ${d.x + 220} ${d.y + 520}" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.6"/>` };
  },
  // ---------------------------------------------------------------- rail yard
  rails(K, d) {
    let s = '';
    for (let x = d.x0; x < d.x1; x += 26) s += `<rect x="${x}" y="${d.y - 5}" width="16" height="7" fill="#6b5039" ${ink(1)}/>`;
    s += `<rect x="${d.x0}" y="${d.y - 9}" width="${d.x1 - d.x0}" height="5" fill="#9aa0a6" ${ink(1.2)}/>`;
    return { bg: s };
  },
  bogies(K, d) {
    let s = '';
    for (const [a, b] of d.xs) {
      for (const cx of [a + 50, b - 50]) {
        s += `<rect x="${cx - 40}" y="${d.y}" width="80" height="16" fill="#2f3135" ${ink(1.6)}/>`;
        for (const w of [cx - 22, cx + 22]) s += `<circle cx="${w}" cy="${d.y + 34}" r="14" fill="#3a3d42" ${ink(1.8)}/><circle cx="${w}" cy="${d.y + 34}" r="4" fill="#8a8f96"/>`;
      }
    }
    return { fg: s };
  },
  coachDress(K, d) {
    let s = '';
    for (const x of d.xs) {
      const x1 = x + d.len;
      // cream stripe and barred windows along the side
      s += `<rect x="${x}" y="${d.y0 + 54}" width="${d.len}" height="8" fill="#e9e2c6" opacity="0.9"/>`;
      for (let wx = x + 30; wx < x1 - 50; wx += 40) {
        s += `<rect x="${wx}" y="${d.y0 + 16}" width="26" height="30" rx="3" fill="#20344f" opacity="0.55" stroke="#e9e2c6" stroke-width="2"/>`;
        for (let k = 1; k < 4; k++) s += `<path d="M${wx + 2} ${d.y0 + 16 + k * 7.5} h22" stroke="#c9ccd0" stroke-width="1.4" opacity="0.8"/>`;
      }
      // doors at both ends and roof vents
      for (const dx of [x + 6, x1 - 24]) s += `<rect x="${dx}" y="${d.y0 + 12}" width="18" height="${d.y1 - d.y0 - 18}" fill="none" stroke="#e9e2c6" stroke-width="2" opacity="0.8"/>`;
      for (let vx = x + 40; vx < x1 - 30; vx += 70) s += `<rect x="${vx}" y="${d.y0 - 6}" width="18" height="6" rx="2" fill="#8d959c" ${ink(1.2)}/>`;
    }
    return { fg: s };
  },
  locoDress(K, d) {
    let s = `<rect x="${d.x1 - 76}" y="834" width="56" height="28" rx="3" fill="#20344f" opacity="0.6" stroke="#f0d46a" stroke-width="2"/>`;
    for (let x = d.x0 + 16; x < d.x1 - 100; x += 34) s += `<rect x="${x}" y="874" width="22" height="34" fill="none" stroke="#5a1f18" stroke-width="2"/>`;
    s += `<circle cx="${d.x1 - 6}" cy="888" r="6" fill="#fff3b0" ${ink(1.4)}/><rect x="${d.x0 + 60}" y="850" width="12" height="10" fill="#3a3d42" ${ink(1.2)}/>`;
    return { fg: s };
  },
  canopy(K, d) {
    let s = '';
    for (let x = d.x0 + 30; x < d.x1; x += 120) s += `<rect x="${x - 5}" y="${d.y + 14}" width="10" height="${d.floor - d.y - 14}" fill="#5f7d6f" ${ink(1.6)}/><path d="M${x - 30} ${d.y + 14} L${x} ${d.y + 40} L${x + 30} ${d.y + 14}" fill="none" stroke="#5f7d6f" stroke-width="4"/>`;
    return { bg: s };
  },
  fob(K, d) {
    let s = '';
    const gaps = d.gaps || [];
    const segs = [];
    let a = d.x0;
    for (const [g0, g1] of gaps) { segs.push([a, g0]); a = g1; }
    segs.push([a, d.x1]);
    for (const [x0, x1] of segs) {
      // railings along the deck and the truss below it
      s += `<path d="M${x0} ${d.y - 30} L${x1} ${d.y - 30}" stroke="#5f7d6f" stroke-width="4"/>`;
      for (let x = x0 + 10; x < x1; x += 22) s += `<path d="M${x} ${d.y - 30} L${x} ${d.y}" stroke="#5f7d6f" stroke-width="2"/>`;
      for (let x = x0; x < x1 - 40; x += 80) s += `<path d="M${x} ${d.y + 16} L${Math.min(x + 40, x1)} ${d.y + 54} L${Math.min(x + 80, x1)} ${d.y + 16}" fill="none" stroke="#5f7d6f" stroke-width="5"/>`;
      s += `<path d="M${x0} ${d.y + 54} L${x1} ${d.y + 54}" stroke="#5f7d6f" stroke-width="5"/>`;
    }
    // repair gaps: striped barriers at both ends
    for (const [g0, g1] of gaps) for (const x of [g0 - 14, g1 + 4]) s += `<rect x="${x}" y="${d.y - 34}" width="10" height="34" fill="#f2c230" stroke="${INK}" stroke-width="1.4"/><path d="M${x} ${d.y - 26} l10 -6 M${x} ${d.y - 12} l10 -6" stroke="#2b2b2b" stroke-width="3"/>`;
    // supporting columns down to the ground, standing in the gaps between coaches
    for (const x of [1590, 1990, 2390]) s += `<rect x="${x - 5}" y="${d.y + 54}" width="10" height="${1000 - d.y - 54}" fill="#5f7d6f" ${ink(1.4)}/>`;
    return { bg: s };
  },
  stationDress(K, d) {
    let s = '';
    // arched windows on the facade, a parapet with little posts
    for (let x = d.x0 + 60; x < d.x1 - 50; x += 92) {
      if (x > 360 && x < 470) continue;
      s += `<path d="M${x} 760 L${x} 712 Q${x + 16} 692 ${x + 32} 712 L${x + 32} 760 Z" fill="#7d5a3a" opacity="0.18"/>`;
    }
    for (let x = d.x0 + 6; x < d.x1; x += 22) s += `<rect x="${x}" y="${d.y0 - 14}" width="10" height="14" fill="#efd394" ${ink(1.4)}/>`;
    s += `<rect x="${d.x0}" y="${d.y0 - 18}" width="${d.x1 - d.x0}" height="6" fill="#8e302b" ${ink(1.4)}/>`;
    return { fg: s };
  },
  clock(K, d) {
    return { fg: `<circle cx="${d.x}" cy="${d.y}" r="24" fill="#fbf6ea" ${ink(2.4)}/><path d="M${d.x} ${d.y} L${d.x} ${d.y - 15} M${d.x} ${d.y} L${d.x + 11} ${d.y + 4}" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M${d.x - 40} 470 L${d.x} 440 L${d.x + 40} 470 Z" fill="#8e302b" ${ink(2)}/>` };
  },
  nameBoard(K, d) {
    const w = 150;
    if (d.wall) return { fg: `<rect x="${d.x - w / 2}" y="${d.y - 40}" width="${w}" height="36" fill="#f2c230" ${ink(2.4)}/><text x="${d.x}" y="${d.y - 14}" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="19" text-anchor="middle" fill="#1d1d1d">${d.text}</text>` };
    return { bg: `<path d="M${d.x - 60} ${d.y} L${d.x - 60} ${d.y - 96} M${d.x + 60} ${d.y} L${d.x + 60} ${d.y - 96}" stroke="#3a3d42" stroke-width="6"/><rect x="${d.x - w / 2}" y="${d.y - 140}" width="${w}" height="48" fill="#f2c230" ${ink(2.4)}/><text x="${d.x}" y="${d.y - 106}" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="20" text-anchor="middle" fill="#1d1d1d">${d.text}</text>` };
  },
  bench(K, d) {
    return { bg: `<rect x="${d.x - 34}" y="${d.y - 22}" width="68" height="7" fill="#4b6b8a" ${ink(1.4)}/><rect x="${d.x - 34}" y="${d.y - 40}" width="68" height="6" fill="#4b6b8a" ${ink(1.4)}/><path d="M${d.x - 28} ${d.y - 15} L${d.x - 28} ${d.y} M${d.x + 28} ${d.y - 15} L${d.x + 28} ${d.y}" stroke="#3a3d42" stroke-width="4"/>` };
  },
  chaiStall(K, d) {
    let s = `<rect x="${d.x - 36}" y="${d.y - 50}" width="72" height="50" fill="#c46a2e" ${ink(1.8)}/><rect x="${d.x - 44}" y="${d.y - 92}" width="88" height="10" fill="#e14b34" ${ink(1.6)}/>`;
    s += `<path d="M${d.x - 40} ${d.y - 82} L${d.x - 40} ${d.y - 50} M${d.x + 40} ${d.y - 82} L${d.x + 40} ${d.y - 50}" stroke="#5a3a20" stroke-width="3"/>`;
    s += `<path d="M${d.x - 14} ${d.y - 50} q0 -16 12 -16 q12 0 12 16 Z" fill="#b8b2a6" ${ink(1.4)}/><path d="M${d.x + 10} ${d.y - 60} q8 -12 0 -22" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.7"/>`;
    s += `<text x="${d.x}" y="${d.y - 20}" font-family="Arial Black, Arial, sans-serif" font-size="15" text-anchor="middle" fill="#fff3d6">CHAI</text>`;
    return { bg: s };
  },
  platformEdge(K, d) {
    return { fg: `<rect x="${d.x0}" y="${d.y}" width="${d.x1 - d.x0}" height="6" fill="#f2c230"/>` };
  },
  cabinDress(K, d) {
    return { fg: `<path d="M${d.x0 - 14} ${d.y0} L${(d.x0 + d.x1) / 2} ${d.y0 - 46} L${d.x1 + 14} ${d.y0} Z" fill="#8e302b" ${ink(2)}/>` };
  },
  signal(K, d) {
    return { bg: `<path d="M${d.x} ${d.y} L${d.x} ${d.y - 300}" stroke="#3a3d42" stroke-width="6"/><rect x="${d.x}" y="${d.y - 290}" width="60" height="12" fill="#e33a2a" ${ink(1.6)}/><path d="M${d.x + 40} ${d.y - 290} h20 v12 h-20" fill="#ffffff"/><circle cx="${d.x - 10}" cy="${d.y - 270}" r="7" fill="#43c45a" ${ink(1.4)}/><path d="M${d.x - 8} ${d.y - 150} h16 M${d.x - 8} ${d.y - 120} h16 M${d.x - 8} ${d.y - 90} h16" stroke="#3a3d42" stroke-width="3"/>` };
  },
  ohe(K, d) {
    let s = '';
    for (const x of d.xs) s += `<path d="M${x} ${d.y} L${x} ${d.wire - 60} L${x + 70} ${d.wire - 50}" fill="none" stroke="#6e7378" stroke-width="7"/><path d="M${x + 50} ${d.wire - 50} L${x + 50} ${d.wire}" stroke="#6e7378" stroke-width="2"/>`;
    s += `<path d="M${d.xs[0] + 50} ${d.wire} ${d.xs.slice(1).map((x, i) => `Q${(d.xs[i] + x) / 2 + 50} ${d.wire + 10} ${x + 50} ${d.wire}`).join(' ')}" fill="none" stroke="#3a3d42" stroke-width="2"/>`;
    return { bg: s };
  },
  auto(K, d) {
    const x = d.x; const y = d.y;
    let s = `<path d="M${x - 50} ${y - 14} L${x - 50} ${y - 56} Q${x - 46} ${y - 84} ${x - 10} ${y - 86} L${x + 30} ${y - 86} Q${x + 52} ${y - 80} ${x + 54} ${y - 50} L${x + 54} ${y - 14} Z" fill="#1f6b3a" ${ink(2)}/>`;
    s += `<path d="M${x - 50} ${y - 40} L${x + 54} ${y - 40} L${x + 54} ${y - 14} L${x - 50} ${y - 14} Z" fill="#f2c230" ${ink(1.8)}/><path d="M${x + 20} ${y - 80} L${x + 44} ${y - 50}" stroke="#20344f" stroke-width="10" opacity="0.6"/>`;
    for (const cx of [x - 30, x + 38]) s += `<circle cx="${cx}" cy="${y - 10}" r="11" fill="#2b2b2b" ${ink(1.6)}/>`;
    return { bg: s };
  },
};
