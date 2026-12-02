// Shoulder-fired rocket launcher in the classic RPG pattern: slim steel tube, wooden heat
// guards, twin grips, optical sight, flared rear venturi, and a big olive warhead loaded in
// the front so it reads as a rocket launcher at a glance. Side view, muzzle right.
const O = '#07080a';
const L = (w = 2.6) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const f = (x, y, w, h, fill, rx = 1, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const c = (x, y, rad, fill, s = L(1.8)) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${s}/>`;
const ln = (d, col, w = 1.6) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;

export const W = 414;
export const H = 124;
export const GRIP = [248, 74];

export function draw(t = 'rk') {
  const g = (id, a, b, cc) => `<linearGradient id="${t}${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.45" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
  const u = (id) => `url(#${t}${id})`;
  const HI = '#59606b';
  const MID = '#2a2e34';
  const grain = (d) => ln(d, '#7a4a24', 1.3);
  return `
  <defs>
    ${g('m', '#4b515b', '#2a2e35', '#15171b')}
    ${g('w', '#d79a5e', '#b8743d', '#8a5126')}
    ${g('wh', '#8c9c52', '#64733a', '#414c24')}
    ${g('p', '#3c4047', '#212428', '#111315')}
    <linearGradient id="${t}lens" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a8dcef"/><stop offset="0.5" stop-color="#2f5a78"/><stop offset="1" stop-color="#0d1a26"/></linearGradient>
    <linearGradient id="${t}tip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0d27a"/><stop offset="1" stop-color="#a77a2a"/></linearGradient>
  </defs>

  <!-- rear venturi: a flared cone with a ring -->
  ${p('M40 42 L14 30 Q6 28 6 36 L6 64 Q6 72 14 70 L40 58 Z', u('m'))}
  ${ln('M12 34 L12 66', '#6d7480', 1.8)}
  ${r(36, 38, 10, 24, MID, 2, L(2))}

  <!-- slim launch tube -->
  ${r(44, 42, 262, 16, u('m'), 4)}
  ${ln('M48 45 L302 45', HI, 1.8)}

  <!-- rear grip -->
  ${p('M132 56 L152 56 L148 92 Q147 98 141 98 L134 98 Q128 97 129 91 Z', u('p'))}
  ${[70, 77, 84, 91].map((y) => ln(`M${133 - (y - 70) * 0.05} ${y} L${147 - (y - 70) * 0.12} ${y}`, '#0a0b0d', 1.5)).join('')}

  <!-- wooden heat guards, split by a steel band -->
  ${r(156, 36, 40, 28, u('w'), 6)}
  ${r(204, 36, 34, 28, u('w'), 6)}
  ${grain('M162 42 Q176 40 190 43')}${grain('M162 56 Q178 58 190 55')}${grain('M210 43 Q220 41 232 44')}${grain('M210 56 Q222 58 232 55')}
  ${ln('M160 39 L192 39', '#f0c28a', 2)}${ln('M208 39 L234 39', '#f0c28a', 2)}
  ${r(195, 37, 10, 26, u('m'), 2, L(2))}
  ${c(176, 50, 2.2, '#5a3214', L(1.2))}${c(221, 50, 2.2, '#5a3214', L(1.2))}

  <!-- trigger group and main grip -->
  ${p('M236 56 L266 56 L266 66 L240 66 Z', u('m'), L(2))}
  ${p('M238 64 L260 64 L254 104 Q253 111 246 111 L238 111 Q231 110 232 103 Z', u('p'))}
  ${[78, 85, 92, 99].map((y) => ln(`M${237 - (y - 78) * 0.06} ${y} L${252 - (y - 78) * 0.14} ${y}`, '#0a0b0d', 1.5)).join('')}
  ${p('M258 66 L276 66 L276 78 Q276 84 270 84 L256 84', 'none', L(2.4))}
  ${p('M263 67 q5 4 2 11', 'none', L(2.2))}

  <!-- optical sight on a side bracket -->
  ${p('M206 36 L210 28 L232 28 L236 36 Z', u('m'), L(2))}
  ${r(196, 10, 50, 18, u('m'), 5)}
  ${ln('M200 13 L242 13', '#646b76', 1.6)}
  ${p('M182 12 Q178 12 178 17 L178 23 Q178 28 182 28 L198 26 L198 12 Z', '#16181b', L(2))}
  ${[184, 190].map((x) => f(x, 13, 1.8, 14, '#050607', 0.6)).join('')}
  ${r(244, 12, 6, 14, u('lens'), 2, L(1.6))}
  ${c(220, 19, 3.6, '#1b1e22', L(1.4))}

  <!-- iron sights -->
  ${p('M254 42 L256 34 L262 34 L264 42 Z', '#1b1e22', L(1.6))}
  ${p('M294 42 L295 30 L300 30 L301 42 Z', '#1b1e22', L(1.6))}
  ${c(100, 60, 3, 'none', L(1.6))}${c(286, 60, 3, 'none', L(1.6))}

  <!-- muzzle collar holding the rocket -->
  ${r(300, 40, 12, 20, MID, 2, L(2))}

  <!-- the warhead: stand-off tube, olive body, ogive nose and fuze tip -->
  ${r(310, 44, 18, 12, u('m'), 2, L(2))}
  ${p('M326 50 Q327 31 342 28 L356 27 Q362 27 368 30 L396 45 Q399 50 396 55 L368 70 Q362 73 356 73 L342 72 Q327 69 326 50 Z', u('wh'))}
  ${ln('M336 32 Q348 29 362 30 L388 44', '#b3c46e', 2.4)}
  ${r(346, 27, 8, 46, '#c8a24a', 2, L(1.6))}
  ${ln('M350 30 L350 70', '#ead08a', 1.2)}
  ${p('M366 31 L366 69', 'none', L(1.6))}
  ${p('M394 45 L408 48 Q411 50 408 52 L394 55 Z', u('tip'), L(2))}
  ${ln('M370 67 L392 56', '#2f3719', 1.6)}
  `;
}
