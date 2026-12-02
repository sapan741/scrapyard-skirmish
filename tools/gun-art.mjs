// Original mythic weapon art (side view, facing +x): Gulel, bows, Agni Baan, Agni Shwas, Chakra, Trishul, Gada.
const O = '#16181d';
const line = `stroke="${O}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const thin = `stroke="${O}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const rect = (x, y, w, h, fill, r = 2, s = line) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${s}/>`;
const path = (d, fill, s = line) => `<path d="${d}" fill="${fill}" ${s}/>`;
const circ = (cx, cy, r, fill, s = line) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${s}/>`;
const ln = (d, col, w = 2.2) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

const W = { base: '#9e6232', hi: '#c98a50', lo: '#683b18' };
const G = { base: '#e8a828', hi: '#ffe270', lo: '#9e680c' };
const S = { base: '#8e98a4', hi: '#d6dee6', lo: '#525b66' };
const F = { base: '#d94828', hi: '#ff9a3c', lo: '#8c2210' };

function bowSvg({ w, h, grip, limb, trim, stringCol = '#efe4c8', arrowCol = S.hi, flame = false, heavy = false }) {
  const [gx, gy] = grip;
  const topY = 8;
  const botY = h - 8;
  const tipX = gx + (heavy ? 18 : 14);
  const bowX = gx + (heavy ? 36 : 30);
  const strX = gx - (heavy ? 36 : 30);
  const tipLen = w - 8;
  return [
    // Bowstring pulled slightly back
    ln(`M${tipX} ${topY} L${strX} ${gy} L${tipX} ${botY}`, stringCol, 2.2),
    // Bow limbs
    path(`M${tipX} ${topY} Q${bowX + 18} ${gy * 0.45} ${gx + 10} ${gy - 12} L${gx + 10} ${gy + 12} Q${bowX + 18} ${h - gy * 0.45} ${tipX} ${botY} Q${bowX + 6} ${h - gy * 0.45} ${gx + 2} ${gy + 12} L${gx + 2} ${gy - 12} Q${bowX + 6} ${gy * 0.45} ${tipX} ${topY} Z`, limb),
    // Gold grip & limb caps
    rect(gx - 2, gy - 14, 14, 28, trim, 3),
    circ(tipX, topY, 4, trim, thin),
    circ(tipX, botY, 4, trim, thin),
    // Nocked arrow
    ln(`M${strX} ${gy} L${tipLen - 12} ${gy}`, '#c68a4a', heavy ? 4.2 : 3.2),
    // Feathers
    path(`M${strX + 4} ${gy} L${strX - 6} ${gy - 7} L${strX + 14} ${gy - 2} Z`, flame ? '#ff5a2a' : '#d84232', thin),
    path(`M${strX + 4} ${gy} L${strX - 6} ${gy + 7} L${strX + 14} ${gy + 2} Z`, flame ? '#ffaa32' : '#f2c14e', thin),
    // Arrowhead
    flame
      ? path(`M${tipLen - 20} ${gy - 9} Q${tipLen - 4} ${gy - 12} ${tipLen} ${gy} Q${tipLen - 4} ${gy + 12} ${tipLen - 20} ${gy + 9} Q${tipLen - 12} ${gy} ${tipLen - 20} ${gy - 9} Z`, F.base) +
        path(`M${tipLen - 14} ${gy - 4} Q${tipLen - 5} ${gy - 5} ${tipLen - 2} ${gy} Q${tipLen - 5} ${gy + 5} ${tipLen - 14} ${gy + 4} Z`, '#ffe478', 'stroke="none"')
      : path(`M${tipLen - 16} ${gy - 7} L${tipLen} ${gy} L${tipLen - 16} ${gy + 7} L${tipLen - 12} ${gy} Z`, arrowCol),
  ].join('');
}

export const GUNS = {
  // Gulel (wooden sling)
  pistol: {
    w: 112, h: 74, grip: [30, 44],
    svg: () => [
      // Elastic band + pouch
      ln('M56 14 L22 30 L56 40', '#5a361a', 3.5),
      rect(14, 24, 14, 12, '#3a2210', 3, thin),
      circ(25, 30, 5.5, '#7c828a', thin),
      // Y-shaped wooden sling frame
      path('M24 68 L28 42 Q30 34 44 26 L56 10 L64 14 L50 32 L64 38 L56 44 L40 40 L34 68 Z', W.base),
      ln('M30 62 L33 44', W.hi, 2.2),
      rect(24, 48, 12, 14, '#c84230', 2, thin),
    ].join(''),
  },
  // Baan Varsha (rapid short bow)
  smg: {
    w: 168, h: 96, grip: [66, 48],
    svg: () => bowSvg({ w: 168, h: 96, grip: [66, 48], limb: '#b87638', trim: G.base }),
  },
  // Dhanush (war bow)
  assault: {
    w: 204, h: 112, grip: [80, 56],
    svg: () => bowSvg({ w: 204, h: 112, grip: [80, 56], limb: W.base, trim: G.hi }),
  },
  // Vajra Dhanush (heavy iron-gold bow)
  akm: {
    w: 216, h: 116, grip: [84, 58],
    svg: () => bowSvg({ w: 216, h: 116, grip: [84, 58], limb: '#4b5664', trim: G.base, arrowCol: '#ffd966', heavy: true }),
  },
  // Shila Varsha (stone-burst heavy staff sling)
  shotgun: {
    w: 224, h: 86, grip: [72, 46],
    svg: () => [
      path('M8 40 L170 32 L176 48 L8 52 Z', W.base),
      ln('M16 42 L164 36', W.hi, 3),
      rect(64, 34, 18, 18, G.base, 2),
      path('M166 26 L204 16 L208 24 L174 36 Z', W.lo),
      path('M166 48 L204 58 L208 50 L174 40 Z', W.lo),
      // Clustered stones ready to burst
      circ(198, 30, 6.5, '#7e8690', thin),
      circ(208, 38, 7, '#646c76', thin),
      circ(196, 46, 6, '#9098a2', thin),
      circ(214, 30, 5, '#a2aab4', thin),
    ].join(''),
  },
  // Maha Dhanush (tall great bow)
  sniper: {
    w: 248, h: 136, grip: [92, 68],
    svg: () => [
      bowSvg({ w: 248, h: 136, grip: [92, 68], limb: '#8e3824', trim: G.hi, arrowCol: '#ffe88a', heavy: true }),
      // Sight ring on the great bow
      circ(120, 48, 8, 'none', `stroke="${G.hi}" stroke-width="2.6"`),
      circ(120, 48, 2.2, '#7fd8ff', 'stroke="none"'),
    ].join(''),
  },
  // Agni Baan (fire arrow bow)
  rocket: {
    w: 236, h: 120, grip: [86, 60],
    svg: () => bowSvg({ w: 236, h: 120, grip: [86, 60], limb: '#b03422', trim: G.hi, flame: true, heavy: true }),
  },
  // Agni Shwas (clay fire-pot held in front)
  flamer: {
    w: 196, h: 92, grip: [54, 48],
    svg: () => [
      // Wooden handle & brace
      path('M8 44 L132 38 L132 52 L8 56 Z', W.base),
      rect(46, 40, 18, 20, G.base, 2),
      // Terracotta fire kalash at the front
      path('M124 26 Q148 16 170 28 Q182 44 170 62 Q148 74 124 64 Q112 44 124 26 Z', '#b8562e'),
      path('M130 30 Q148 24 164 32', 'none', `stroke="#e07c4e" stroke-width="3" stroke-linecap="round"`),
      rect(166, 32, 14, 26, '#8c3b1c', 3),
      // Flame tongue emerging from pot mouth
      path('M178 34 Q194 38 192 45 Q194 52 178 56 Z', F.hi, thin),
      path('M178 39 Q187 43 186 45 Q187 48 178 51 Z', '#fff0a0', 'stroke="none"'),
    ].join(''),
  },
  // Divya Astra (celestial lightning bow)
  rail: {
    w: 224, h: 112, grip: [86, 56],
    svg: () => bowSvg({ w: 224, h: 112, grip: [86, 56], limb: '#2e6f96', trim: '#ffd25a', stringCol: '#9ff2ff', arrowCol: '#bff8ff', heavy: true }),
  },
  // Chakra (spinning golden disc)
  chakra: {
    w: 92, h: 92, grip: [46, 46],
    svg: () => {
      const cx = 46;
      const cy = 46;
      const teeth = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const a1 = a + 0.14;
        const a2 = a + 0.26;
        teeth.push(`L${(cx + Math.cos(a1) * 40).toFixed(1)} ${(cy + Math.sin(a1) * 40).toFixed(1)} L${(cx + Math.cos(a2) * 33).toFixed(1)} ${(cy + Math.sin(a2) * 33).toFixed(1)}`);
      }
      return [
        path(`M${cx + 33} ${cy} ${teeth.join(' ')} Z`, G.hi),
        circ(cx, cy, 27, G.base),
        circ(cx, cy, 14, '#182028', thin),
        ln(`M${cx - 14} ${cy} L${cx + 14} ${cy} M${cx} ${cy - 14} L${cx} ${cy + 14}`, G.hi, 3),
        circ(cx, cy, 5, '#ffe898', thin),
      ].join('');
    },
  },
  // Trishul (thrown trident)
  trishul: {
    w: 248, h: 76, grip: [84, 38],
    svg: () => [
      // Shaft
      rect(8, 34, 178, 8, W.base, 3),
      ln('M14 36.5 L180 36.5', W.hi, 2),
      // Cloth tie & damaru band
      rect(158, 28, 16, 20, '#c83428', 2),
      rect(76, 31, 18, 14, G.base, 2),
      // Three trident prongs
      path('M182 38 L244 38 L224 31 L224 45 L244 38 Z', S.hi),
      path('M184 36 Q198 14 226 12 Q212 22 198 34 Z', S.base),
      path('M184 40 Q198 62 226 64 Q212 54 198 42 Z', S.base),
      rect(180, 30, 10, 16, G.hi, 2),
    ].join(''),
  },
  // Gada (golden mace for melee)
  gada: {
    w: 156, h: 82, grip: [34, 41],
    svg: () => [
      // Wrapped handle & pommel
      circ(14, 41, 9, G.base),
      rect(20, 35, 76, 12, G.lo, 2),
      rect(26, 34, 24, 14, '#c83428', 2, thin),
      rect(84, 28, 14, 26, G.hi, 3),
      // Heavy ribbed golden mace head
      circ(124, 41, 28, G.base),
      path('M106 20 Q124 12 142 20 Q136 41 142 62 Q124 70 106 62 Q112 41 106 20 Z', G.hi, thin),
      ln('M124 14 L124 68', G.lo, 2.2),
      circ(150, 41, 5, G.hi, thin),
    ].join(''),
  },
};

export const svgOf = (key) => {
  const g = GUNS[key];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${g.w + 8} ${g.h + 8}" width="${g.w + 8}" height="${g.h + 8}">${g.svg()}</svg>`;
};
