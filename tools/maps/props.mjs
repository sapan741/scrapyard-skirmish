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
  // a free-standing stone gateway: two pillars, a lintel (solid shape) and a small dome
  stoneGateway(K, d) {
    const { x0, x1, y, top } = d;
    let s = '';
    for (const x of [x0 + 22, x1 - 22]) {
      s += `<rect x="${x - 20}" y="${top}" width="40" height="${y - top}" fill="#a9a497" ${ink(2)}/>`;
      for (let yy = top + 26; yy < y; yy += 26) s += `<path d="M${x - 20} ${yy} h40" stroke="#7d796d" stroke-width="1.6"/>`;
      s += `<rect x="${x - 26}" y="${y - 16}" width="52" height="16" fill="#8f8a7d" ${ink(1.6)}/><rect x="${x - 26}" y="${top}" width="52" height="12" fill="#bdb8aa" ${ink(1.6)}/>`;
    }
    return { bg: s };
  },
  // the great carved gateway at the foot of the mountain: pillars, a stepped arch frame,
  // a cornice with a carved rosette, plain banners and steps up to the opening
  carvedGate(K, d) {
    const { x0, x1, y, top, ax0, ax1, atop } = d;
    const cx = (x0 + x1) / 2;
    const stone = '#b8ab8e'; const dark = '#8a7d63'; const lite = '#d8ccb0';
    let s = '';
    // the arch frame around the opening (drawn as a thick ring so the opening stays clear)
    const ring = (o) => `M${ax0 - o} ${y} L${ax0 - o} ${atop} Q${ax0 - o} ${atop - 70 - o} ${cx} ${atop - 70 - o} Q${ax1 + o} ${atop - 70 - o} ${ax1 + o} ${atop} L${ax1 + o} ${y}`;
    s += `<path d="${ring(30)}" fill="none" stroke="${stone}" stroke-width="44" ${'stroke-linejoin="round"'}/>`;
    s += `<path d="${ring(52)}" fill="none" stroke="#3a3328" stroke-width="3"/><path d="${ring(8)}" fill="none" stroke="#3a3328" stroke-width="3"/>`;
    for (let k = 0; k < 9; k++) { const a = Math.PI - (k / 8) * Math.PI; s += `<path d="M${f1(cx + Math.cos(a) * ((ax1 - ax0) / 2 + 8))} ${f1(atop - Math.sin(a) * 78)} L${f1(cx + Math.cos(a) * ((ax1 - ax0) / 2 + 52))} ${f1(atop - Math.sin(a) * 122)}" stroke="${dark}" stroke-width="2"/>`; }
    // side pillars
    for (const x of [x0 + 26, x1 - 26]) {
      s += `<rect x="${x - 24}" y="${top + 60}" width="48" height="${y - top - 60}" fill="${stone}" ${ink(2)}/>`;
      s += `<rect x="${x - 30}" y="${top + 50}" width="60" height="16" fill="${lite}" ${ink(1.6)}/><rect x="${x - 30}" y="${y - 18}" width="60" height="18" fill="${dark}" ${ink(1.6)}/>`;
      for (let yy = top + 90; yy < y - 20; yy += 30) s += `<path d="M${x - 14} ${yy} h28" stroke="${dark}" stroke-width="2"/>`;
    }
    // cornice across the top with a carved rosette in the middle
    s += `<rect x="${x0}" y="${top + 20}" width="${x1 - x0}" height="32" fill="${lite}" ${ink(2)}/><rect x="${x0 + 30}" y="${top}" width="${x1 - x0 - 60}" height="22" fill="${stone}" ${ink(1.8)}/>`;
    s += `<circle cx="${cx}" cy="${top - 6}" r="30" fill="${stone}" ${ink(2)}/><circle cx="${cx}" cy="${top - 6}" r="18" fill="${lite}" ${ink(1.6)}/>`;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; s += `<ellipse cx="${f1(cx + Math.cos(a) * 24)}" cy="${f1(top - 6 + Math.sin(a) * 24)}" rx="6" ry="4" transform="rotate(${f1((a * 180) / Math.PI)} ${f1(cx + Math.cos(a) * 24)} ${f1(top - 6 + Math.sin(a) * 24)})" fill="${dark}"/>`; }
    // plain banners hanging either side
    for (const bx of [x0 + 80, x1 - 80]) {
      s += `<path d="M${bx - 22} ${top + 60} L${bx + 22} ${top + 60} L${bx + 22} ${top + 170} L${bx} ${top + 190} L${bx - 22} ${top + 170} Z" fill="#d9532c" ${ink(1.8)}/>`;
      s += `<path d="M${bx - 22} ${top + 74} h44 M${bx - 22} ${top + 156} h44" stroke="#f2c14a" stroke-width="4"/><path d="M${bx} ${top + 96} l14 18 l-14 18 l-14 -18 Z" fill="#f2c14a"/>`;
    }
    return { fg: s };
  },
  // a short stone lantern post
  stoneLantern(K, d) {
    const { x, y } = d;
    return { bg: `<rect x="${x - 12}" y="${y - 64}" width="24" height="64" fill="#a9a497" ${ink(1.8)}/><rect x="${x - 18}" y="${y - 82}" width="36" height="20" fill="#bdb8aa" ${ink(1.6)}/><rect x="${x - 8}" y="${y - 78}" width="16" height="12" fill="#f3c25a"/><path d="M${x - 20} ${y - 82} L${x} ${y - 100} L${x + 20} ${y - 82} Z" fill="#8f8a7d" ${ink(1.6)}/>` };
  },
  // an arched niche in a cave wall with two small oil lamps
  niche(K, d) {
    const { x, y } = d;
    let s = `<path d="M${x - 60} ${y} L${x - 60} ${y - 90} Q${x - 60} ${y - 140} ${x} ${y - 140} Q${x + 60} ${y - 140} ${x + 60} ${y - 90} L${x + 60} ${y} Z" fill="#6e6252" ${ink(2)}/>`;
    s += `<path d="M${x - 44} ${y} L${x - 44} ${y - 84} Q${x - 44} ${y - 122} ${x} ${y - 122} Q${x + 44} ${y - 122} ${x + 44} ${y - 84} L${x + 44} ${y} Z" fill="#3f362c"/>`;
    s += `<rect x="${x - 50}" y="${y - 30}" width="100" height="30" fill="#8f8270" ${ink(1.6)}/>`;
    for (const dx of [-26, 26]) s += `<path d="M${x + dx - 10} ${y - 30} Q${x + dx} ${y - 22} ${x + dx + 10} ${y - 30} Z" fill="#b5652e"/><path d="M${x + dx} ${y - 32} q-4 -8 0 -14 q4 6 0 14" fill="#ffd36a"/>`;
    return { bg: s };
  },
  crates(K, d) {
    let s = '';
    for (const [x, w] of d.at) s += `<rect x="${x}" y="${d.y - w}" width="${w}" height="${w}" fill="#a8743e" ${ink(1.6)}/><path d="M${x} ${d.y - w} L${x + w} ${d.y} M${x + w} ${d.y - w} L${x} ${d.y}" stroke="#7a5028" stroke-width="2.4"/>`;
    return { fg: s };
  },
  // stalactites hanging from the cave ceiling above each point, and stalagmites below it
  stalactites(K, d) {
    let s = ''; let g = '';
    for (let x = d.x0; x < d.x1; x += K.rr(34, 70)) {
      const c = K.ceilAbove(x | 0, d.y);
      if (d.y - c < 600 && c > 0) {
        const L = K.rr(20, 64); const w = K.rr(8, 18);
        s += `<path d="M${f1(x - w)} ${c - 4} L${f1(x + K.rr(-3, 3))} ${f1(c + L)} L${f1(x + w)} ${c - 4} Z" fill="${K.pick(['#6f6b5f', '#7d796c', '#63605a'])}" ${ink(1.6)}/>`;
      }
      if (d.floor && K.rnd() < 0.35) {
        const f = K.floorBelow(x | 0, d.y);
        if (f - d.y < 600) { const L = K.rr(14, 34); const w = K.rr(8, 14); g += `<path d="M${f1(x - w)} ${f + 2} L${f1(x)} ${f1(f - L)} L${f1(x + w)} ${f + 2} Z" fill="#6b675b" ${ink(1.4)}/>`; }
      }
    }
    return { fg: s, bg: g };
  },
  // a small wooden fishing boat on the water
  boat(K, d) {
    const { x, y } = d;
    return { bg: `<path d="M${x - 60} ${y - 18} L${x + 60} ${y - 18} Q${x + 50} ${y + 6} ${x + 30} ${y + 8} L${x - 34} ${y + 8} Q${x - 54} ${y + 4} ${x - 60} ${y - 18} Z" fill="#8a5a2c" ${ink(2)}/><path d="M${x - 56} ${y - 12} L${x + 56} ${y - 12}" stroke="#d9a35a" stroke-width="4"/><path d="M${x} ${y - 18} L${x} ${y - 96}" stroke="#5a3a1c" stroke-width="5"/><path d="M${x + 4} ${y - 92} L${x + 46} ${y - 30} L${x + 4} ${y - 30} Z" fill="#f2e6c8" ${ink(1.6)}/>` };
  },
  // carved stone columns along a pillared tunnel or hall
  columns(K, d) {
    let s = '';
    for (let x = d.x0 + 50; x < d.x1 - 30; x += 130) {
      s += `<rect x="${x - 13}" y="${d.y0}" width="26" height="${d.y1 - d.y0}" fill="#b49a72" ${ink(1.6)}/>`;
      s += `<rect x="${x - 19}" y="${d.y0}" width="38" height="12" fill="#cdb48a" ${ink(1.4)}/><rect x="${x - 19}" y="${d.y1 - 12}" width="38" height="12" fill="#cdb48a" ${ink(1.4)}/>`;
      for (let y = d.y0 + 26; y < d.y1 - 20; y += 22) s += `<path d="M${x - 13} ${y} h26" stroke="#8e7652" stroke-width="1.4"/>`;
    }
    return { bg: s };
  },
  // heaps of gold coins, chests and jars in the treasury
  treasure(K, d) {
    let s = '';
    for (let x = d.x0 + 20; x < d.x1 - 20; x += K.rr(70, 110)) {
      const w = K.rr(50, 80); const h = K.rr(18, 30);
      s += `<path d="M${f1(x - w / 2)} ${d.y} Q${f1(x)} ${f1(d.y - h * 2)} ${f1(x + w / 2)} ${d.y} Z" fill="#f1c044" ${ink(1.6)}/>`;
      for (let i = 0; i < 6; i++) s += `<circle cx="${f1(x + K.rr(-w / 3, w / 3))}" cy="${f1(d.y - K.rr(2, h * 0.8))}" r="3" fill="#fff0a0"/>`;
      if (K.rnd() < 0.5) s += `<rect x="${f1(x + w / 2 - 6)}" y="${d.y - 26}" width="34" height="26" fill="#7a4a26" ${ink(1.6)}/><rect x="${f1(x + w / 2 - 6)}" y="${d.y - 26}" width="34" height="8" fill="#d9a63a"/>`;
    }
    return { bg: s };
  },
  // the open sea towards the horizon
  sea(K, d) {
    const g = K.id('sea');
    K.defs.push(`<linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd0e6"/><stop offset="1" stop-color="#3f93bd"/></linearGradient>`);
    return { bg: `<rect x="${d.x0}" y="${d.y0}" width="${d.x1 - d.x0}" height="${d.y1 - d.y0}" fill="url(#${g})"/>` };
  },
  // plain wooden posts holding up a roof or a deck
  posts(K, d) {
    let s = '';
    for (const x of d.xs) s += `<rect x="${x - 5}" y="${d.y0}" width="10" height="${d.y1 - d.y0}" fill="#7a4e2a" ${ink(1.6)}/>`;
    return { bg: s };
  },
  // timber props along a mine-style tunnel: two posts and a cap beam every few metres
  timbers(K, d) {
    let s = '';
    for (let x = d.x0 + 40; x < d.x1 - 20; x += 150) {
      s += `<rect x="${x - 6}" y="${d.y0 + 8}" width="12" height="${d.y1 - d.y0 - 8}" fill="#6e4524" ${ink(1.6)}/>`;
      s += `<rect x="${x + 58}" y="${d.y0 + 8}" width="12" height="${d.y1 - d.y0 - 8}" fill="#6e4524" ${ink(1.6)}/>`;
      s += `<rect x="${x - 14}" y="${d.y0 + 4}" width="92" height="14" fill="#86562c" ${ink(1.6)}/>`;
      s += `<path d="M${x + 6} ${d.y0 + 18} L${x + 24} ${d.y0 + 36} M${x + 58} ${d.y0 + 18} L${x + 40} ${d.y0 + 36}" stroke="#5a381c" stroke-width="5"/>`;
    }
    return { bg: s };
  },
  // a waterfall: a painted sheet of water down a cliff, with foam where it lands
  waterfall(K, d) {
    const g = K.id('wf');
    K.defs.push(`<linearGradient id="${g}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5fb6d8"/><stop offset="0.5" stop-color="#9fdcef"/><stop offset="1" stop-color="#4fa2c6"/></linearGradient>`);
    let s = `<path d="M${d.x0} ${d.y0} L${d.x1} ${d.y0} L${d.x1 + 6} ${d.y1} L${d.x0 - 6} ${d.y1} Z" fill="url(#${g})" opacity="0.92" ${ink(1.8)}/>`;
    for (let x = d.x0 + 6; x < d.x1 - 2; x += 9) s += `<path d="M${x} ${d.y0 + 4} L${f1(x + K.rr(-2, 2))} ${d.y1 - 6}" stroke="#e6f7ff" stroke-width="${f1(K.rr(1.2, 2.6))}" opacity="0.7"/>`;
    for (let i = 0; i < 10; i++) s += `<circle cx="${f1(K.rr(d.x0 - 20, d.x1 + 20))}" cy="${f1(d.y1 - K.rr(2, 14))}" r="${f1(K.rr(6, 12))}" fill="#f2fbff" opacity="0.85"/>`;
    return { bg: s };
  },
  // the stepwell's grand entrance above ground (behind the soldiers): a stone facade with
  // stepped sides, a row of arches, side towers and a parapet; the domes are solid shapes
  stepwellPavilion(K, d) {
    const { x0, x1, y, top } = d;
    const cx = (x0 + x1) / 2;
    let s = '';
    // stepped sides
    for (let k = 0; k < 4; k++) {
      const h = 30 + k * 34;
      s += `<rect x="${x0 - 70 + k * 18}" y="${y - h}" width="40" height="${h}" fill="#d9bc88" ${ink(1.8)}/>`;
      s += `<rect x="${x1 + 30 - k * 18}" y="${y - h}" width="40" height="${h}" fill="#d9bc88" ${ink(1.8)}/>`;
    }
    s += `<rect x="${x0}" y="${top}" width="${x1 - x0}" height="${y - top}" fill="#e2c48e" ${ink(2.2)}/>`;
    for (let yy = top + 24; yy < y; yy += 24) s += `<path d="M${x0} ${yy} L${x1} ${yy}" stroke="#b89a66" stroke-width="1.6"/>`;
    // arches: a big central one and smaller ones either side
    const arch = (ax, aw, ah, col) => `<path d="M${f1(ax - aw / 2)} ${y} L${f1(ax - aw / 2)} ${f1(y - ah * 0.6)} Q${f1(ax - aw / 2)} ${f1(y - ah)} ${f1(ax)} ${f1(y - ah)} Q${f1(ax + aw / 2)} ${f1(y - ah)} ${f1(ax + aw / 2)} ${f1(y - ah * 0.6)} L${f1(ax + aw / 2)} ${y} Z" fill="${col}" ${ink(2)}/>`;
    s += arch(cx, 130, 130, '#7a5c3c');
    for (const dx of [-330, -200, 200, 330]) s += arch(cx + dx, 70, 92, '#86684a');
    // upper row of small windows and the parapet
    for (let ax = x0 + 60; ax < x1 - 40; ax += 70) if (Math.abs(ax - cx) > 90) s += `<rect x="${ax - 10}" y="${top + 26}" width="20" height="26" rx="8" fill="#86684a" ${ink(1.4)}/>`;
    s += `<rect x="${x0 - 8}" y="${top - 10}" width="${x1 - x0 + 16}" height="12" fill="#f0dcb0" ${ink(1.8)}/>`;
    for (let x = x0; x < x1; x += 22) s += `<rect x="${x}" y="${top - 22}" width="10" height="12" fill="#e2c48e" ${ink(1.2)}/>`;
    // side towers
    for (const tx of [x0 + 20, x1 - 120]) s += `<rect x="${tx}" y="${top - 30}" width="100" height="${y - top + 30}" fill="#e7cb96" ${ink(2)}/><rect x="${tx + 36}" y="${top + 10}" width="28" height="40" rx="12" fill="#86684a" ${ink(1.4)}/>`;
    return { bg: s };
  },
  // stone stair treads along a ramp
  stairSteps(K, d) {
    let s = '';
    for (const [[xa, ya], [xb, yb]] of d.segs) {
      const n = Math.max(2, Math.round(Math.abs(yb - ya) / 12));
      const pts = [];
      for (let i = 0; i < n; i++) {
        const t0 = i / n; const t1 = (i + 1) / n;
        const x = xa + (xb - xa) * t0; const y = ya + (yb - ya) * t0;
        const x2 = xa + (xb - xa) * t1; const y2 = ya + (yb - ya) * t1;
        if (yb > ya) { pts.push([x, y], [x2, y]); } else { pts.push([x, y], [x, y2]); }
      }
      pts.push([xb, yb]);
      s += `<path d="${L(pts.map(([x, y]) => [x, y + 3]))}" fill="none" stroke="#9c7f55" stroke-width="2.4"/>`;
      s += `<path d="${L(pts.map(([x, y]) => [x, y + 1]))}" fill="none" stroke="#f3e2bb" stroke-width="2"/>`;
    }
    return { fg: s };
  },
  pergola(K, d) {
    let s = '';
    for (const x of [d.x0 + 8, d.x1 - 8]) s += `<rect x="${x - 4}" y="${d.y - 86}" width="8" height="86" fill="#7a4a26" ${ink(1.4)}/>`;
    s += `<path d="M${d.x0 - 12} ${d.y - 82} L${d.x1 + 12} ${d.y - 96} L${d.x1 + 12} ${d.y - 86} L${d.x0 - 12} ${d.y - 72} Z" fill="#a8763e" ${ink(1.6)}/>`;
    return { bg: s };
  },
  barrel(K, d) {
    const x = d.x; const y = d.y;
    return { fg: `<path d="M${x - 14} ${y} Q${x - 18} ${y - 18} ${x - 14} ${y - 36} L${x + 14} ${y - 36} Q${x + 18} ${y - 18} ${x + 14} ${y} Z" fill="#9a6a3a" ${ink(1.8)}/><path d="M${x - 16} ${y - 10} h32 M${x - 16} ${y - 26} h32" stroke="#4a4a4a" stroke-width="3"/>` };
  },
  // darkness filling a deadly drop, so it reads as bottomless
  // a warning board on a post next to a deadly drop
  danger(K, d) {
    const y = d.y != null ? d.y : K.floorBelow(d.x, d.probe);
    const t = d.text || 'DANGER';
    const w = 14 + t.length * 11;
    return { bg: `<path d="M${d.x} ${y + 2} L${d.x} ${y - 70}" stroke="#5a3a20" stroke-width="5"/><rect x="${f1(d.x - w / 2)}" y="${y - 96}" width="${w}" height="30" rx="3" fill="#d9322a" ${ink(2.2)}/><rect x="${f1(d.x - w / 2 + 4)}" y="${y - 92}" width="${w - 8}" height="22" rx="2" fill="none" stroke="#ffffff" stroke-width="1.6"/><text x="${d.x}" y="${y - 75}" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="15" text-anchor="middle" fill="#ffffff">${t}</text>` };
  },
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
  // flags and kites are drawn live by the game (render.js drawLive)
  flag() { return {}; },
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
    return { bg: `<circle cx="${d.x}" cy="${d.y}" r="70" fill="url(#${g})"/><path d="M${d.x - 3} ${d.y + 22} L${d.x + 3} ${d.y + 22} L${d.x + 5} ${d.y} L${d.x - 5} ${d.y} Z" fill="#5a3a20" ${ink(1.4)}/><rect x="${d.x - 7}" y="${d.y - 2}" width="14" height="5" fill="#3a2a1a"/>` };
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
      if (y > 3000 || K.solid(x, y - 20) || (K.natural && !K.natural(x, y + 4))) continue;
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
    const dh = d.h || 400;
    let s = `<rect x="${d.x0 - 2}" y="${d.y}" width="${d.x1 - d.x0 + 4}" height="${dh}" fill="${deep}" opacity="0.92"/>`;
    s += `<rect x="${d.x0 - 2}" y="${d.y}" width="${d.x1 - d.x0 + 4}" height="10" fill="${top}"/>`;
    for (let i = 0; i < (d.x1 - d.x0) / 28; i++) { const x = K.rr(d.x0 + 4, Math.max(d.x0 + 6, d.x1 - 60)); const y = d.y + K.rr(Math.min(12, dh / 3), Math.min(110, dh - 6)); s += `<path d="M${f1(x)} ${f1(y)} q14 -6 28 0 q14 6 28 0" fill="none" stroke="${rip}" stroke-width="2.4" opacity="0.7"/>`; }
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
      if (y > 3000 || (K.natural && !K.natural(x, y + 4))) continue;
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
  kite() { return {}; },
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
