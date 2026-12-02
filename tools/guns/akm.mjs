// AKM-pattern rifle: laminated wood furniture, stamped steel receiver, curved magazine,
// side view, muzzle right.
const O = '#07080a';
const L = (w = 2.6) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const f = (x, y, w, h, fill, rx = 1, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const c = (x, y, rad, fill, s = L(1.8)) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${s}/>`;
const grain = (d) => `<path d="${d}" fill="none" stroke="#5a2f17" stroke-width="1.3" stroke-linecap="round" opacity="0.55"/>`;

export const W = 322;
export const H = 128;
export const GRIP = [106, 66];

export function draw(t = 'ak') {
  const g = (id, a, b, cc) => `<linearGradient id="${t}${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.45" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
  const u = (id) => `url(#${t}${id})`;
  const HI = '#4c525c';
  const LO = '#121418';
  return `
  <defs>
    ${g('m', '#464c56', '#272b31', '#131519')}
    ${g('w', '#c27a46', '#9c5629', '#6e3818')}
    ${g('wd', '#a8643a', '#7f4220', '#5a2c13')}
    ${g('mag', '#c4692f', '#a14f20', '#723312')}
  </defs>

  <!-- wooden butt stock with steel butt plate -->
  ${p('M10 32 Q8 28 13 28 L86 40 L86 58 L62 62 L22 84 Q16 87 12 84 L10 82 Z', u('w'))}
  ${grain('M16 36 Q44 40 80 44')}${grain('M16 46 Q42 50 78 52')}${grain('M18 62 Q36 60 58 58')}${grain('M20 74 Q32 68 46 64')}
  ${p('M17 34 L80 43', 'none', `stroke="#e3a46c" stroke-width="2" opacity="0.7"`)}
  ${r(4, 27, 10, 59, u('m'), 2)}
  ${f(6, 30, 2.5, 52, HI)}
  ${c(26, 74, 3, 'none', L(1.6))}

  <!-- curved magazine with reinforcing ribs -->
  ${p('M134 60 L158 60 Q166 86 190 112 Q192 116 188 118 L172 124 Q168 125 166 122 Q144 96 134 64 Z', u('mag'))}
  ${p('M139 66 Q148 92 168 116', 'none', `stroke="#e08a4e" stroke-width="2.4" opacity="0.7"`)}
  ${p('M150 64 Q158 90 180 114', 'none', `stroke="#6a2d0f" stroke-width="1.8" opacity="0.8"`)}
  ${[78, 92, 106].map((y, i) => p(`M${140 + i * 7} ${y} L${161 + i * 9} ${y - 4}`, 'none', `stroke="#5c260c" stroke-width="1.6"`)).join('')}
  ${p('M166 122 L190 113', 'none', L(3.2))}

  <!-- pistol grip -->
  ${p('M98 58 L120 58 L113 102 Q112 108 106 108 L96 108 Q90 107 91 101 L95 72 Q92 70 94 66 Z', u('wd'))}
  ${[80, 86, 92, 98].map((y) => f(96 - (y - 80) * 0.1, y, 13, 1.5, '#4a2410')).join('')}
  ${p('M99 62 L115 62', 'none', `stroke="#d08850" stroke-width="1.6"`)}

  <!-- trigger guard and trigger -->
  ${p('M118 62 L138 62 L138 68 Q138 74 132 74 L116 74', 'none', L(2.6))}
  ${p('M124 62 q5 3 3 9', 'none', L(2.4))}

  <!-- stamped receiver with rivets, selector lever and ribbed dust cover -->
  ${p('M84 38 L174 38 L174 62 L160 62 L156 58 L134 58 L130 62 L84 62 Q80 62 80 58 L80 42 Q80 38 84 38 Z', u('m'))}
  ${f(86, 40, 84, 2.2, HI)}
  ${[92, 128, 164].map((x) => c(x, 56, 1.8, '#2c3036', L(1))).join('')}
  ${[100, 140].map((x) => c(x, 49, 1.6, '#2c3036', L(1))).join('')}
  ${p('M104 46 L158 44 L160 49 L106 50 Z', '#3a3f47', L(1.6))}
  ${p('M88 38 L90 30 Q91 27 95 27 L168 27 Q172 27 172 31 L174 38 Z', u('m'))}
  ${f(96, 29, 70, 1.8, HI)}
  ${[100, 106, 112].map((x) => f(x, 31, 2, 6, '#0f1114')).join('')}
  ${r(84, 33, 8, 6, '#1b1e22', 1.5, L(1.4))}

  <!-- rear sight block and leaf -->
  ${r(172, 28, 14, 10, u('m'), 2)}
  ${p('M176 28 L178 21 L186 21 L186 28', '#1b1e22', L(1.6))}

  <!-- barrel and cleaning rod -->
  ${r(236, 44, 64, 6, u('m'), 2)}
  ${f(240, 45, 56, 1.4, HI)}
  ${p('M212 54 L292 54', 'none', `stroke="${O}" stroke-width="3"`)}
  ${p('M212 54 L292 54', 'none', `stroke="#7c838c" stroke-width="1.4"`)}

  <!-- lower handguard with finger grooves, upper handguard over the gas tube -->
  ${r(184, 44, 54, 18, u('w'), 4)}
  ${[194, 206, 218].map((x) => p(`M${x} 58 q4 -5 8 0`, 'none', `stroke="#5a2f17" stroke-width="1.6"`)).join('')}
  ${grain('M188 48 Q210 46 234 48')}
  ${r(184, 33, 50, 11, u('wd'), 4)}
  ${f(188, 34.5, 42, 1.8, '#d08850')}
  ${r(232, 34, 30, 7, u('m'), 3)}
  ${f(236, 35, 22, 1.4, HI)}
  ${r(258, 32, 10, 14, u('m'), 2)}
  ${c(198, 63, 3, 'none', L(1.4))}

  <!-- front sight post with protective ears -->
  <path d="M282 44 L285 18 Q286 15 289 15 L293 15 Q296 15 297 18 L300 44 Z M287 40 L295 40 L291 22 Z" fill-rule="evenodd" fill="${u('m')}" ${L(2.2)}/>
  ${r(289, 12, 3, 10, '#1b1e22', 1, L(1.2))}

  <!-- slant muzzle brake -->
  ${p('M298 41 L316 41 L320 50 L298 50 Z', '#1b1e22')}
  ${f(302, 43, 10, 2, '#000000')}
  `;
}
