// Realistic carbine (M4 pattern), matte black, side view, muzzle right.
const O = '#07080a';
const L = (w = 2.6) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const f = (x, y, w, h, fill, rx = 1, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const c = (x, y, rad, fill, s = L(1.8)) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${s}/>`;

export const W = 308;
export const H = 124;
export const GRIP = [104, 66];

export function carbine(t = 'c') {
  const g = (id, a, b, cc) => `<linearGradient id="${t}${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.4" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
  const u = (id) => `url(#${t}${id})`;
  const HI = '#4a505a';
  const MID = '#262a30';
  const LO = '#121418';
  return `
  <defs>
    ${g('m', '#454b55', '#262a30', '#131519')}
    ${g('p', '#3a3e45', '#1f2226', '#101214')}
    ${g('mag', '#6f747d', '#4a4f58', '#2c3036')}
    <linearGradient id="${t}hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3f47"/><stop offset="0.5" stop-color="#1e2125"/><stop offset="1" stop-color="#2a2e34"/></linearGradient>
  </defs>

  <!-- collapsible stock -->
  ${r(40, 39, 42, 10, u('m'), 3)}
  ${f(44, 41, 34, 2, HI)}
  ${p('M4 30 Q4 26 9 26 L56 30 Q60 31 60 35 L60 52 Q60 56 56 57 L26 66 L14 80 Q11 84 7 82 L4 80 Z', u('p'))}
  ${f(6, 30, 6, 48, LO, 2)}
  ${p('M7 33 v44', 'none', `stroke="${HI}" stroke-width="1.5"`)}
  ${[0, 1, 2, 3, 4].map((i) => r(18 + i * 7, 36, 4, 15 - i * 0.6, LO, 1.5, L(1.2))).join('')}
  ${p('M14 30 L54 33', 'none', `stroke="${HI}" stroke-width="1.6"`)}
  ${p('M30 62 l10 6 l8 -2 l-6 -6', '#1a1c20', L(1.8))}
  ${c(16, 80, 3, 'none', L(1.6))}

  <!-- magazine (straight, slight curve) -->
  ${p('M127 64 L151 64 L158 116 Q158 120 154 120 L136 122 Q132 122 132 118 Z', u('mag'))}
  ${p('M131 68 L137 68 L142 116 L137 117 Z', '#80858e', 'stroke="none" opacity="0.55"')}
  ${[78, 90, 102].map((y) => p(`M${129 + (y - 64) * 0.1} ${y} L${152 + (y - 64) * 0.12} ${y - 1}`, 'none', `stroke="#2a2e34" stroke-width="1.6"`)).join('')}
  ${p('M132 118 L158 115', 'none', L(3.2))}

  <!-- pistol grip (A2 style, raked back) -->
  ${p('M96 60 L118 60 L111 104 Q110 110 104 110 L94 110 Q88 109 89 103 L93 74 Q90 72 92 68 Z', u('p'))}
  ${p('M93 76 q-4 2 -2 7', 'none', L(1.8))}
  ${[84, 90, 96, 102].map((y) => f(95 - (y - 84) * 0.12, y, 13, 1.6, '#0f1013')).join('')}
  ${p('M97 64 L113 64', 'none', `stroke="${HI}" stroke-width="1.6"`)}

  <!-- trigger guard and trigger -->
  ${p('M116 64 L134 64 L134 70 Q134 76 128 76 L114 76', 'none', L(2.6))}
  ${p('M121 64 q5 3 3 9', 'none', L(2.4))}

  <!-- lower receiver with magwell -->
  ${p('M80 48 L156 48 L156 66 L148 66 L148 72 L126 72 L126 66 L80 66 Q76 66 76 61 L76 53 Q76 48 80 48 Z', u('m'))}
  ${f(82, 50, 70, 2, HI)}
  ${c(88, 58, 2.2, MID)}${c(118, 56, 2, MID)}${c(146, 56, 2, MID)}
  ${r(96, 53, 10, 4, '#1a1c20', 1, L(1.2))}

  <!-- upper receiver -->
  ${p('M76 34 L166 34 L166 50 L76 50 Z', u('m'))}
  ${f(80, 36, 84, 2.4, HI)}
  ${r(112, 39, 26, 8, '#0b0c0e', 1.5, L(1.6))}
  ${[116, 121, 126, 131].map((x) => f(x, 41, 2, 4, '#3b4048')).join('')}
  ${c(150, 46, 4, '#2c3036')}
  ${c(150, 46, 1.6, HI, 'stroke="none"')}
  ${r(70, 36, 10, 6, '#1b1e22', 1.5, L(1.6))}

  <!-- carry handle with rear sight -->
  ${p('M86 34 L90 18 Q91 14 95 14 L150 14 Q154 14 155 18 L157 34 L147 34 L145 24 L100 24 L97 34 Z', u('m'))}
  ${f(94, 16, 56, 2, HI)}
  ${r(88, 6, 12, 10, '#1b1e22', 2, L(1.8))}
  ${c(94, 11, 2, '#0b0c0e', L(1.2))}
  ${[110, 122, 134].map((x) => f(x, 16, 1.6, 6, '#0f1114')).join('')}

  <!-- barrel -->
  ${r(214, 41, 82, 6, u('m'), 2)}
  ${f(218, 42, 74, 1.4, HI)}

  <!-- round ribbed handguard with delta ring -->
  ${r(164, 30, 8, 24, '#1b1e22', 2)}
  ${r(170, 28, 58, 28, u('hg'), 12)}
  ${[0, 1, 2, 3, 4, 5].map((i) => r(176 + i * 8.6, 32, 5, 9, '#0d0e11', 2.4, L(1))).join('')}
  ${[0, 1, 2, 3, 4, 5].map((i) => r(176 + i * 8.6, 44, 5, 9, '#0d0e11', 2.4, L(1))).join('')}
  ${f(176, 29.5, 46, 1.8, '#4f5560')}
  ${r(226, 33, 6, 18, '#1b1e22', 2)}

  <!-- A-frame front sight on the gas block -->
  <path d="M236 48 L242 8 Q243 5 246 5 L250 5 Q253 5 254 8 L262 48 Z M243 44 L255 44 L249 16 L247 16 Z" fill-rule="evenodd" fill="${u('m')}" ${L()}/>
  ${r(246, 2, 3, 12, '#1b1e22', 1, L(1.2))}
  ${r(232, 38, 34, 12, u('m'), 2)}
  ${f(236, 40, 26, 1.6, HI)}
  ${c(256, 54, 3, 'none', L(1.6))}

  <!-- flash hider -->
  ${r(292, 39, 14, 10, '#1b1e22', 2)}
  ${[295, 299, 303].map((x) => f(x, 40.5, 1.8, 7, '#000000')).join('')}
  `;
}
