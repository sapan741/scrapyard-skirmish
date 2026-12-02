// Recoilless launcher: long tube, flared rear venturi, optical sight, twin grips, shoulder pad.
// Light wood-brown tube with black fittings. Side view, muzzle right.
const O = '#07080a';
const L = (w = 2.6) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const f = (x, y, w, h, fill, rx = 1, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const c = (x, y, rad, fill, s = L(1.8)) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${s}/>`;
const ln = (d, col, w = 1.6) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;

export const W = 424;
export const H = 128;
export const GRIP = [246, 78];

export function draw(t = 'rk') {
  const g = (id, a, b, cc) => `<linearGradient id="${t}${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.4" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
  const u = (id) => `url(#${t}${id})`;
  const OHI = '#e6c99c';
  const OLO = '#6e5032';
  const HI = '#4a505a';
  const MID = '#262a30';
  const DK = '#0b0c0e';
  const LIME = '#b9e22c';
  const screw = (x, y, fill = MID) => c(x, y, 2.3, fill, L(1.3)) + ln(`M${x - 1.2} ${y} L${x + 1.2} ${y}`, '#111', 1);
  const band = (x, w) => r(x, 32, w, 32, u('m'), 2, L(2)) + ln(`M${x + 1.5} 35 L${x + w - 1.5} 35`, '#6a717c', 1.2);
  return `
  <defs>
    ${g('o', '#d2ad7c', '#b38a5a', '#86643d')}
    ${g('m', '#454b55', '#262a30', '#131519')}
    ${g('s', '#50565f', '#2a2e34', '#16181b')}
    ${g('p', '#3a3e45', '#1f2226', '#101214')}
    <linearGradient id="${t}lens" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9fd6e8"/><stop offset="0.5" stop-color="#2f5a78"/><stop offset="1" stop-color="#0d1a26"/></linearGradient>
  </defs>

  <!-- main tube -->
  ${r(30, 34, 378, 28, u('o'), 6)}
  ${ln('M36 38 L402 38', OHI, 2.4)}
  ${ln('M36 57.6 L402 57.6', OLO, 2)}
  <!-- rear venturi, flared -->
  ${p('M34 34 L22 24 Q18 22 14 24 L8 26 Q4 28 4 34 L4 62 Q4 68 8 70 L14 72 Q18 74 22 72 L34 62 Z', u('s'))}
  ${ln('M8 30 L8 66', '#6a707a', 1.6)}
  ${[14, 20].map((x) => ln(`M${x} 27 L${x} 69`, '#08090a', 1.6)).join('')}
  ${r(28, 30, 10, 36, '#1b1e22', 2, L(2))}
  <!-- reinforcing bands -->
  ${band(70, 10)}${band(148, 8)}${band(344, 8)}
  <!-- lime ID band -->
  ${r(98, 34, 9, 28, LIME, 1, L(1.6))}
  ${ln('M99.5 37 L105.5 37', '#e4ff8a', 1.2)}
  <!-- muzzle ring -->
  ${r(400, 30, 20, 36, u('s'), 3)}
  ${ln('M403 33 L417 33', '#6a707a', 1.6)}
  ${f(410, 32, 2, 32, '#08090a', 0.6)}
  ${ln('M420 34 L420 62', DK, 2)}

  <!-- carry handle on top -->
  ${p('M300 34 L304 22 Q305 18 309 18 L333 18 Q337 18 338 22 L342 34 L335 34 L332 25 L310 25 L307 34 Z', u('m'), L(2))}
  ${ln('M308 20.4 L334 20.4', HI, 1.4)}

  <!-- shoulder pad under the tube -->
  ${p('M150 62 L214 62 L210 72 Q206 78 198 78 L166 78 Q156 78 152 72 Z', u('p'))}
  ${[160, 168, 176, 184, 192, 200].map((x) => f(x, 66, 2, 9, '#08090a', 0.6)).join('')}
  ${ln('M156 64.6 L210 64.6', HI, 1.2)}
  <!-- folding monopod leg -->
  ${p('M176 76 L150 120', 'none', L(5.6))}
  ${p('M176 76 L150 120', 'none', 'stroke="#3a3f47" stroke-width="2.4" stroke-linecap="round"')}
  ${p('M136 124 Q136 120 140 119 L160 118 Q164 118 164 122 L164 124 Z', '#1b1e22', L(2))}
  ${c(176, 76, 4.5, u('m'), L(1.8))}

  <!-- firing mechanism housing -->
  ${p('M222 60 L282 60 L282 76 L274 82 L232 82 Q222 82 222 72 Z', u('m'))}
  ${ln('M226 63 L278 63', HI, 1.6)}
  ${r(250, 66, 20, 8, '#0b0c0e', 1.5, L(1.4))}
  ${screw(228, 70)}${screw(276, 70)}
  <!-- pistol grip -->
  ${p('M234 78 L258 78 L252 112 Q250 120 242 120 L234 119 Q227 117 229 110 L232 92 Q228 88 234 78 Z', u('p'))}
  ${[94, 100, 106, 112].map((y) => ln(`M${234 - (y - 94) * 0.15} ${y} L${250 - (y - 94) * 0.15} ${y}`, '#0a0b0d', 1.6)).join('')}
  <!-- trigger guard and trigger -->
  ${p('M256 80 L278 80 L278 94 Q278 100 272 100 L252 100 L253 96 L270 96 Q274 96 274 92 L274 84 L256 84 Z', u('m'), L(2))}
  ${p('M262 82 q6 5 2 12 l-2 -0.6 q3 -6 -2 -10 Z', '#1b1e22', L(1.6))}
  <!-- front grip -->
  ${r(300, 60, 30, 8, u('m'), 2, L(2))}
  ${p('M306 66 L322 66 L326 106 Q326 112 320 112 L312 112 Q306 112 306 106 Z', u('p'))}
  ${[78, 86, 94, 102].map((y) => r(304, y, 24, 3.6, '#16181b', 1.8, L(1.2))).join('')}

  <!-- optical sight on bracket -->
  ${p('M224 34 L228 24 L256 24 L260 34 Z', u('m'), L(2))}
  ${r(232, 18, 20, 8, '#1b1e22', 1.5, L(1.8))}
  ${r(204, 4, 76, 16, u('m'), 4)}
  ${ln('M208 6.6 L276 6.6', '#5c636e', 1.6)}
  ${p('M188 6 Q182 6 182 12 L182 16 Q182 22 188 22 L206 20 L206 6 Z', '#16181b', L(2))}
  ${[188, 194, 200].map((x) => f(x, 7, 1.8, 14, '#050607', 0.6)).join('')}
  ${p('M276 2 L294 2 Q298 2 298 6 L298 18 Q298 22 294 22 L276 20 Z', u('m'), L(2))}
  ${r(296, 4, 5, 16, u('lens'), 2, L(1.6))}
  ${c(244, 12, 4, '#1b1e22', L(1.6))}
  ${c(244, 12, 1.4, '#5a606a', 'stroke="none"')}
  <!-- rear and front flip sights -->
  ${p('M120 34 L122 26 L130 26 L132 34 Z', '#1b1e22', L(1.6))}
  ${p('M386 34 L388 26 L394 26 L396 34 Z', '#1b1e22', L(1.6))}

  <!-- stencil-free side details -->
  ${screw(60, 48, '#6e5032')}${screw(140, 48, '#6e5032')}${screw(360, 48, '#6e5032')}
  ${r(112, 42, 28, 10, OLO, 2, 'stroke="#4e3822" stroke-width="1.2"')}
  ${c(48, 66, 3, 'none', L(1.6))}${c(382, 66, 3, 'none', L(1.6))}
  `;
}
