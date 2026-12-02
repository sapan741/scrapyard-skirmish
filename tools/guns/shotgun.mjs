// Pump-action shotgun with pistol grip (no stock), matte black, side view, muzzle right.
const O = '#07080a';
const L = (w = 2.6) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const f = (x, y, w, h, fill, rx = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const c = (x, y, rad, fill, s = L(1.8)) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${s}/>`;
const ln = (d, col, w = 1.6) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const W = 300;
export const H = 106;
export const GRIP = [52, 54];

export function draw(t = 'sg') {
  const g = (id, a, b, cc) => `<linearGradient id="${t}${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.4" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
  const u = (id) => `url(#${t}${id})`;
  const HI = '#4a505a';
  const MID = '#262a30';
  const DK = '#0b0c0e';
  const screw = (x, y) => c(x, y, 2.3, MID, L(1.3)) + ln(`M${x - 1.2} ${y} L${x + 1.2} ${y}`, '#6a717c', 1);
  return `
  <defs>
    ${g('m', '#4a505a', '#272b31', '#131519')}
    ${g('p', '#3a3e45', '#1f2226', '#0f1113')}
    ${g('s', '#50565f', '#2a2e34', '#16181b')}
  </defs>

  <!-- magazine tube and barrel -->
  ${r(126, 39, 140, 11, u('m'), 4)}
  ${ln('M130 41.4 L262 41.4', HI, 1.4)}
  ${r(262, 38, 10, 13, '#1b1e22', 3, L(2))}
  ${r(126, 24, 160, 11, u('m'), 2)}
  ${ln('M130 26.4 L282 26.4', HI, 1.4)}
  ${ln('M150 30.6 L280 30.6', DK, 1.2)}
  <!-- muzzle -->
  ${r(280, 22, 16, 15, u('s'), 2)}
  ${[284, 288, 292].map((x) => f(x, 23, 1.8, 13, '#08090a', 0.6)).join('')}
  <!-- barrel clamp -->
  ${r(250, 21, 12, 32, '#1b1e22', 2, L(2))}
  ${c(256, 30, 1.8, MID, L(1))}${c(256, 45, 1.8, MID, L(1))}
  <!-- front sight post -->
  ${p('M268 24 L270 12 Q270 10 272 10 L276 10 Q278 10 278 12 L280 24 Z', '#1b1e22', L(1.8))}
  ${c(274, 14, 1.4, '#e8c04a', 'stroke="none"')}

  <!-- pump forend, sculpted -->
  ${p('M140 32 Q158 26 176 32 Q196 38 214 32 Q232 26 248 32 L250 56 Q232 62 214 56 Q196 50 176 56 Q158 62 140 56 Z', u('p'))}
  ${ln('M146 33 Q160 29 174 34', HI, 1.6)}${ln('M216 34 Q230 29 244 33', HI, 1.6)}
  ${[150, 158, 166].map((x) => r(x, 37, 3.6, 16, '#0d0e10', 1.8, L(0.9))).join('')}
  ${[222, 230, 238].map((x) => r(x, 37, 3.6, 16, '#0d0e10', 1.8, L(0.9))).join('')}
  ${ln('M182 44 L208 44', '#0d0e10', 2.4)}
  ${ln('M128 52 L140 52', O, 4)}

  <!-- pistol grip -->
  ${p('M42 46 L72 46 L62 92 Q60 102 50 102 L38 100 Q29 98 31 89 L38 62 Q32 56 42 46 Z', u('p'))}
  ${[66, 73, 80, 87, 94].map((y) => ln(`M${42 - (y - 66) * 0.2} ${y} L${60 - (y - 66) * 0.2} ${y}`, '#0a0b0d', 1.6)).join('')}
  ${ln('M68 52 L58 94', '#3a3f47', 1.2)}
  ${ln('M38 62 Q44 60 46 64', DK, 1.6)}
  ${screw(52, 54)}
  ${r(28, 98, 30, 6, '#16181b', 2, L(2))}

  <!-- trigger guard and trigger -->
  ${p('M70 50 L104 50 L104 62 Q104 72 94 72 L74 72 Q66 72 64 64', 'none', L(3))}
  ${p('M80 52 q7 6 3 14 l-2.4 -0.6 q4 -7 -2 -12 Z', '#1b1e22', L(1.6))}
  ${c(98, 56, 2.4, MID, L(1.2))}

  <!-- receiver with rounded back -->
  ${p('M42 22 L128 22 L128 52 L42 52 Q28 52 26 40 L26 34 Q28 22 42 22 Z', u('m'))}
  ${ln('M42 24.6 L126 24.6', HI, 2)}
  ${ln('M34 48 L126 48', DK, 1.4)}
  ${c(34, 30, 3.4, 'none', L(1.8))}
  <!-- ejection port and loading flap -->
  ${r(76, 28, 36, 9, DK, 1.5, L(1.6))}
  ${f(80, 30, 28, 5, '#3a3f47', 1)}
  ${ln('M84 31.6 L104 31.6', '#6a717c', 1)}
  ${r(56, 40, 28, 6, '#1d2024', 1.5, L(1.2))}
  ${screw(48, 30)}${screw(120, 44)}${screw(92, 44)}
  ${r(108, 40, 12, 5, '#1b1e22', 1.5, L(1.4))}
  <!-- top rib and rear sight -->
  ${r(46, 18, 78, 5, '#1b1e22', 1.2, L(1.6))}
  ${[50, 58, 66, 74, 82, 90, 98, 106, 114].map((x) => f(x, 19.4, 4, 2, '#3a3f47', 0.6)).join('')}
  ${p('M108 18 L110 8 Q110 6 112 6 L120 6 Q122 6 122 8 L124 18 Z', '#1b1e22', L(1.8))}
  ${f(115, 7, 2, 4, '#050607', 0.4)}
  `;
}
