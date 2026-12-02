// Full-size service pistol, gold slide on a white frame, side view, muzzle right.
const O = '#07080a';
const L = (w = 2.6) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const f = (x, y, w, h, fill, rx = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const c = (x, y, rad, fill, s = L(1.8)) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${s}/>`;
const ln = (d, col, w = 1.6) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const W = 200;
export const H = 128;
export const GRIP = [54, 62];

export function draw(t = 'ps') {
  const g = (id, a, b, cc) => `<linearGradient id="${t}${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.4" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
  const u = (id) => `url(#${t}${id})`;
  const HI = '#4a505a';
  const MID = '#262a30';
  const DK = '#0b0c0e';
  const teeth = (x0, x1, y, h) => { let s = ''; for (let x = x0; x + 4 <= x1; x += 6.2) s += f(x, y, 3.6, h, '#2f343b', 0.6) + f(x + 0.6, y + 0.4, 2.4, 1, '#565c66', 0.4); return s; };
  return `
  <defs>
    ${g('m', '#fbe39a', '#d9ad45', '#8f6a1c')}
    ${g('p', '#fbfbf8', '#e2e2dc', '#aeafa9')}
    ${g('mag', '#fbe39a', '#d9ad45', '#8f6a1c')}
    <pattern id="${t}dot" width="3.2" height="3.2" patternUnits="userSpaceOnUse"><circle cx="1.6" cy="1.6" r="0.8" fill="#9c9d98"/></pattern>
  </defs>

  <!-- grip with magazine base, raked back -->
  ${p('M30 52 L82 54 L80 64 L70 116 Q69 120 64 120 L26 120 Q20 120 21 114 L30 70 Q24 64 22 58 Q22 52 30 52 Z', u('p'))}
  ${p('M34 66 L72 66 L64 112 L28 112 Z', `url(#${t}dot)`, 'stroke="none"')}
  ${ln('M34 66 L72 66 L64 112 L28 112 Z', '#8e8f8a', 1.4)}
  ${ln('M76 62 L68 114', '#ffffff', 1.4)}
  ${ln('M24 58 Q30 60 32 66', '#8e8f8a', 1.6)}
  <!-- magazine base plate -->
  ${p('M22 118 L70 118 L68 126 L20 126 Q17 126 18 123 Z', u('mag'), L(2.2))}
  ${ln('M24 121 L66 121', '#fff1c2', 1.2)}
  <!-- beavertail -->
  ${p('M30 52 Q16 50 10 54 Q8 58 14 58 L28 60 Z', u('p'), L(2.2))}

  <!-- trigger guard and trigger -->
  ${p('M82 58 L124 58 L124 70 Q124 82 112 82 L92 82 Q84 82 82 76', 'none', L(3.2))}
  ${p('M86 60 L120 60', 'none', 'stroke="#2c3036" stroke-width="1.4"')}
  ${p('M98 58 q8 6 3 16 l-2.4 -0.6 q4 -8 -2 -13 Z', '#1b1e22', L(1.6))}
  ${p('M100 62 l2 -2', 'none', 'stroke="#4a505a" stroke-width="1"')}

  <!-- frame with accessory rail -->
  ${p('M26 44 L192 44 L192 56 Q192 60 188 60 L126 60 L122 64 L84 64 L80 60 L30 60 Q26 60 26 56 Z', u('p'))}
  ${ln('M30 46.6 L188 46.6', '#ffffff', 1.6)}
  ${r(130, 58, 56, 8, '#1b1e22', 1.2, L(1.8))}
  ${teeth(133, 184, 59.5, 5)}
  <!-- controls: slide release, takedown, mag release -->
  ${p('M66 50 L104 50 Q108 50 108 53 L104 55 L66 55 Z', '#1b1e22', L(1.6))}
  ${ln('M70 51.8 L100 51.8', HI, 1)}
  ${r(112, 49, 14, 6, '#1b1e22', 2, L(1.4))}
  ${r(78, 62, 8, 8, '#1b1e22', 1.5, L(1.4))}
  ${c(60, 52, 2, MID, L(1.2))}${c(122, 52, 1.6, MID, L(1.1))}

  <!-- slide -->
  ${p('M14 14 Q14 10 18 10 L190 10 Q196 10 196 16 L196 40 Q196 46 190 46 L18 46 Q14 46 14 42 Z', u('m'))}
  ${ln('M18 12.8 L190 12.8', '#fff3c8', 2)}
  ${ln('M18 30 L192 30', '#6b4e12', 1.4)}
  ${ln('M18 31.6 L192 31.6', '#f6d77c', 1)}
  <!-- rear serrations -->
  ${[20, 25, 30, 35, 40, 45].map((x) => p(`M${x} 15 L${x + 2} 15 L${x + 4} 43 L${x + 2} 43 Z`, '#5e4410', 'stroke="none"')).join('')}
  <!-- front serrations -->
  ${[160, 165, 170, 175].map((x) => p(`M${x} 15 L${x + 2} 15 L${x + 4} 28 L${x + 2} 28 Z`, '#5e4410', 'stroke="none"')).join('')}
  <!-- ejection port with barrel hood -->
  ${r(92, 13, 46, 15, DK, 1.5, L(1.6))}
  ${f(96, 15, 38, 10, '#3a3f47', 1.5)}
  ${ln('M98 17 L132 17', '#6a717c', 1.2)}
  ${f(124, 15, 2, 10, '#1a1c20', 0.4)}
  <!-- lower slide cut and pin -->
  ${p('M56 36 L90 36 L90 42 L56 42 Z', '#b98d2e', L(1.2))}
  ${c(150, 38, 2.2, '#8f6a1c', L(1.2))}
  <!-- muzzle face with barrel bore -->
  ${r(192, 16, 6, 26, '#1b1e22', 2, L(2))}
  ${c(195, 22, 2.6, '#050607', L(1))}
  ${ln('M193 34 L197 34', HI, 1)}

  <!-- sights -->
  ${p('M20 10 L22 2 Q22 0 24 0 L36 0 Q38 0 38 2 L40 10 Z', '#1b1e22', L(1.8))}
  ${f(28, 1, 3, 4, '#050607', 0.4)}${c(24, 4, 1, '#d8dde2', 'stroke="none"')}${c(34, 4, 1, '#d8dde2', 'stroke="none"')}
  ${p('M180 10 L182 3 Q182 1 184 1 L188 1 Q190 1 190 3 L190 10 Z', '#1b1e22', L(1.8))}
  ${c(186, 4.5, 1.2, '#d8dde2', 'stroke="none"')}
  `;
}
