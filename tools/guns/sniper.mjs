// Bolt-action sniper rifle (thumbhole chassis), olive with lime accents, side view, muzzle right.
const O = '#07080a';
const L = (w = 2.6) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const f = (x, y, w, h, fill, rx = 1, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const c = (x, y, rad, fill, s = L(1.8)) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${s}/>`;
const ln = (d, col, w = 1.6) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;

export const W = 420;
export const H = 124;
export const GRIP = [138, 74];

export function draw(t = 'sn') {
  const g = (id, a, b, cc) => `<linearGradient id="${t}${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.4" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
  const u = (id) => `url(#${t}${id})`;
  const OHI = '#8c9a55';
  const OLO = '#2c3316';
  const HI = '#4a505a';
  const MID = '#262a30';
  const DK = '#0b0c0e';
  const LIME = '#b9e22c';
  const screw = (x, y) => c(x, y, 2.4, '#3a4320', L(1.4)) + ln(`M${x - 1.3} ${y} L${x + 1.3} ${y}`, '#1a1e0c', 1);
  const teeth = (x0, x1, y, h) => {
    let s = '';
    for (let x = x0; x + 4 <= x1; x += 6.4) s += f(x, y, 4, h, '#2f343b', 0.6) + f(x + 0.6, y + 0.5, 2.8, 1, '#565c66', 0.4);
    return s;
  };
  return `
  <defs>
    ${g('o', '#76853f', '#55632b', '#343d19')}
    ${g('o2', '#66743a', '#4a5626', '#2e3616')}
    ${g('m', '#454b55', '#262a30', '#131519')}
    ${g('s', '#50565f', '#2a2e34', '#16181b')}
    ${g('mag', '#3e434b', '#24272c', '#141619')}
    <linearGradient id="${t}lens" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9fd6e8"/><stop offset="0.5" stop-color="#2f5a78"/><stop offset="1" stop-color="#0d1a26"/></linearGradient>
  </defs>

  <!-- barrel and suppressor -->
  ${r(292, 44, 76, 11, u('m'), 2)}
  ${ln('M296 46.4 L364 46.4', HI, 1.4)}
  ${ln('M312 50 L358 50', DK, 1.6)}
  ${ln('M312 52.2 L358 52.2', '#3a3f47', 1)}
  ${r(362, 41, 54, 17, u('s'), 5)}
  ${ln('M366 43.6 L412 43.6', '#6a707a', 1.8)}
  ${[368, 372, 376, 380].map((x) => f(x, 42, 1.6, 15, '#08090a', 0.6)).join('')}
  ${ln('M392 41.5 L392 57.5', DK, 1.4)}
  ${ln('M416 44 L416 55', DK, 2)}

  <!-- olive chassis: thumbhole stock, grip, receiver and forend -->
  <path d="M22 32 L76 36 Q92 38 100 44 L250 42 L300 44 Q306 45 306 50 L304 56 Q302 60 296 60 L262 62 L246 74 L190 74
           L188 72 L150 72 L144 108 Q142 118 132 118 L44 108 Q30 106 22 104 Z
           M106 60 L126 60 Q132 60 131 66 L126 98 Q125 104 119 104 L108 104 Q102 104 102 98 L101 66 Q101 60 106 60 Z"
        fill-rule="evenodd" fill="${u('o')}" ${L()}/>
  <!-- cheek riser and comb highlight -->
  ${p('M30 34 L74 37 Q86 39 92 44 L30 44 Z', u('o2'), L(1.8))}
  ${ln('M32 36.4 L72 39', OHI, 1.6)}
  ${ln('M102 46.4 L298 46.4', OHI, 2)}
  <!-- moulded panels on the stock -->
  ${p('M34 52 L88 52 Q94 52 94 58 L94 86 L40 94 Q34 95 34 89 Z', OLO, 'stroke="#1e2410" stroke-width="1.4"')}
  ${p('M38 56 L88 56 L88 84 L42 90 Z', '#4a5726', 'stroke="none"')}
  ${ln('M136 76 L132 108', OHI, 1.2)}
  <!-- grip texture -->
  ${[80, 86, 92, 98, 104].map((y) => ln(`M${136 - (y - 80) * 0.15} ${y} L${146 - (y - 80) * 0.15} ${y}`, OLO, 1.6)).join('')}
  <!-- lime accent stripes -->
  ${p('M56 62 L62 62 L54 76 L48 76 Z', LIME, 'stroke="none"')}
  ${p('M66 62 L72 62 L64 76 L58 76 Z', LIME, 'stroke="none"')}
  ${p('M74 92 L90 89 L90 92 L74 95 Z', LIME, 'stroke="none"')}
  ${ln('M156 64 L240 64', LIME, 1.6)}
  <!-- screws -->
  ${screw(46, 46)}${screw(92, 98)}${screw(112, 52)}${screw(160, 54)}${screw(234, 54)}${screw(256, 52)}${screw(176, 68)}
  <!-- sling stud -->
  ${c(70, 104, 3.2, 'none', L(1.8))}

  <!-- rubber butt pad -->
  ${p('M6 34 Q6 28 12 28 L24 30 L24 106 L12 110 Q6 110 6 104 Z', '#16181b', L(2.2))}
  ${[36, 43, 50, 57, 64, 71, 78, 85, 92, 99].map((y) => f(7.5, y, 14, 2, '#050607', 0.8)).join('')}
  ${ln('M25 33 L25 104', '#3d4520', 1.4)}

  <!-- magazine -->
  ${p('M196 72 L230 72 L230 100 Q230 104 226 104 L200 104 Q196 104 196 100 Z', u('mag'))}
  ${f(200, 76, 4, 24, '#4c525b', 1.5)}
  ${ln('M198 92 L228 92', '#0d0e10', 1.4)}
  ${[208, 216].map((x) => r(x, 77, 5, 12, '#0d0e10', 2, L(0.8))).join('')}
  ${c(224, 82, 1.6, '#3a3f47', L(0.8))}
  ${r(194, 101, 38, 6, '#16181b', 2, L(2))}
  ${r(232, 74, 8, 8, '#1b1e22', 1.5, L(1.4))}

  <!-- trigger guard and trigger -->
  ${p('M150 72 L190 72 L190 88 Q190 96 182 96 L150 96 L150 92 L180 92 Q186 92 186 86 L186 76 L152 76 Z', u('o2'), L(2))}
  ${p('M164 74 q6 6 2 14 l-2 -0.6 q3 -7 -2 -12 Z', '#1b1e22', L(1.6))}

  <!-- forend side rail -->
  ${r(262, 52, 34, 7, '#1b1e22', 1.2, L(1.6))}
  ${teeth(264, 294, 53, 5)}

  <!-- receiver top rail -->
  ${r(146, 36, 116, 7, '#1b1e22', 1.2, L(1.8))}
  ${teeth(148, 260, 37, 4)}

  <!-- bolt and bolt handle -->
  ${r(112, 38, 36, 9, u('m'), 3)}
  ${ln('M116 40 L144 40', HI, 1.4)}
  ${p('M136 46 L132 58 Q131 62 127 62', 'none', L(5.2))}
  ${p('M136 46 L132 58 Q131 62 127 62', 'none', `stroke="#2c3036" stroke-width="2.6" stroke-linecap="round"`)}
  ${c(124, 63, 6, u('m'), L(2))}
  ${c(122.5, 61.5, 2, '#5a606a', 'stroke="none"')}

  <!-- scope mounts -->
  ${p('M168 36 L170 26 L192 26 L194 36 Z', u('m'), L(2))}
  ${p('M226 36 L228 26 L250 26 L252 36 Z', u('m'), L(2))}
  ${[174, 232].map((x) => r(x, 20, 14, 12, '#1b1e22', 2, L(1.8))).join('')}
  ${c(181, 31, 1.8, MID, L(1))}${c(239, 31, 1.8, MID, L(1))}

  <!-- scope tube, ocular and objective -->
  ${r(150, 18, 130, 13, u('m'), 6)}
  ${ln('M156 20.6 L276 20.6', '#5c636e', 1.6)}
  ${p('M126 14 L152 16 L152 33 L126 35 Q120 35 120 29 L120 20 Q120 14 126 14 Z', u('m'))}
  ${[128, 134, 140].map((x) => f(x, 16, 2, 18, '#08090a', 0.6)).join('')}
  ${r(116, 16, 6, 17, '#16181b', 2, L(2))}
  ${p('M272 18 L292 10 L314 10 Q318 10 318 14 L318 36 Q318 40 314 40 L292 40 L272 31 Z', u('m'))}
  ${ln('M294 12.6 L314 12.6', '#5c636e', 1.6)}
  ${[298, 304].map((x) => f(x, 11, 1.8, 28, '#08090a', 0.6)).join('')}
  ${r(316, 12, 5, 26, u('lens'), 2, L(1.8))}
  <!-- scope rings over the tube -->
  ${[175, 233].map((x) => r(x, 16, 12, 17, u('m'), 2, L(2))).join('')}
  ${[175, 233].map((x) => ln(`M${x + 2} 18.6 L${x + 10} 18.6`, '#5c636e', 1.4)).join('')}
  ${[178, 236].map((x) => c(x + 3, 29, 1.6, MID, L(0.9))).join('')}
  <!-- turrets -->
  ${p('M202 18 L202 8 Q202 4 206 4 L218 4 Q222 4 222 8 L222 18 Z', u('m'), L(2))}
  ${[206, 210, 214, 218].map((x) => f(x, 6, 1.6, 10, '#08090a', 0.5)).join('')}
  ${r(204, 1, 16, 4, '#1b1e22', 1.5, L(1.4))}
  ${c(262, 24, 6, u('m'), L(2))}
  ${c(262, 24, 2.4, '#0d0e10', L(1))}
  ${c(160, 24, 4.5, '#1b1e22', L(1.8))}
  ${c(160, 24, 1.6, '#5a606a', 'stroke="none"')}
  `;
}
