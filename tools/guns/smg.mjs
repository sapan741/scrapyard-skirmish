// Compact SMG (boxy polymer pattern), matte black, side view, muzzle right.
const O = '#07080a';
const L = (w = 2.6) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const f = (x, y, w, h, fill, rx = 1, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const c = (x, y, rad, fill, s = L(1.8)) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${s}/>`;
const ln = (d, col, w = 1.6) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;

export const W = 322;
export const H = 132;
export const GRIP = [160, 72];

export function draw(t = 'smg') {
  const g = (id, a, b, cc) => `<linearGradient id="${t}${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.4" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
  const u = (id) => `url(#${t}${id})`;
  const HI = '#4a505a';
  const MID = '#262a30';
  const LO = '#121418';
  const DK = '#0b0c0e';
  // rail teeth: raised blocks with dark gaps
  const teeth = (x0, x1, y, h) => {
    let s = '';
    for (let x = x0; x + 4 <= x1; x += 6.4) s += f(x, y, 4, h, '#2f343b', 0.6) + f(x + 0.6, y + 0.5, 2.8, 1, '#565c66', 0.4);
    return s;
  };
  return `
  <defs>
    ${g('m', '#454b55', '#262a30', '#131519')}
    ${g('p', '#3a3e45', '#1f2226', '#101214')}
    ${g('mag', '#5d626b', '#3a3f47', '#22252a')}
    ${g('s', '#50565f', '#2a2e34', '#16181b')}
    <pattern id="${t}dot" width="3.2" height="3.2" patternUnits="userSpaceOnUse"><circle cx="1.6" cy="1.6" r="0.75" fill="#0a0b0d"/></pattern>
  </defs>

  <!-- folding skeleton stock -->
  <path d="M94 32 L16 32 Q6 32 6 42 L6 72 Q6 82 16 82 L22 82 L94 60 Z
           M24 41 L86 41 L86 53 L28 70 Q23 71 23 66 Z"
        fill-rule="evenodd" fill="${u('p')}" ${L()}/>
  ${ln('M18 35 L88 35', HI)}
  ${ln('M28 76 L88 57', '#3a3f47', 1.4)}
  ${ln('M27 44 L84 44', '#050607', 1.4)}
  <!-- butt plate with rubber pad -->
  ${p('M2 36 Q2 32 6 32 L14 32 L14 82 L6 82 Q2 82 2 78 Z', LO, L(2))}
  ${[37, 42, 47, 52, 57, 62, 67, 72, 77].map((y) => f(3.5, y, 8, 1.4, '#050607', 0.6)).join('')}
  ${ln('M15 34 L15 80', '#3a3f47', 1.2)}
  <!-- hinge block, latch and sling loop -->
  ${r(84, 30, 12, 32, '#1b1e22', 2.5, L(2))}
  ${c(90, 38, 3, MID)}${c(90, 38, 1.1, HI, 'stroke="none"')}
  ${r(86, 48, 8, 9, '#101114', 1.5, L(1.4))}
  ${ln('M88 50 v5 M90.5 50 v5', '#3a3f47', 1)}
  ${c(30, 86, 3.2, 'none', L(1.8))}
  ${p('M26 81 L34 81 L33 84 L27 84 Z', '#1b1e22', L(1.4))}

  <!-- straight magazine (polymer, slight forward rake) -->
  ${p('M196 68 L216 68 L220 122 Q220 125 217 125 L201 126 Q198 126 198 123 Z', u('mag'))}
  ${p('M200 72 L205 72 L208 120 L203 120 Z', '#7a7f88', 'stroke="none" opacity="0.45"')}
  ${[82, 94, 106].map((y) => ln(`M${197 + (y - 68) * 0.05} ${y} L${217 + (y - 68) * 0.07} ${y}`, '#1a1d21', 1.4)).join('')}
  ${[86, 98, 110].map((y) => c(212 + (y - 68) * 0.06, y, 1.4, '#0d0e10', L(0.8))).join('')}
  ${p('M196 124 Q196 128 200 128 L218 128 Q222 128 222 124 L222 121 L196 122 Z', LO, L(2.2))}
  ${ln('M199 126 L219 126', '#3a3f47', 1)}

  <!-- pistol grip with stippling -->
  ${p('M146 70 L176 70 L168 116 Q166 124 158 124 L148 123 Q140 121 142 113 L146 92 Q141 88 143 82 Q144 76 146 70 Z', u('p'))}
  ${p('M148 82 L170 82 L164 114 Q163 119 157 119 L150 118 Q146 117 147 112 L150 94 Q147 90 148 82 Z', `url(#${t}dot)`, 'stroke="none" opacity="0.9"')}
  ${ln('M144 84 q-3 3 -1 7', DK, 1.6)}
  ${ln('M149 74 L172 74', HI, 1.6)}
  ${ln('M173 76 L166 114', '#3a3f47', 1.2)}

  <!-- integrated trigger guard loop and trigger -->
  ${p('M174 72 L196 72 L196 88 Q196 94 190 94 L172 94 L172 90 L188 90 Q192 90 192 86 L192 76 L174 76 Z', u('p'), L(2))}
  ${p('M180 74 q6 5 3 13 l-2 -0.5 q2 -7 -3 -11 Z', '#2c3036', L(1.6))}

  <!-- lower receiver housing with magwell -->
  ${p('M108 58 L224 58 L224 70 L218 70 L218 74 L196 74 L196 72 L118 72 Q108 72 108 66 Z', u('p'))}
  ${ln('M114 60.5 L220 60.5', HI, 2)}
  ${p('M194 58 L224 58 L222 74 L196 74 Z', u('m'), L(2.2))}
  ${ln('M197 62 L221 62', '#565c66', 1.4)}
  <!-- selector lever (plain black) and mag release -->
  ${c(128, 65, 4, MID, L(1.8))}
  ${p('M128 65 L142 61 Q145 61 144 64 L129 68 Z', '#1b1e22', L(1.6))}
  ${c(128, 65, 1.4, HI, 'stroke="none"')}
  ${r(186, 63, 8, 6, '#1b1e22', 1.5, L(1.4))}
  ${c(166, 65, 1.8, MID)}${c(212, 66, 1.8, MID)}

  <!-- upper receiver, boxy, with stepped top and bevelled nose -->
  ${p('M96 30 L232 30 L250 34 L250 54 Q250 60 244 60 L96 60 Q92 60 92 56 L92 34 Q92 30 96 30 Z', u('m'))}
  ${ln('M98 32.6 L230 32.6', HI, 2.4)}
  ${ln('M98 46 L246 46', DK, 1.6)}
  ${ln('M98 47.6 L246 47.6', '#3a3f47', 1)}
  <!-- ejection port with bolt -->
  ${r(150, 35, 36, 9, DK, 1.5, L(1.6))}
  ${f(154, 37, 28, 5, '#2a2e34', 1)}
  ${[158, 164, 170, 176].map((x) => f(x, 38, 1.4, 3, '#0d0e10')).join('')}
  <!-- molded side panel and pins -->
  ${r(102, 49, 40, 8, '#1d2024', 2, L(1.4))}
  ${ln('M105 51 L139 51', '#3a3f47', 1)}
  ${c(100, 38, 2.4, MID)}${c(126, 38, 2.2, MID)}${c(144, 53, 2, MID)}${c(240, 40, 2, MID)}
  <!-- cocking handle on the nose -->
  ${r(218, 34, 8, 10, '#1b1e22', 1.5, L(1.6))}
  ${p('M222 39 L234 36 Q238 36 237 40 L223 42 Z', '#262a30', L(1.6))}
  <!-- short side rail on the nose -->
  ${r(196, 49, 48, 6, '#1b1e22', 1.2, L(1.4))}
  ${teeth(198, 242, 50, 4)}

  <!-- top rail -->
  ${r(104, 21, 120, 10, '#1b1e22', 1.5, L(2))}
  ${teeth(107, 221, 22, 6)}
  ${ln('M106 30 L222 30', DK, 1.2)}
  <!-- flip-up rear sight with aperture -->
  ${r(106, 15, 14, 7, '#1b1e22', 1.5, L(1.8))}
  <path d="M109 16 L110 4 Q110 2 112 2 L116 2 Q118 2 118 4 L119 16 Z M112 7 A2 2 0 1 0 116 7 A2 2 0 1 0 112 7 Z" fill-rule="evenodd" fill="${u('m')}" ${L(1.8)}/>
  <!-- hooded front sight with post -->
  ${r(204, 15, 18, 7, '#1b1e22', 1.5, L(1.8))}
  <path d="M206 16 L207 4 Q207 1 210 1 L216 1 Q219 1 219 4 L220 16 Z M210 13 L216 13 L216 5 L210 5 Z" fill-rule="evenodd" fill="${u('m')}" ${L(1.8)}/>
  ${r(212, 6, 2, 8, '#2c3036', 0.6, L(0.8))}

  <!-- lower front rail -->
  ${r(226, 60, 22, 8, '#1b1e22', 1.2, L(1.8))}
  ${teeth(228, 246, 61.5, 5)}

  <!-- barrel, front collar and threaded muzzle -->
  ${r(248, 37, 8, 16, '#1b1e22', 2, L(2))}
  ${r(254, 40, 18, 10, u('m'), 1.5)}
  ${ln('M256 41.6 L270 41.6', HI, 1.2)}
  ${r(270, 36, 48, 18, u('s'), 4)}
  ${ln('M274 38.5 L314 38.5', '#6a707a', 1.8)}
  ${[276, 281, 286].map((x) => f(x, 41, 2, 10, '#08090a', 0.6)).join('')}
  ${ln('M296 37 L296 53', DK, 1.4)}
  ${[302, 307, 312].map((x) => f(x, 41, 2, 10, '#08090a', 0.6)).join('')}
  ${ln('M318 39 L318 51', DK, 2)}
  `;
}
