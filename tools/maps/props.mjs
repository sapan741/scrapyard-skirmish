// Drawn-only props for the map art (no collision). Each returns { fg, bg } SVG strings:
// fg is painted in front of soldiers, bg behind them.
import { INK, f1, L, shade } from './paint.mjs';

const ink = (w = 2.2) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"`;
const glowDef = (K, col) => {
  const g = K.id('glow');
  K.defs.push(`<radialGradient id="${g}"><stop offset="0" stop-color="${col}" stop-opacity="0.5"/><stop offset="0.5" stop-color="${col}" stop-opacity="0.16"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`);
  return g;
};

// tree foliage as sculpted sunlit crowns with deep underside shadow and inner twigs
function foliage(K, cx, cy, rx, ry, cols, n = 14) {
  let s = '';
  const blobs = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + K.rr(-0.25, 0.25);
    const d = 0.25 + 0.72 * Math.sqrt(K.rnd());
    const x = cx + Math.cos(a) * rx * d * 0.85;
    const y = cy + Math.sin(a) * ry * d * 0.82;
    const r = K.rr(0.26, 0.44) * Math.min(rx, ry) * 1.35;
    blobs.push({ x, y, r, i });
  }
  blobs.sort((a, b) => a.y - b.y);
  // deep shadow underside clusters
  for (const b of blobs) {
    if (b.y >= cy - ry * 0.1) {
      s += `<circle cx="${f1(b.x + 2)}" cy="${f1(b.y + b.r * 0.22)}" r="${f1(b.r * 1.02)}" fill="${shade(cols[0], -0.32)}" ${ink(2)}/>`;
    }
  }
  // main leaf clusters with outer ink contour
  for (const b of blobs) {
    s += `<circle cx="${f1(b.x)}" cy="${f1(b.y)}" r="${f1(b.r)}" fill="${cols[b.i % cols.length]}" ${ink(1.8)}/>`;
  }
  // unstroked inner billows so the crown reads as rich layered foliage rather than bubbles
  for (let i = 0; i < Math.ceil(n * 0.7); i++) {
    const b = blobs[(i * 3) % blobs.length];
    const x = b.x + K.rr(-b.r * 0.35, b.r * 0.35);
    const y = b.y + K.rr(-b.r * 0.35, b.r * 0.25);
    s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(b.r * K.rr(0.65, 0.92))}" fill="${cols[(i + 1) % cols.length]}"/>`;
  }
  // soft sunlit upper foliage puffs (no hard arc lines)
  for (const b of blobs) {
    if (b.y < cy - ry * 0.05) {
      s += `<circle cx="${f1(b.x - b.r * 0.16)}" cy="${f1(b.y - b.r * 0.18)}" r="${f1(b.r * 0.54)}" fill="${shade(cols[1 % cols.length], 0.18)}" opacity="0.45"/>`;
    }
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
    const stone = '#b8ab8e'; const dark = '#7e7157'; const lite = '#dfd4ba';
    let s = '';
    const ring = (o) => `M${ax0 - o} ${y} L${ax0 - o} ${atop} Q${ax0 - o} ${atop - 70 - o} ${cx} ${atop - 70 - o} Q${ax1 + o} ${atop - 70 - o} ${ax1 + o} ${atop} L${ax1 + o} ${y}`;
    s += `<path d="${ring(30)}" fill="none" stroke="${stone}" stroke-width="46" stroke-linejoin="round"/>`;
    s += `<path d="${ring(44)}" fill="none" stroke="${lite}" stroke-width="4" stroke-linejoin="round" opacity="0.7"/>`;
    s += `<path d="${ring(53)}" fill="none" stroke="#2d241b" stroke-width="3"/><path d="${ring(8)}" fill="none" stroke="#2d241b" stroke-width="3.2"/>`;
    for (let k = 0; k < 11; k++) {
      const a = Math.PI - (k / 10) * Math.PI;
      const r0 = (ax1 - ax0) / 2 + 8; const r1 = r0 + 44;
      s += `<path d="M${f1(cx + Math.cos(a) * r0)} ${f1(atop - Math.sin(a) * 78)} L${f1(cx + Math.cos(a) * r1)} ${f1(atop - Math.sin(a) * 122)}" stroke="${dark}" stroke-width="2.2"/>`;
    }
    // carved keystone crest
    s += `<path d="M${cx - 16} ${atop - 118} L${cx + 16} ${atop - 118} L${cx + 10} ${atop - 72} L${cx - 10} ${atop - 72} Z" fill="${lite}" ${ink(1.8)}/>`;
    // side pilasters with molded plinth & capital
    for (const x of [x0 + 26, x1 - 26]) {
      s += `<rect x="${x - 24}" y="${top + 60}" width="48" height="${y - top - 60}" fill="${stone}" ${ink(2)}/>`;
      s += `<rect x="${x - 16}" y="${top + 74}" width="32" height="${y - top - 102}" fill="#a4977b" stroke="${dark}" stroke-width="1.4"/>`;
      s += `<rect x="${x - 32}" y="${top + 48}" width="64" height="18" fill="${lite}" ${ink(1.8)}/><rect x="${x - 32}" y="${y - 20}" width="64" height="20" fill="${dark}" ${ink(1.8)}/>`;
      for (let yy = top + 96; yy < y - 34; yy += 36) s += `<circle cx="${x}" cy="${yy}" r="4.5" fill="#d9b45a" stroke="${dark}" stroke-width="1.4"/>`;
    }
    // cornice across the top with carved lotus medallion
    s += `<rect x="${x0 - 6}" y="${top + 18}" width="${x1 - x0 + 12}" height="34" fill="${lite}" ${ink(2)}/><rect x="${x0 + 28}" y="${top - 2}" width="${x1 - x0 - 56}" height="22" fill="${stone}" ${ink(1.8)}/>`;
    for (let x = x0 + 10; x < x1 - 10; x += 28) s += `<rect x="${x}" y="${top + 50}" width="12" height="7" fill="${dark}" ${ink(1.2)}/>`;
    s += `<circle cx="${cx}" cy="${top - 8}" r="34" fill="${stone}" ${ink(2.2)}/><circle cx="${cx}" cy="${top - 8}" r="20" fill="${lite}" ${ink(1.6)}/><circle cx="${cx}" cy="${top - 8}" r="8" fill="#d9a63a" ${ink(1.2)}/>`;
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; s += `<ellipse cx="${f1(cx + Math.cos(a) * 26)}" cy="${f1(top - 8 + Math.sin(a) * 26)}" rx="6.5" ry="3.8" transform="rotate(${f1((a * 180) / Math.PI)} ${f1(cx + Math.cos(a) * 26)} ${f1(top - 8 + Math.sin(a) * 26)})" fill="${dark}"/>`; }
    // royal embroidered temple banners
    for (const bx of [x0 + 80, x1 - 80]) {
      s += `<path d="M${bx - 24} ${top + 60} L${bx + 24} ${top + 60}" stroke="#6b4423" stroke-width="5" stroke-linecap="round"/>`;
      s += `<path d="M${bx - 21} ${top + 62} L${bx + 21} ${top + 62} L${bx + 21} ${top + 174} L${bx} ${top + 198} L${bx - 21} ${top + 174} Z" fill="#c94324" ${ink(1.8)}/>`;
      s += `<path d="M${bx - 21} ${top + 74} h42 M${bx - 21} ${top + 160} h42" stroke="#f4c752" stroke-width="4"/><path d="M${bx} ${top + 96} l14 20 l-14 20 l-14 -20 Z" fill="#f4c752" stroke="#7d2511" stroke-width="1.4"/>`;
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
  // stalactites hanging from natural rock cave ceilings only (never from built masonry arches)
  stalactites(K, d) {
    let s = ''; let g = '';
    for (let x = d.x0; x < d.x1; x += K.rr(36, 72)) {
      const c = K.ceilAbove(x | 0, d.y);
      const steep = Math.abs(K.ceilAbove((x - 16) | 0, d.y) - c) > 9 || Math.abs(K.ceilAbove((x + 16) | 0, d.y) - c) > 9;
      if (d.y - c < 600 && c > 0 && !steep && (!K.natural || K.natural(x, c - 8))) {
        const L0 = K.rr(24, 68); const w = K.rr(9, 19);
        const col = K.pick(['#767266', '#858073', '#68645c']);
        const tipX = x + K.rr(-3, 3);
        s += `<path d="M${f1(x - w - 5)} ${c - 5} Q${f1(x - w * 0.45)} ${c + 8} ${f1(tipX - 2)} ${f1(c + L0 * 0.72)} L${f1(tipX)} ${f1(c + L0)} L${f1(tipX + 2)} ${f1(c + L0 * 0.72)} Q${f1(x + w * 0.45)} ${c + 8} ${f1(x + w + 5)} ${c - 5} Z" fill="${col}" ${ink(1.6)}/>`;
        s += `<path d="M${f1(x - w * 0.3)} ${c - 2} L${f1(tipX)} ${f1(c + L0 * 0.92)} L${f1(x + w * 0.6)} ${c - 2} Z" fill="${shade(col, -0.22)}" opacity="0.65"/>`;
        s += `<path d="M${f1(x - w * 0.6)} ${c} L${f1(tipX - 1.5)} ${f1(c + L0 * 0.65)}" stroke="${shade(col, 0.25)}" stroke-width="1.3" stroke-linecap="round" opacity="0.6"/>`;
        if (K.rnd() < 0.45) {
          const sx = x + K.rr(-w, w);
          const sL = L0 * K.rr(0.4, 0.65);
          s += `<path d="M${f1(sx - 5)} ${c - 4} L${f1(sx)} ${f1(c + sL)} L${f1(sx + 5)} ${c - 4} Z" fill="${shade(col, -0.1)}" ${ink(1.3)}/>`;
        }
      }
      if (d.floor && K.rnd() < 0.35) {
        const f = K.floorBelow(x | 0, d.y);
        if (f - d.y < 600 && (!K.natural || K.natural(x, f + 8))) {
          const L0 = K.rr(16, 40); const w = K.rr(9, 16);
          g += `<path d="M${f1(x - w)} ${f + 2} Q${f1(x - w * 0.4)} ${f1(f - L0 * 0.5)} ${f1(x)} ${f1(f - L0)} Q${f1(x + w * 0.4)} ${f1(f - L0 * 0.5)} ${f1(x + w)} ${f + 2} Z" fill="#6d695d" ${ink(1.5)}/>`;
          g += `<path d="M${f1(x)} ${f1(f - L0)} L${f1(x + w * 0.7)} ${f + 2} L${f1(x)} ${f + 2} Z" fill="#4f4c43" opacity="0.6"/>`;
        }
      }
    }
    return { fg: s, bg: g };
  },
  // a moored wooden harbor boat with planking, lantern, and water reflection
  boat(K, d) {
    const { x, y } = d;
    let s = `<ellipse cx="${x}" cy="${y + 11}" rx="64" ry="5" fill="#18475c" opacity="0.4"/>`;
    s += `<path d="M${x - 62} ${y - 18} L${x + 62} ${y - 18} Q${x + 52} ${y + 6} ${x + 30} ${y + 9} L${x - 36} ${y + 9} Q${x - 56} ${y + 5} ${x - 62} ${y - 18} Z" fill="#825328" ${ink(2)}/>`;
    s += `<path d="M${x - 58} ${y - 8} Q${x} ${y - 4} ${x + 56} ${y - 8}" fill="none" stroke="#593718" stroke-width="2"/>`;
    s += `<path d="M${x - 58} ${y - 14} L${x + 58} ${y - 14}" stroke="#dfa85a" stroke-width="4.5"/>`;
    s += `<rect x="${x - 34}" y="${y - 32}" width="18" height="14" fill="#9c6b39" ${ink(1.4)}/><path d="M${x} ${y - 18} L${x} ${y - 98}" stroke="#4e3015" stroke-width="5" stroke-linecap="round"/>`;
    s += `<path d="M${x + 3} ${y - 94} Q${x + 28} ${y - 62} ${x + 50} ${y - 28} L${x + 3} ${y - 30} Z" fill="#f5ebd1" ${ink(1.6)}/>`;
    s += `<path d="M${x - 20} ${y - 12} Q${x - 10} ${y + 18} ${x + 8} ${y + 8}" fill="none" stroke="#c8a878" stroke-width="2.2"/>`;
    return { bg: s };
  },
  // carved fluted sandstone columns with stepped capitals and plinth bases
  columns(K, d) {
    let s = '';
    for (let x = d.x0 + 50; x < d.x1 - 30; x += 130) {
      s += `<rect x="${x - 13}" y="${d.y0}" width="26" height="${d.y1 - d.y0}" fill="#b89d73" ${ink(1.6)}/>`;
      s += `<rect x="${x - 9}" y="${d.y0}" width="7" height="${d.y1 - d.y0}" fill="#d8bf94" opacity="0.55"/>`;
      s += `<rect x="${x - 21}" y="${d.y0}" width="42" height="12" fill="#d3ba8f" ${ink(1.5)}/><rect x="${x - 17}" y="${d.y0 + 12}" width="34" height="6" fill="#9c815a" ${ink(1.2)}/>`;
      s += `<rect x="${x - 21}" y="${d.y1 - 12}" width="42" height="12" fill="#d3ba8f" ${ink(1.5)}/><rect x="${x - 17}" y="${d.y1 - 18}" width="34" height="6" fill="#9c815a" ${ink(1.2)}/>`;
      for (let y = d.y0 + 28; y < d.y1 - 24; y += 26) s += `<path d="M${x - 13} ${y} h26" stroke="#856d49" stroke-width="1.4"/>`;
    }
    return { bg: s };
  },
  // varied heaps of gold bullion, jeweled coins, golden urns and iron-bound chests
  treasure(K, d) {
    let s = '';
    for (let x = d.x0 + 28; x < d.x1 - 28; x += K.rr(82, 118)) {
      const w = K.rr(56, 88); const h = K.rr(20, 32);
      // scalloped irregular coin mound
      s += `<path d="M${f1(x - w / 2)} ${d.y} Q${f1(x - w * 0.25)} ${f1(d.y - h * 1.4)} ${f1(x)} ${f1(d.y - h * 1.7)} Q${f1(x + w * 0.25)} ${f1(d.y - h * 1.3)} ${f1(x + w / 2)} ${d.y} Z" fill="#e8b436" ${ink(1.6)}/>`;
      s += `<path d="M${f1(x - w * 0.3)} ${f1(d.y - h * 0.2)} Q${f1(x)} ${f1(d.y - h * 1.25)} ${f1(x + w * 0.3)} ${f1(d.y - h * 0.15)}" fill="none" stroke="#ffd968" stroke-width="3" opacity="0.75"/>`;
      // glinting coins & embedded gems
      for (let i = 0; i < 7; i++) {
        const gx = x + K.rr(-w * 0.34, w * 0.34);
        const gy = d.y - K.rr(4, h * 0.9);
        const gem = K.rnd() < 0.24;
        s += gem
          ? `<polygon points="${f1(gx)},${f1(gy - 4)} ${f1(gx + 3.5)},${f1(gy)} ${f1(gx)},${f1(gy + 4)} ${f1(gx - 3.5)},${f1(gy)}" fill="${K.pick(['#e03e3e', '#2fb878', '#4a98f0'])}" stroke="#fff" stroke-width="0.6"/>`
          : `<circle cx="${f1(gx)}" cy="${f1(gy)}" r="2.8" fill="#fff2a8"/>`;
      }
      if (K.rnd() < 0.65) {
        const cx = x + w / 2 - 12;
        s += `<rect x="${f1(cx)}" y="${d.y - 28}" width="38" height="28" rx="2" fill="#6e3e1c" ${ink(1.6)}/>`;
        s += `<rect x="${f1(cx - 2)}" y="${d.y - 30}" width="42" height="10" rx="3" fill="#8b5126" ${ink(1.5)}/>`;
        s += `<rect x="${f1(cx + 8)}" y="${d.y - 28}" width="4" height="28" fill="#e5b342"/><rect x="${f1(cx + 26)}" y="${d.y - 28}" width="4" height="28" fill="#e5b342"/>`;
        s += `<rect x="${f1(cx + 15)}" y="${d.y - 22}" width="8" height="6" rx="1" fill="#ffe17a" ${ink(1)}/>`;
      } else {
        // tall golden amphora jar
        const ux = x - w / 2 + 12;
        s += `<ellipse cx="${f1(ux)}" cy="${d.y - 16}" rx="9" ry="14" fill="#dfaa34" ${ink(1.4)}/><rect x="${f1(ux - 5)}" y="${d.y - 34}" width="10" height="7" fill="#f7cf60" ${ink(1.2)}/>`;
      }
    }
    return { bg: s };
  },
  // open sea gradient with distant mist and submerged coastal reefs
  sea(K, d) {
    const g = K.id('sea');
    K.defs.push(`<linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a5d7eb"/><stop offset="0.45" stop-color="#5daecc"/><stop offset="1" stop-color="#276e91"/></linearGradient>`);
    let s = `<rect x="${d.x0}" y="${d.y0}" width="${d.x1 - d.x0}" height="${d.y1 - d.y0}" fill="url(#${g})"/>`;
    for (let i = 0; i < 6; i++) {
      const ry = d.y0 + 24 + i * ((d.y1 - d.y0) / 8);
      s += `<path d="M${d.x0} ${f1(ry)} H${d.x1}" stroke="#e3f6ff" stroke-width="${f1(1.5 + (i % 2))}" opacity="${f1(0.32 - i * 0.04)}"/>`;
    }
    return { bg: s };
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
  // multi-tiered cascading waterfall with mossy stone spout, bright aerated ribbons, spray mist & ripples
  waterfall(K, d) {
    const g = K.id('wf');
    const w = d.x1 - d.x0;
    const h = d.y1 - d.y0;
    K.defs.push(`<linearGradient id="${g}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#489dc2"/><stop offset="0.32" stop-color="#85d2e8"/><stop offset="0.55" stop-color="#c6f1fc"/><stop offset="0.82" stop-color="#76c5de"/><stop offset="1" stop-color="#3f8db0"/></linearGradient>`);
    let s = '';
    // mossy rocky spout & spill lip at the top
    s += `<path d="M${d.x0 - 12} ${d.y0 - 6} Q${(d.x0 + d.x1) / 2} ${d.y0 - 14} ${d.x1 + 12} ${d.y0 - 6} L${d.x1 + 6} ${d.y0 + 10} L${d.x0 - 6} ${d.y0 + 10} Z" fill="#5e6156" ${ink(1.8)}/>`;
    s += `<path d="M${d.x0 - 6} ${d.y0 + 2} Q${d.x0 + w * 0.2} ${d.y0 + 16} ${d.x0 + w * 0.1} ${d.y0 + 26}" fill="none" stroke="#4f883c" stroke-width="6" stroke-linecap="round"/>`;
    // slightly flared undulating cascade body
    s += `<path d="M${d.x0 + 2} ${d.y0 + 4} Q${d.x0 - 6} ${d.y0 + h * 0.45} ${d.x0 - 10} ${d.y1} L${d.x1 + 10} ${d.y1} Q${d.x1 + 6} ${d.y0 + h * 0.45} ${d.x1 - 2} ${d.y0 + 4} Z" fill="url(#${g})" opacity="0.9" stroke="#28586e" stroke-width="1.6"/>`;
    // aerated vertical foam ribbons
    for (let x = d.x0 + 5; x < d.x1 - 2; x += 7) {
      const sway = K.rr(-5, 5);
      s += `<path d="M${f1(x)} ${d.y0 + 6} Q${f1(x + sway)} ${f1(d.y0 + h * 0.5)} ${f1(x + sway * 1.4)} ${d.y1 - 4}" fill="none" stroke="${K.rnd() < 0.5 ? '#ffffff' : '#d6f5ff'}" stroke-width="${f1(K.rr(1.3, 3.2))}" opacity="${f1(K.rr(0.45, 0.85))}" stroke-linecap="round"/>`;
    }
    // subtle airy mist sheen across mid-drop (without solid floating rocks!)
    if (h > 200) {
      const my = d.y0 + h * 0.52;
      s += `<ellipse cx="${f1((d.x0 + d.x1) / 2)}" cy="${f1(my)}" rx="${f1(w * 0.48)}" ry="16" fill="#eefaff" opacity="0.22"/>`;
    }
    // turbulent mist & layered splash foam + water rings at the base
    for (let i = 0; i < 16; i++) {
      const fx = K.rr(d.x0 - 28, d.x1 + 28);
      const fy = d.y1 - K.rr(0, 20);
      s += `<circle cx="${f1(fx)}" cy="${f1(fy)}" r="${f1(K.rr(5, 14))}" fill="#f4fcff" opacity="${f1(K.rr(0.55, 0.92))}"/>`;
    }
    s += `<ellipse cx="${f1((d.x0 + d.x1) / 2)}" cy="${f1(d.y1 + 2)}" rx="${f1(w * 0.85)}" ry="7" fill="none" stroke="#e4f9ff" stroke-width="2" opacity="0.7"/>`;
    return { bg: s };
  },
  // stepwell entrance pavilion: carved sandstone facade, recessed cusped arches, chhajja eaves & perforated jali upper gallery
  stepwellPavilion(K, d) {
    const { x0, x1, y, top } = d;
    const cx = (x0 + x1) / 2;
    let s = '';
    for (let k = 0; k < 4; k++) {
      const h = 30 + k * 34;
      s += `<rect x="${x0 - 70 + k * 18}" y="${y - h}" width="40" height="${h}" fill="#d9bc88" ${ink(1.8)}/><rect x="${x0 - 70 + k * 18}" y="${y - h}" width="40" height="6" fill="#eed7a8"/>`;
      s += `<rect x="${x1 + 30 - k * 18}" y="${y - h}" width="40" height="${h}" fill="#d9bc88" ${ink(1.8)}/><rect x="${x1 + 30 - k * 18}" y="${y - h}" width="40" height="6" fill="#eed7a8"/>`;
    }
    s += `<rect x="${x0}" y="${top}" width="${x1 - x0}" height="${y - top}" fill="#e2c48e" ${ink(2.2)}/>`;
    for (let yy = top + 24; yy < y; yy += 24) s += `<path d="M${x0} ${yy} L${x1} ${yy}" stroke="#b3935d" stroke-width="1.5"/>`;
    const arch = (ax, aw, ah, col) => {
      let out = `<path d="M${f1(ax - aw / 2 - 5)} ${y} L${f1(ax - aw / 2 - 5)} ${f1(y - ah * 0.58)} Q${f1(ax - aw / 2 - 5)} ${f1(y - ah - 5)} ${f1(ax)} ${f1(y - ah - 5)} Q${f1(ax + aw / 2 + 5)} ${f1(y - ah - 5)} ${f1(ax + aw / 2 + 5)} ${f1(y - ah * 0.58)} L${f1(ax + aw / 2 + 5)} ${y} Z" fill="#b89864" stroke="#5a432b" stroke-width="1.6"/>`;
      out += `<path d="M${f1(ax - aw / 2)} ${y} L${f1(ax - aw / 2)} ${f1(y - ah * 0.6)} Q${f1(ax - aw / 2)} ${f1(y - ah)} ${f1(ax)} ${f1(y - ah)} Q${f1(ax + aw / 2)} ${f1(y - ah)} ${f1(ax + aw / 2)} ${f1(y - ah * 0.6)} L${f1(ax + aw / 2)} ${y} Z" fill="${col}" ${ink(2)}/>`;
      out += `<path d="M${f1(ax - aw * 0.36)} ${y} L${f1(ax - aw * 0.36)} ${f1(y - ah * 0.55)} Q${f1(ax - aw * 0.36)} ${f1(y - ah * 0.85)} ${f1(ax)} ${f1(y - ah * 0.85)} Q${f1(ax + aw * 0.36)} ${f1(y - ah * 0.85)} ${f1(ax + aw * 0.36)} ${f1(y - ah * 0.55)} L${f1(ax + aw * 0.36)} ${y} Z" fill="#2e2014" opacity="0.68"/>`;
      return out;
    };
    s += arch(cx, 134, 134, '#6e5033');
    for (const dx of [-330, -200, 200, 330]) s += arch(cx + dx, 72, 94, '#785a3c');
    // chhajja eave brackets under parapet & carved upper jali alcoves
    for (let ax = x0 + 60; ax < x1 - 40; ax += 70) {
      if (Math.abs(ax - cx) > 90) {
        s += `<rect x="${ax - 11}" y="${top + 24}" width="22" height="28" rx="9" fill="#5e442b" ${ink(1.4)}/>`;
        s += `<path d="M${ax - 6} ${top + 38} h12 M${ax} ${top + 30} v16" stroke="#c4a672" stroke-width="1.2" opacity="0.7"/>`;
      }
    }
    s += `<rect x="${x0 - 10}" y="${top - 10}" width="${x1 - x0 + 20}" height="12" fill="#f3e0b5" ${ink(1.8)}/>`;
    for (let x = x0; x < x1; x += 22) s += `<rect x="${x}" y="${top - 22}" width="10" height="12" fill="#e2c48e" ${ink(1.2)}/>`;
    for (const tx of [x0 + 20, x1 - 120]) {
      s += `<rect x="${tx}" y="${top - 30}" width="100" height="${y - top + 30}" fill="#e7cb96" ${ink(2)}/>`;
      s += `<path d="M${tx + 28} ${top - 30} Q${tx + 50} ${top - 58} ${tx + 72} ${top - 30} Z" fill="#d9ba82" ${ink(1.8)}/><circle cx="${tx + 50}" cy="${top - 48}" r="4" fill="#d4a342" ${ink(1.2)}/>`;
      s += `<rect x="${tx + 36}" y="${top + 10}" width="28" height="40" rx="12" fill="#5e442b" ${ink(1.5)}/>`;
    }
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
  // carved timber hazard signboard warning of deadly drops/deep water while fitting world aesthetics
  danger(K, d) {
    const y = d.y != null ? d.y : K.floorBelow(d.x, d.probe);
    const t = d.text || 'DANGER';
    const w = 22 + t.length * 10.5;
    let s = `<rect x="${d.x - 4}" y="${y - 72}" width="8" height="74" fill="#59381d" ${ink(1.5)}/>`;
    s += `<path d="M${d.x - 10} ${y + 2} Q${d.x} ${y - 6} ${d.x + 10} ${y + 2} Z" fill="#6f6b5f" ${ink(1.3)}/>`;
    s += `<rect x="${f1(d.x - w / 2)}" y="${y - 99}" width="${w}" height="32" rx="4" fill="#a8281e" ${ink(2.2)}/>`;
    s += `<rect x="${f1(d.x - w / 2 + 3.5)}" y="${y - 95.5}" width="${w - 7}" height="25" rx="2.5" fill="none" stroke="#f7dfb0" stroke-width="1.6"/>`;
    s += `<circle cx="${f1(d.x - w / 2 + 7)}" cy="${y - 83}" r="2" fill="#d9b25a"/><circle cx="${f1(d.x + w / 2 - 7)}" cy="${y - 83}" r="2" fill="#d9b25a"/>`;
    s += `<text x="${d.x}" y="${y - 77}" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="14" letter-spacing="0.6" text-anchor="middle" fill="#fff5de">${t}</text>`;
    return { bg: s };
  },
  abyss(K, d) {
    const g = K.id('ab');
    K.defs.push(`<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" y1="${d.y0}" x2="0" y2="${d.y1}"><stop offset="0" stop-color="#140d09" stop-opacity="0"/><stop offset="0.38" stop-color="#17100b" stop-opacity="0.62"/><stop offset="0.72" stop-color="#0f0906" stop-opacity="0.9"/><stop offset="1" stop-color="#060403" stop-opacity="1"/></linearGradient>`);
    let s = `<rect x="${d.x0}" y="${d.y0}" width="${d.x1 - d.x0}" height="${d.y1 - d.y0 + 60}" fill="url(#${g})"/>`;
    const mw = d.x1 - d.x0;
    const my = d.y0 + (d.y1 - d.y0) * 0.42;
    s += `<ellipse cx="${f1(d.x0 + mw * 0.35)}" cy="${f1(my)}" rx="${f1(mw * 0.4)}" ry="18" fill="#cde0e8" opacity="0.09"/>`;
    s += `<ellipse cx="${f1(d.x0 + mw * 0.65)}" cy="${f1(my + 45)}" rx="${f1(mw * 0.36)}" ry="15" fill="#cde0e8" opacity="0.07"/>`;
    return { bg: s };
  },
  merlons(K, d) {
    let s = '';
    for (let x = d.x0 + 4; x + 14 <= d.x1; x += 24) {
      if (d.skip && x + 14 > d.skip[0] && x < d.skip[1]) continue;
      s += `<path d="M${x} ${d.y} L${x} ${d.y - 12} Q${x + 7} ${d.y - 20} ${x + 14} ${d.y - 12} L${x + 14} ${d.y}" fill="#dba865" ${ink()}/>`;
    }
    return { fg: s };
  },
  // carved chhatri pavilion columns, cusped brackets & brass kalash finial spire
  pavilion(K, d) {
    const n = d.x1 - d.x0 > 110 ? 4 : 3;
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = d.x0 + 8 + (i * (d.x1 - d.x0 - 16)) / (n - 1);
      s += `<rect x="${f1(x - 5)}" y="${d.top}" width="10" height="${d.y - d.top}" fill="#e6d2a8" ${ink(1.8)}/>`;
      s += `<rect x="${f1(x - 8)}" y="${d.top}" width="16" height="6" fill="#c9a66d" ${ink(1.4)}/><rect x="${f1(x - 8)}" y="${d.y - 6}" width="16" height="6" fill="#c9a66d" ${ink(1.4)}/>`;
    }
    for (let i = 0; i < n - 1; i++) {
      const xa = d.x0 + 13 + (i * (d.x1 - d.x0 - 16)) / (n - 1);
      const xb = d.x0 + 3 + ((i + 1) * (d.x1 - d.x0 - 16)) / (n - 1);
      const xm = (xa + xb) / 2;
      s += `<path d="M${f1(xa)} ${d.top + 18} Q${f1((xa + xm) / 2)} ${d.top + 4} ${f1(xm)} ${d.top + 6} Q${f1((xm + xb) / 2)} ${d.top + 4} ${f1(xb)} ${d.top + 18}" fill="none" stroke="#c9a66d" stroke-width="3.2"/>`;
    }
    const cx = (d.x0 + d.x1) / 2;
    const domeTop = d.top - 12 - (d.x1 - d.x0) * 0.43;
    s += `<path d="M${cx - 8} ${f1(domeTop + 4)} Q${cx} ${f1(domeTop - 6)} ${cx + 8} ${f1(domeTop + 4)} Z" fill="#d9a840" ${ink(1.3)}/>`;
    s += `<path d="M${cx} ${f1(domeTop - 24)} L${cx} ${f1(domeTop + 2)}" stroke="#9d6d18" stroke-width="3.2"/><circle cx="${cx}" cy="${f1(domeTop - 10)}" r="5" fill="#f0c456" ${ink(1.4)}/><circle cx="${cx}" cy="${f1(domeTop - 18)}" r="2.8" fill="#ffe488" ${ink(1)}/>`;
    return { fg: s };
  },
  // pillars and scalloped cusped arches across an open hall with carved corbels
  arcade(K, d) {
    let s = '';
    const n = d.n;
    const w = (d.x1 - d.x0) / n;
    for (let i = 0; i <= n; i++) {
      const x = d.x0 + i * w;
      s += `<rect x="${f1(x - 7)}" y="${d.top}" width="14" height="${d.y - d.top}" fill="#e2b877" ${ink(1.8)}/>`;
      s += `<rect x="${f1(x - 4)}" y="${d.top + 8}" width="5" height="${d.y - d.top - 16}" fill="#f3d69c" opacity="0.55"/>`;
      s += `<rect x="${f1(x - 11)}" y="${d.y - 8}" width="22" height="8" fill="#c08a4a" ${ink(1.4)}/><rect x="${f1(x - 11)}" y="${d.top}" width="22" height="8" fill="#c08a4a" ${ink(1.4)}/>`;
    }
    for (let i = 0; i < n; i++) {
      const a = d.x0 + i * w + 7;
      const b = a + w - 14;
      const m = (a + b) / 2;
      s += `<path d="M${f1(a)} ${d.top + 32} Q${f1(a)} ${d.top + 8} ${f1(m - 12)} ${d.top + 12} Q${f1(m)} ${d.top - 3} ${f1(m + 12)} ${d.top + 12} Q${f1(b)} ${d.top + 8} ${f1(b)} ${d.top + 32} L${f1(b)} ${d.top + 7} L${f1(a)} ${d.top + 7} Z" fill="#dba865" ${ink(1.6)}/>`;
      s += `<circle cx="${f1(m)}" cy="${d.top + 7}" r="3" fill="#fff0c4" opacity="0.7"/>`;
    }
    return { fg: s };
  },
  // balcony jharokha window frame with dome canopy, stone corbels & fretted jali screen
  jharokha(K, d) {
    const w = d.x1 - d.x0;
    const px = d.side < 0 ? d.x0 - 10 : d.x0;
    const pw = w + 10;
    let s = '';
    for (let x = px + 6; x < px + pw - 2; x += 8) {
      s += `<path d="M${f1(x)} ${d.y0 + 4} V${d.y1}" stroke="#a8763e" stroke-width="1.4" opacity="0.55"/>`;
    }
    s += `<path d="M${f1(px - 8)} ${d.y0 - 2} Q${f1(px + pw / 2)} ${d.y0 - 26} ${f1(px + pw + 8)} ${d.y0 - 2} Z" fill="#c9893f" ${ink(1.8)}/>`;
    s += `<circle cx="${f1(px + pw / 2)}" cy="${d.y0 - 22}" r="3" fill="#f2c45a" ${ink(1.2)}/>`;
    s += `<rect x="${f1(px - 6)}" y="${d.y0 - 4}" width="${f1(pw + 12)}" height="6" fill="#e9c58a" ${ink(1.6)}/>`;
    s += `<rect x="${f1(px - 4)}" y="${d.y1}" width="${f1(pw + 8)}" height="7" fill="#e9c58a" ${ink(1.6)}/>`;
    for (const t of [0.15, 0.85]) s += `<path d="M${f1(px + pw * t - 5)} ${d.y1 + 7} L${f1(px + pw * t + 5)} ${d.y1 + 7} L${f1(px + pw * t)} ${d.y1 + 22} Z" fill="#c9893f" ${ink(1.4)}/>`;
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
    return { bg: `<circle cx="${d.x}" cy="${d.y}" r="76" fill="url(#${g})"/><path d="M${d.x - 3} ${d.y + 22} L${d.x + 3} ${d.y + 22} L${d.x + 5} ${d.y} L${d.x - 5} ${d.y} Z" fill="#5a3a20" ${ink(1.4)}/><rect x="${d.x - 7}" y="${d.y - 2}" width="14" height="5" fill="#3a2a1a"/><path d="M${d.x - 5} ${d.y - 2} Q${d.x - 8} ${d.y - 14} ${d.x} ${d.y - 22} Q${d.x + 8} ${d.y - 14} ${d.x + 5} ${d.y - 2} Z" fill="#ff9d2e"/><path d="M${d.x - 2.5} ${d.y - 2} Q${d.x} ${d.y - 12} ${d.x + 2.5} ${d.y - 2} Z" fill="#fff2a6"/>` };
  },
  lamp(K, d) {
    const g = glowDef(K, '#ffd58a');
    return { bg: `<circle cx="${d.x}" cy="${d.y + 30}" r="68" fill="url(#${g})"/><path d="M${d.x} ${d.y} L${d.x} ${d.y + 12}" stroke="${INK}" stroke-width="1.8"/><path d="M${d.x - 9} ${d.y + 13} L${d.x} ${d.y + 8} L${d.x + 9} ${d.y + 13} Z" fill="#4f3b26" ${ink(1.2)}/><path d="M${d.x - 7} ${d.y + 14} L${d.x + 7} ${d.y + 14} L${d.x + 5} ${d.y + 29} L${d.x - 5} ${d.y + 29} Z" fill="#ffd885" ${ink(1.6)}/><path d="M${d.x} ${d.y + 14} V${d.y + 29}" stroke="#4f3b26" stroke-width="1.2"/>` };
  },
  lantern(K, d) {
    const y = K.ceilAbove(d.x, d.y);
    const g = glowDef(K, '#ffcf7a');
    return { bg: `<circle cx="${d.x}" cy="${y + 34}" r="60" fill="url(#${g})"/><path d="M${d.x} ${y} L${d.x} ${y + 16}" stroke="${INK}" stroke-width="1.8"/><path d="M${d.x - 8} ${y + 18} Q${d.x} ${y + 12} ${d.x + 8} ${y + 18} Z" fill="#4f3b26" ${ink(1.2)}/><rect x="${d.x - 6}" y="${y + 18}" width="12" height="17" rx="3" fill="#ffd580" ${ink(1.6)}/><path d="M${d.x} ${y + 18} V${y + 35}" stroke="#4f3b26" stroke-width="1.1"/>` };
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
    const cols = kind === 'mango' ? ['#3e7738', '#529346', '#33612c'] : kind === 'neem' ? ['#589044', '#70a854', '#487936'] : ['#788c44', '#8ea354', '#637336'];
    let s = `<path d="M${f1(d.x - 16 * s0)} ${base + 4} Q${f1(d.x - 7 * s0)} ${f1(base - h * 0.3)} ${f1(d.x - 8 * s0)} ${f1(base - h * 0.8)} L${f1(d.x + 8 * s0)} ${f1(base - h * 0.8)} Q${f1(d.x + 7 * s0)} ${f1(base - h * 0.3)} ${f1(d.x + 17 * s0)} ${base + 4} Z" fill="#6b4a30" ${ink(2)}/>`;
    s += `<path d="M${f1(d.x - 3 * s0)} ${base} Q${f1(d.x - 2 * s0)} ${f1(base - h * 0.45)} ${f1(d.x - 3 * s0)} ${f1(base - h * 0.72)}" fill="none" stroke="#8f6a4a" stroke-width="${f1(3 * s0)}" stroke-linecap="round" opacity="0.65"/>`;
    s += `<path d="M${d.x} ${f1(base - h * 0.56)} L${f1(d.x - 42 * s0)} ${f1(base - h * 0.94)} M${d.x} ${f1(base - h * 0.62)} L${f1(d.x + 44 * s0)} ${f1(base - h)}" stroke="#5c3e26" stroke-width="${f1(7 * s0)}" stroke-linecap="round"/>`;
    s += foliage(K, d.x, base - h * 1.02, 95 * s0, 52 * s0, cols, 16);
    return { [d.layer || 'bg']: s };
  },
  neem(K, d) { return PROPS.tree(K, { ...d, kind: 'neem', s: (d.s || 1) * 1.15 }); },
  palm(K, d) {
    const base = K.floorBelow(d.x, d.probe);
    let s = `<path d="M${d.x - 7} ${base + 4} Q${d.x + 9} ${base - 110} ${d.x + 3} ${base - 220} L${d.x + 13} ${base - 220} Q${d.x + 19} ${base - 110} ${d.x + 7} ${base + 4} Z" fill="#7d5a3c" ${ink(1.8)}/>`;
    for (let y = base - 20; y > base - 210; y -= 16) s += `<path d="M${d.x + 2} ${y} h10" stroke="#593c23" stroke-width="1.6" opacity="0.7"/>`;
    const tx = d.x + 8; const ty = base - 222;
    for (const dx of [-6, 4, -1]) s += `<circle cx="${tx + dx}" cy="${ty + 8}" r="4.5" fill="#5e4320" ${ink(1.1)}/>`;
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI + (i / 8) * Math.PI;
      const l = i % 2 ? 74 : 64;
      const mx = tx + Math.cos(a) * l * 0.5;
      const my = ty + Math.sin(a) * l * 0.5 - 12;
      const ex = tx + Math.cos(a) * l;
      const ey = ty + Math.sin(a) * l * 0.4 + 28;
      s += `<path d="M${tx} ${ty} Q${f1(mx)} ${f1(my)} ${f1(ex)} ${f1(ey)}" fill="none" stroke="${i % 2 ? '#45722b' : '#588a38'}" stroke-width="7.5" stroke-linecap="round"/>`;
      s += `<path d="M${tx} ${ty} Q${f1(mx)} ${f1(my - 3)} ${f1(ex)} ${f1(ey)}" fill="none" stroke="#78ab4e" stroke-width="2" stroke-linecap="round" opacity="0.65"/>`;
    }
    return { bg: s };
  },
  shrubs(K, d) {
    let s = '';
    for (let x = d.x0 + K.rr(20, 80); x < d.x1; x += K.rr(90, 210)) {
      const y = K.floorBelow(x | 0, 0);
      if (y > 3000 || K.solid(x, y - 20) || (K.natural && !K.natural(x, y + 4))) continue;
      let open = true;
      for (let yy = y - 6; yy > 0; yy -= 10) if (K.solid(x, yy)) { open = false; break; }
      if (!open) continue;
      s += foliage(K, x, y - 9, 24, 13, ['#788940', '#90a350', '#627232'], 6);
      if (K.rnd() < 0.45) {
        const fc = K.pick(['#f5d24c', '#ee724e', '#fff0b8']);
        for (let f = 0; f < 3; f++) s += `<circle cx="${f1(x + K.rr(-14, 14))}" cy="${f1(y - K.rr(8, 17))}" r="2.2" fill="${fc}"/>`;
      }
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
    const [deep, mid, top, rip] = d.murky
      ? ['#4b482e', '#635f3f', '#8e8859', '#aba674']
      : ['#1f575d', '#2e747a', '#6eb8b0', '#96dcd4'];
    const dh = d.h || 400;
    const wg = K.id('wt');
    K.defs.push(`<linearGradient id="${wg}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mid}" stop-opacity="0.76"/><stop offset="0.45" stop-color="${deep}" stop-opacity="0.9"/><stop offset="1" stop-color="${shade(deep, -0.35)}" stop-opacity="0.96"/></linearGradient>`);
    let s = `<rect x="${d.x0 - 2}" y="${d.y}" width="${d.x1 - d.x0 + 4}" height="${dh}" fill="url(#${wg})"/>`;
    s += `<rect x="${d.x0 - 2}" y="${d.y}" width="${d.x1 - d.x0 + 4}" height="8" fill="${top}" opacity="0.82"/>`;
    s += `<path d="M${d.x0} ${d.y + 1.5} L${d.x1} ${d.y + 1.5}" stroke="#eafcf9" stroke-width="2.4" opacity="0.78"/>`;
    for (let i = 0; i < (d.x1 - d.x0) / 26; i++) {
      const x = K.rr(d.x0 + 4, Math.max(d.x0 + 6, d.x1 - 60));
      const y = d.y + K.rr(Math.min(14, dh / 3), Math.min(130, dh - 8));
      s += `<path d="M${f1(x)} ${f1(y)} q14 -5 28 0 q14 5 28 0" fill="none" stroke="${rip}" stroke-width="2.2" stroke-linecap="round" opacity="0.62"/>`;
    }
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
      s += `<path d="M${d.x + dx - r + 2} ${yy - r} h${r * 2 - 4}" stroke="#f0d5a8" stroke-width="1.3" opacity="0.65"/>`;
    }
    return { fg: s };
  },
  banyanCanopy(K, d) {
    const cx = (d.x0 + d.x1) / 2; const cy = (d.y0 + d.y1) / 2;
    let s = '';
    // structural inner boughs bridging toward high canopy & lookout perch
    s += `<path d="M${f1(cx - 110)} ${d.y1 - 20} Q${f1(cx - 40)} ${f1(cy + 20)} ${f1(cx + 20)} ${d.y0 + 90} M${f1(cx + 90)} ${d.y1 - 20} Q${f1(cx + 30)} ${f1(cy)} ${f1(cx - 30)} ${d.y0 + 100}" fill="none" stroke="#5d422a" stroke-width="18" stroke-linecap="round"/>`;
    s += foliage(K, cx, cy, (d.x1 - d.x0) / 2, (d.y1 - d.y0) / 2, ['#3a6f32', '#4c8942', '#325d2b', '#5a9b4e'], 46);
    let fg = '';
    // If jungle tall lookout perch sits inside top of canopy (y=420..432), frame it cleanly with knee-brace struts
    if (d.y0 < 400 && d.x0 < 1000 && d.x1 > 1100) {
      fg += `<path d="M1018 468 L1042 432 M1122 468 L1098 432" stroke="#5c3a1e" stroke-width="7" stroke-linecap="round"/>`;
      s += `<path d="M1006 420 V394 M1134 420 V394 M1004 398 H1136" stroke="#6b4423" stroke-width="4" stroke-linecap="round"/>`;
    }
    return { bg: s, fg };
  },
  roots(K, d) {
    let s = '';
    for (const [a, b, ya, yb] of d.branches) {
      for (let x = Math.min(a, b) + 18; x < Math.max(a, b) - 18; x += K.rr(18, 32)) {
        const t = (x - a) / (b - a);
        const y = ya + (yb - ya) * t + 10;
        const g = K.floorBelow(x | 0, y + 20);
        const grounded = g < 3000 && (g - y) < 480 && K.rnd() < 0.85;
        const len = grounded ? g - y : K.rr(28, 56);
        const mx = x + K.rr(-7, 7);
        const ex = x + K.rr(-4, 4);
        const col = K.pick(['#76563b', '#876548', '#654830']);
        s += `<path d="M${f1(x)} ${f1(y)} Q${f1(mx)} ${f1(y + len / 2)} ${f1(ex)} ${f1(y + len)}" fill="none" stroke="${col}" stroke-width="${f1(grounded ? K.rr(2.2, 4.2) : 1.5)}" stroke-linecap="round" opacity="${grounded ? 1 : 0.72}"/>`;
        if (grounded && K.rnd() < 0.55) {
          s += `<path d="M${f1(ex - 7)} ${g + 2} Q${f1(ex)} ${g - 5} ${f1(ex + 7)} ${g + 2}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round"/>`;
        }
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
    let s = `<rect x="${d.x0 - 6}" y="${d.y - 6}" width="${d.x1 - d.x0 + 12}" height="10" rx="2" fill="#e4cea0" ${ink(1.5)}/>`;
    s += `<path d="M${d.x0 + 10} ${d.y} L${d.x0 + 14} ${d.y - 90} M${d.x1 - 10} ${d.y} L${d.x1 - 14} ${d.y - 90}" stroke="#7a4a26" stroke-width="7"/>`;
    s += `<path d="M${d.x0 + 4} ${d.y - 88} L${d.x1 - 4} ${d.y - 88}" stroke="#7a4a26" stroke-width="7"/><circle cx="${m}" cy="${d.y - 80}" r="10" fill="#4f321b" ${ink(1.4)}/><circle cx="${m}" cy="${d.y - 80}" r="4" fill="#c9a878"/>`;
    s += `<path d="M${m} ${d.y - 72} L${m} ${d.y - 30}" stroke="#b89460" stroke-width="2.2"/><path d="M${m - 9} ${d.y - 30} h18 l-3 16 h-12 Z" fill="#8b7b6a" ${ink(1.4)}/>`;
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
      s += `<rect x="${f1(x - 7)}" y="${d.y}" width="14" height="${f1(g - d.y)}" fill="#b8b1a2" ${ink(1.8)}/>`;
      s += `<rect x="${f1(x - 4)}" y="${d.y}" width="4" height="${f1(g - d.y)}" fill="#d8d1c2" opacity="0.5"/>`;
    }
    for (let y = d.y + 70; y < ground - 20; y += 90) {
      s += `<path d="M${d.x0 + 10} ${y} L${d.x1 - 10} ${y}" stroke="#b8b1a2" stroke-width="8"/><path d="M${d.x0 + 10} ${y} L${d.x1 - 10} ${y}" stroke="${INK}" stroke-width="1.2" opacity="0.5"/>`;
      const yn = Math.min(y + 90, ground - 10);
      s += `<path d="M${f1(legs[0])} ${y} L${f1(legs[1])} ${yn} M${f1(legs[1])} ${y} L${f1(legs[0])} ${yn} M${f1(legs[2])} ${y} L${f1(legs[3])} ${yn} M${f1(legs[3])} ${y} L${f1(legs[2])} ${yn}" stroke="#8d877a" stroke-width="2.6" opacity="0.65"/>`;
    }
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
