// Flamethrower: pistol grip, strapped yellow fuel tank, front grip, bulb nozzle with feed hose.
// Matte black with a yellow tank. Side view, muzzle right.
const O = '#07080a';
const L = (w = 2.6) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const f = (x, y, w, h, fill, rx = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const c = (x, y, rad, fill, s = L(1.8)) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${s}/>`;
const ln = (d, col, w = 1.6) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const W = 304;
export const H = 118;
export const GRIP = [40, 66];

export function draw(t = 'fl') {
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
    ${g('y', '#fff3a6', '#f2d23c', '#b38f12')}
    <radialGradient id="${t}gl" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#ffffff"/><stop offset="0.5" stop-color="#d8dde2"/><stop offset="1" stop-color="#8a9098"/></radialGradient>
  </defs>

  <!-- feed hose looping from the nozzle back under the barrel -->
  ${ln('M276 72 Q284 104 254 102 Q228 100 222 72', O, 8)}
  ${ln('M276 72 Q284 104 254 102 Q228 100 222 72', '#2a2e34', 4)}
  ${ln('M274 76 Q280 98 256 98', '#4a505a', 1.4)}

  <!-- rear hose curl from tank to grip -->
  ${ln('M50 40 Q30 36 26 48 Q24 56 34 58', O, 7)}
  ${ln('M50 40 Q30 36 26 48 Q24 56 34 58', '#2a2e34', 3.4)}

  <!-- barrel tube -->
  ${r(196, 50, 70, 12, u('m'), 3)}
  ${ln('M200 52.6 L262 52.6', HI, 1.4)}
  ${[214, 230, 246].map((x) => r(x, 48, 6, 16, '#1b1e22', 1.5, L(1.6))).join('')}

  <!-- bulb nozzle -->
  ${p('M262 46 L270 38 Q286 30 296 40 Q304 48 304 56 Q304 64 296 72 Q286 82 270 74 L262 66 Z', u('s'))}
  ${ln('M270 40 Q284 33 294 41', '#7a808a', 1.8)}
  ${[274, 282, 290].map((x) => ln(`M${x} ${36 + (x - 274) * 0.2} L${x} ${76 - (x - 274) * 0.2}`, '#08090a', 1.6)).join('')}
  ${r(300, 50, 4, 12, '#16181b', 1.5, L(1.6))}
  ${c(268, 76, 3, '#1b1e22', L(1.6))}

  <!-- main body frame -->
  ${p('M30 52 L200 52 L200 68 L186 68 L180 72 L60 72 Q30 72 30 62 Z', u('m'))}
  ${ln('M36 54.6 L196 54.6', HI, 1.8)}
  ${screw(70, 64)}${screw(170, 62)}
  ${r(110, 60, 40, 7, '#0b0c0e', 1.5, L(1.4))}
  ${[116, 124, 132, 140].map((x) => f(x, 61.5, 4, 4, '#3a3f47', 0.8)).join('')}

  <!-- fuel tank, yellow, with domed caps -->
  ${p('M70 16 L164 16 Q184 16 184 34 Q184 52 164 52 L70 52 Q50 52 50 34 Q50 16 70 16 Z', u('y'))}
  ${ln('M68 21 L166 21', '#fffbd8', 3)}
  ${ln('M64 48 L170 48', '#9a7a0e', 2)}
  ${p('M60 22 Q52 28 52 34', 'none', 'stroke="#fffbd8" stroke-width="2" stroke-linecap="round"')}
  ${r(42, 28, 10, 12, u('m'), 2, L(2))}
  ${r(182, 28, 8, 12, u('m'), 2, L(2))}
  <!-- tank straps -->
  ${[82, 148].map((x) => r(x, 12, 12, 44, u('m'), 2, L(2.2)) + ln(`M${x + 2} 15 L${x + 2} 52`, HI, 1.2) + c(x + 6, 50, 1.8, MID, L(1))).join('')}
  <!-- pressure gauge and valve -->
  ${r(112, 8, 8, 9, '#1b1e22', 1.5, L(1.8))}
  ${c(116, 6, 6, `url(#${t}gl)`, L(2))}
  ${ln('M116 6 L119 3', '#c0261d', 1.4)}
  ${r(150, 6, 6, 8, '#1b1e22', 1, L(1.6))}${r(146, 3, 14, 4, '#2c3036', 1.5, L(1.6))}

  <!-- front vertical grip -->
  ${p('M184 66 L204 66 L204 102 Q204 108 198 108 L190 108 Q184 108 184 102 Z', u('p'))}
  ${[78, 85, 92, 99].map((y) => r(182, y, 24, 3.6, '#16181b', 1.8, L(1.2))).join('')}

  <!-- trigger guard and trigger -->
  ${p('M54 70 L82 70 L82 80 Q82 88 74 88 L50 88', 'none', L(3))}
  ${p('M62 72 q6 5 2 12 l-2.4 -0.6 q3 -6 -2 -10 Z', '#1b1e22', L(1.6))}
  <!-- pistol grip -->
  ${p('M30 60 L56 62 L48 104 Q46 112 38 112 L28 111 Q20 109 22 101 L28 76 Q24 70 30 60 Z', u('p'))}
  ${[80, 86, 92, 98, 104].map((y) => ln(`M${30 - (y - 80) * 0.2} ${y} L${46 - (y - 80) * 0.2} ${y}`, '#0a0b0d', 1.6)).join('')}
  ${ln('M52 66 L44 104', '#3a3f47', 1.2)}
  ${r(16, 52, 18, 10, u('m'), 3, L(2))}
  `;
}
