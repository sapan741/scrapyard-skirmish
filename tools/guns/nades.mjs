// Throwables art: Shila (boulder), Naag Paash (serpent rope trap) and Dhoom Kalash (smoke pot).
const O = '#07080a';
const L = (w = 2) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const c = (x, y, rad, fill, s = L(1.6)) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${s}/>`;
const ln = (d, col, w = 1.4) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rg = (id, a, b, cc) => `<radialGradient id="${id}" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="${a}"/><stop offset="0.5" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></radialGradient>`;
const lg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="0.45" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;

export const NADES = {
  // Shila (craggy boulder with golden fracture glint)
  frag: {
    w: 44, h: 44,
    svg: (t = 'nf') => `
    <defs>${rg(`${t}b`, '#b9ab94', '#7a6d5a', '#483f33')}</defs>
    ${p('M14 6 L30 5 L40 16 L38 33 L26 40 L11 38 L4 24 L8 12 Z', `url(#${t}b)`, L(2.2))}
    ${p('M14 10 L26 9 L33 16 L24 18 L14 14 Z', '#d2c5ae', 'stroke="none" opacity="0.7"')}
    ${ln('M12 20 L22 25 L31 20 M22 25 L20 35', '#322b22', 1.8)}
    ${ln('M20 24 L25 22', '#ffcf5c', 1.4)}`,
  },
  // Naag Paash (coiled serpent-rope trap with amber core)
  prox: {
    w: 46, h: 32,
    svg: (t = 'np') => `
    <defs>${lg(`${t}r`, '#9e7036', '#d8a656', '#724d1f')}${rg(`${t}gem`, '#fff2b0', '#ff642e', '#94180a')}</defs>
    ${p('M4 21 Q23 12 42 21 Q43 29 23 30 Q3 29 4 21 Z', `url(#${t}r)`, L(2))}
    ${p('M8 16 Q23 8 38 16 Q38 22 23 23 Q8 22 8 16 Z', `url(#${t}r)`, L(1.8))}
    ${ln('M12 18 Q18 15 24 18 M26 18 Q31 15 35 18 M10 24 Q20 21 34 24', '#5c3c16', 1.4)}
    ${c(23, 14, 5, `url(#${t}gem)`, L(1.6))}
    ${c(21.5, 12.5, 1.3, '#ffffff', 'stroke="none"')}`,
  },
  // Dhoom Kalash (clay smoke pot)
  gas: {
    w: 42, h: 52,
    svg: (t = 'ng') => `
    <defs>${rg(`${t}b`, '#d97b4c', '#a84e26', '#612810')}${lg(`${t}c`, '#8aa31c', '#d4ef4a', '#7a9214')}</defs>
    ${p('M14 14 Q30 14 37 28 Q38 46 21 49 Q4 46 5 28 Q12 14 14 14 Z', `url(#${t}b)`, L(2.2))}
    ${r(12, 8, 18, 7, '#8c3b1a', 2, L(1.8))}
    ${r(9, 25, 24, 7, `url(#${t}c)`, 1.5, L(1.4))}
    ${p('M15 4 Q21 0 27 4 L25 9 L17 9 Z', '#dce4c8', L(1.6))}
    ${ln('M12 20 Q16 17 20 18', '#f0a67e', 1.6)}`,
  },
};
