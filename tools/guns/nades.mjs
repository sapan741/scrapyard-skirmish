// Grenade art: frag, proximity mine and gas canister. Same inked, shaded style as the guns.
const O = '#07080a';
const L = (w = 2) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const c = (x, y, rad, fill, s = L(1.6)) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${s}/>`;
const ln = (d, col, w = 1.2) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rg = (id, a, b, cc) => `<radialGradient id="${id}" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="${a}"/><stop offset="0.5" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></radialGradient>`;
const lg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="0.4" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;

// fuse head shared by frag and gas: cap, spoon lever down the right side, pull ring on the left
function fuse(t, x, y) {
  return `
  ${p(`M${x + 6} ${y + 2} L${x + 11} ${y + 1} Q${x + 15} ${y + 2} ${x + 15} ${y + 7} L${x + 14} ${y + 26} Q${x + 13.5} ${y + 29} ${x + 11.5} ${y + 27} L${x + 11} ${y + 9} Z`, `url(#${t}sp)`, L(1.6))}
  ${r(x - 6, y - 1, 13, 8, `url(#${t}cap)`, 2, L(1.8))}
  ${ln(`M${x - 4} ${y + 1.2} L${x + 5} ${y + 1.2}`, '#8f969f', 1)}
  ${c(x - 11, y + 2, 4.6, 'none', L(3.4))}${c(x - 11, y + 2, 4.6, 'none', 'stroke="#d6dbe0" stroke-width="1.6"')}
  ${ln(`M${x - 6.5} ${y + 2.5} L${x - 4} ${y + 3}`, O, 2.2)}`;
}

export const NADES = {
  frag: {
    w: 40, h: 50,
    svg: (t = 'nf') => `
    <defs>${rg(`${t}b`, '#b8cc72', '#62773a', '#2f3a18')}${lg(`${t}sp`, '#6f767f', '#c9d0d6', '#59606a')}${lg(`${t}cap`, '#3a3f46', '#6a717b', '#2a2e33')}</defs>
    ${p('M20 9 Q36 11 36 29 Q36 47 20 48 Q4 47 4 29 Q4 11 20 9 Z', `url(#${t}b)`, L(2.2))}
    ${[17, 25, 33, 41].map((y) => ln(`M${5 + Math.abs(y - 29) * 0.12} ${y} Q20 ${y + 2.5} ${35 - Math.abs(y - 29) * 0.12} ${y}`, '#263015', 1.6)).join('')}
    ${[12, 20, 28].map((x) => ln(`M${x} 11 Q${x + (x - 20) * 0.25} 29 ${x} 47`, '#263015', 1.4)).join('')}
    ${p('M10 15 Q14 12 18 12', 'none', 'stroke="#dce8a8" stroke-width="2" stroke-linecap="round" opacity="0.7"')}
    ${r(9, 9.5, 22, 4.5, '#ffd25a', 1.5, L(1.6))}${ln('M11 11.2 L29 11.2', '#fff2b0', 1)}
    ${fuse(t, 20, 3)}`,
  },
  prox: {
    w: 44, h: 32,
    svg: (t = 'np') => `
    <defs>${lg(`${t}d`, '#4a525c', '#8d96a1', '#30353c')}${rg(`${t}led`, '#ffd0c8', '#ff3b2a', '#8a0f08')}</defs>
    ${p('M3 22 L41 22 L39 29 Q38 30 36 30 L8 30 Q6 30 5 29 Z', '#2a2e33', L(2))}
    ${p('M5 23 Q6 9 22 7 Q38 9 39 23 Z', `url(#${t}d)`, L(2.2))}
    ${[11, 17, 27, 33].map((x) => ln(`M${x} ${23 - Math.abs(x - 22) * 0.05} L${x + (x - 22) * 0.08} ${11 + Math.abs(x - 22) * 0.45}`, '#252a30', 1.2)).join('')}
    ${ln('M10 13 Q16 9 22 9', '#dfe5ea', 1.6)}
    ${r(5, 23, 34, 4.5, '#ffd25a', 1.2, L(1.2))}
    ${[8, 13, 18, 23, 28, 33].map((x) => p(`M${x} 23.2 l3 0 l-2.5 4.1 l-3 0 Z`, '#25282d', 'stroke="none"')).join('')}
    ${c(22, 13, 4, `url(#${t}led)`, L(1.6))}${c(20.8, 11.8, 1.1, '#ffffff', 'stroke="none"')}
    ${r(30, 3, 2.4, 8, '#3a3f46', 1, L(1.2))}${c(31.2, 2.6, 1.8, '#9aa3ad', L(1))}`,
  },
  gas: {
    w: 40, h: 54,
    svg: (t = 'ng') => `
    <defs>${lg(`${t}b`, '#4a525c', '#9aa3ad', '#353a41')}${lg(`${t}sp`, '#6f767f', '#c9d0d6', '#59606a')}${lg(`${t}cap`, '#3a3f46', '#6a717b', '#2a2e33')}${lg(`${t}band`, '#8aa31c', '#d4ef4a', '#7a9214')}</defs>
    ${r(8, 12, 24, 40, `url(#${t}b)`, 5, L(2.2))}
    ${r(7, 20, 26, 9, `url(#${t}band)`, 1.5, L(1.6))}
    ${r(9, 12, 22, 4, '#9cc21f', 2, L(1.4))}
    ${r(7, 40, 26, 5, '#2a2e33', 1.5, L(1.4))}
    ${[12, 17, 22, 27].map((x) => c(x + 0.5, 32, 1.2, '#22262b', 'stroke="none"')).join('')}
    ${ln('M12 14 L12 50', '#e3e8ec', 1.6)}
    ${[13, 19, 25].map((x) => p(`M${x} 23 l3 0 l-1.5 3 Z`, '#2a3008', 'stroke="none"')).join('')}
    ${fuse(t, 20, 5)}`,
  },
};
