// Our own trooper character, drawn as separate rig parts at the game's rig-pixel sizes.
// The palette lets the same drawing produce several looks (skin tone, helmet, uniform).
const O = '#15171c';
const L = (w = 2) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const c = (x, y, rad, fill, s = L(1.4)) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${s}/>`;
const ln = (d, col, w = 1.2) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const vg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.45" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
const hg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="0.5" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;

export const LOOKS = {
  trooper: {
    skin: ['#e0a878', '#c98b5a', '#9c6438'], helm: ['#73843f', '#56652c', '#3a451c'],
    cloth: ['#6c7b45', '#55623a', '#3e4a2a'], vest: ['#4f5a36', '#3d4629', '#2a311b'],
    glove: '#2c3036', boot: ['#5a4634', '#3e3024'], brow: '#2a1e16', lens: ['#9fe3ff', '#2f7fb0'], patch: '#b9e22c',
    gear: 'helmet', name: 'Trooper',
  },
  ranger: {
    skin: ['#f3c9a5', '#dca883', '#b07e5a'], helm: ['#dcc48e', '#bca066', '#8a7040'],
    cloth: ['#d2ba8a', '#b49d6c', '#87734b'], vest: ['#a48d5e', '#86714a', '#5c4c30'],
    glove: '#3a3026', boot: ['#8a6a48', '#5e4630'], brow: '#5a3a22', lens: ['#ffd98a', '#c87a2a'], patch: '#e8564a',
    hair: '#6a4426', gear: 'cap', name: 'Ranger',
  },
  ghost: {
    skin: ['#a8703f', '#83502c', '#5a331a'], helm: ['#585e68', '#40454d', '#2a2e33'],
    cloth: ['#8e949d', '#6f757e', '#4f545c'], vest: ['#4e535b', '#3a3e45', '#26292e'],
    glove: '#22252a', boot: ['#3e4046', '#26282c'], brow: '#140c08', lens: ['#a6f0ff', '#2a8fa0'], patch: '#4ad3d3',
    hair: '#17110d', beard: true, gear: 'bandana', name: 'Ghost',
  },
  viper: {
    skin: ['#eab890', '#d0966a', '#a46c44'], helm: ['#c0504a', '#93332d', '#5c1c18'],
    cloth: ['#50535b', '#3a3d44', '#26282d'], vest: ['#63332f', '#4a2522', '#301715'],
    glove: '#2c3036', boot: ['#4a3a30', '#2e241e'], brow: '#2a1a12', lens: ['#ffe08a', '#d08a1a'], patch: '#f2a93b',
    hair: '#2a1a12', gear: 'beret', name: 'Viper',
  },
  frost: {
    skin: ['#f8dcc6', '#e6bc9c', '#bb8e6e'], helm: ['#f2f4f6', '#d2d8de', '#9ea6af'],
    cloth: ['#e4e9ee', '#c5cdd5', '#97a1ab'], vest: ['#8f9aa5', '#707a85', '#505964'],
    glove: '#3a4048', boot: ['#5a6068', '#3a3f46'], brow: '#7a5638', lens: ['#ffc27a', '#d9682a'], patch: '#3d8bf0',
    hair: '#c98a4a', gear: 'beanie', name: 'Frost',
  },
};

// Headgear drawn over the head; the helmet keeps a chin strap, the rest show some hair.
function gear(P, t) {
  const H = `url(#${t}hm)`;
  const lens = `${ln('M6 17 Q27 11 48 17', O, 4.2)}${ln('M6 17 Q27 11 48 17', '#3a3f47', 2.2)}
  ${r(17, 11, 10, 8, '#2c3036', 3, L(1.6))}${r(29, 11, 10, 8, '#2c3036', 3, L(1.6))}
  ${r(18.6, 12.4, 6.8, 5.2, `url(#${t}ln)`, 2.4, 'stroke="none"')}${r(30.6, 12.4, 6.8, 5.2, `url(#${t}ln)`, 2.4, 'stroke="none"')}
  ${ln('M20 13.6 l2 0', '#ffffff', 1.2)}${ln('M32 13.6 l2 0', '#ffffff', 1.2)}`;
  const hairTop = (y = 22) => p(`M10 ${y + 6} Q9 ${y - 6} 27 ${y - 8} Q45 ${y - 6} 44 ${y + 6} L44 ${y + 3} Q27 ${y - 1} 10 ${y + 3} Z`, P.hair || '#2a1e16', L(1.8));
  switch (P.gear) {
    case 'cap':
      return `${hairTop(24)}
      ${p('M8 24 Q8 8 27 7 Q46 8 46 24 Q27 20 8 24 Z', H, L(2.2))}
      ${p('M30 22 Q46 19 54 23 Q53 27 46 26 Q38 24 30 25 Z', P.helm[2], L(2))}
      ${ln('M14 12 Q27 8 40 12', '#ffffff', 1.4).replace('/>', ' opacity="0.4"/>')}
      ${c(27, 7.5, 2, P.helm[1], L(1.2))}
      ${r(20, 13, 10, 6, P.patch, 1.2, L(1.1))}`;
    case 'bandana':
      return `${hairTop(24)}
      ${p('M9 26 Q9 12 27 10 Q45 12 45 26 Q27 22 9 26 Z', P.helm[1], L(2.2))}
      ${[14, 20, 26, 32, 38].map((x) => c(x, 17 + Math.abs(x - 27) * 0.06, 1, '#8a9099', 'stroke="none"')).join('')}
      ${ln('M10 24 Q27 20 44 24', P.helm[2], 1.6)}
      ${p('M8 20 Q1 22 -1 28 Q4 27 7 24 Q3 31 4 35 Q9 30 10 24 Z', P.helm[1], L(1.6))}`;
    case 'beret':
      return `${hairTop(25)}
      ${p('M6 24 Q2 14 14 9 Q30 3 46 11 Q52 16 46 20 Q30 19 12 25 Q7 27 6 24 Z', H, L(2.2))}
      ${ln('M8 23 Q26 18 46 19', P.helm[2], 2.2)}
      ${c(15, 17, 3.4, '#f2c94c', L(1.2))}${c(15, 17, 1.4, '#c08a1a', 'stroke="none"')}
      ${ln('M18 10 Q30 6 42 11', '#ffffff', 1.4).replace('/>', ' opacity="0.3"/>')}`;
    case 'beanie':
      return `${hairTop(25)}
      ${p('M8 24 Q8 6 27 5 Q46 6 46 24 Z', H, L(2.2))}
      ${r(6, 19, 42, 8, P.helm[1], 3, L(2))}
      ${[11, 16, 21, 26, 31, 36, 41].map((x) => ln(`M${x} 20.5 v5`, P.helm[2], 1.2)).join('')}
      ${[16, 22, 28, 34, 40].map((x) => ln(`M${x - 3} ${10 + Math.abs(x - 27) * 0.2} l2 7`, P.helm[2], 1).replace('/>', ' opacity="0.7"/>')).join('')}
      ${c(27, 3.5, 4.4, P.patch, L(1.6))}
      ${lens.replace(/M6 17 Q27 11 48 17/g, 'M6 15 Q27 9 48 15')}`;
    default:
      return `${ln('M10 28 L13 44 Q20 50 26 49', O, 3)}${ln('M10 28 L13 44 Q20 50 26 49', '#3a3f47', 1.4)}
      ${p('M5 27 Q4 6 27 4 Q50 6 49 27 Q49 30 45 29.5 Q27 25 9 29.5 Q5 30 5 27 Z', H, L(2.2))}
      ${ln('M12 10 Q26 5 40 9', '#ffffff', 1.6).replace('/>', ' opacity="0.35"/>')}
      ${ln('M7 26 Q27 22 47 26', P.helm[2], 1.4)}
      ${[16, 24, 32, 40].map((x) => c(x, 25.2 - Math.abs(x - 28) * 0.08, 0.9, P.helm[2], 'stroke="none"')).join('')}
      ${lens}`;
  }
}

// Head, facing right-ish. mood: 'idle' | 'focus' | 'hurt'
function head(P, t, mood) {
  const S = P.skin;
  const eyes = mood === 'hurt'
    ? ln('M23 33 l4 2 l-4 2', O, 1.8) + ln('M37 33 l-4 2 l4 2', O, 1.8)
    : mood === 'focus'
      ? `${p('M21 32 Q25 30 29 32 Q25 35 21 32 Z', '#ffffff', L(1.4))}${p('M33 32 Q37 30 41 32 Q37 35 33 32 Z', '#ffffff', L(1.4))}${c(26.5, 32.4, 1.5, O, 'stroke="none"')}${c(38.5, 32.4, 1.5, O, 'stroke="none"')}`
      : `${p('M21 32 Q25 28 29 32 Q25 36 21 32 Z', '#ffffff', L(1.4))}${p('M33 32 Q37 28 41 32 Q37 36 33 32 Z', '#ffffff', L(1.4))}${c(26.4, 32, 2, O, 'stroke="none"')}${c(38.4, 32, 2, O, 'stroke="none"')}${c(27, 31.2, 0.6, '#ffffff', 'stroke="none"')}${c(39, 31.2, 0.6, '#ffffff', 'stroke="none"')}`;
  const brows = mood === 'hurt'
    ? ln('M20 27 L29 29', P.brow, 2.6) + ln('M42 27 L33 29', P.brow, 2.6)
    : mood === 'focus'
      ? ln('M20 26.5 L29 29.5', P.brow, 2.8) + ln('M42 26.5 L33 29.5', P.brow, 2.8)
      : ln('M20 27 L29 28', P.brow, 2.6) + ln('M42 27 L33 28', P.brow, 2.6);
  const mouth = mood === 'hurt'
    ? p('M27 43 Q31 39 36 43 Q31 46 27 43 Z', '#5a2a22', L(1.4))
    : mood === 'focus'
      ? `${r(26, 41.5, 11, 4, '#ffffff', 1.5, L(1.3))}${ln('M29.5 41.6 v3.8 M33 41.6 v3.8', O, 0.8)}`
      : ln('M27 42.5 Q31.5 45 36 42', O, 1.6);
  return `
  <defs>${vg(`${t}sk`, S[0], S[1], S[2])}${vg(`${t}hm`, P.helm[0], P.helm[1], P.helm[2])}${hg(`${t}ln`, P.lens[0], P.lens[1], P.lens[0])}</defs>
  <!-- ears -->
  ${c(9, 33, 4, S[1], L(1.6))}${c(45, 33, 4, S[1], L(1.6))}
  <!-- face -->
  ${p('M11 24 L43 24 L44 40 Q43 50 33 51 L21 51 Q11 50 10 40 Z', `url(#${t}sk)`, L(2.2))}
  ${p('M12 41 Q13 49 21 50 L33 50 Q41 49 42 41 Q36 46 27 46 Q18 46 12 41 Z', S[2], 'stroke="none" opacity="0.35"')}
  ${c(17, 39, 2.6, '#e5786a', 'stroke="none" opacity="0.35"')}${c(41, 39, 2.6, '#e5786a', 'stroke="none" opacity="0.35"')}
  ${brows}${eyes}
  ${p('M32 34 Q34 38 32 39.5', 'none', `stroke="${S[2]}" stroke-width="1.6" fill="none" stroke-linecap="round"`)}
  ${mouth}
  ${P.beard ? p('M12 40 Q13 50 21 51 L33 51 Q41 50 42 40 Q40 47 33 47.5 L21 47.5 Q14 47 12 40 Z', P.brow, 'stroke="none" opacity="0.55"') : ''}
  ${gear(P, t)}
  `;
}

function body(P, t) {
  return `
  <defs>${vg(`${t}cl`, P.cloth[0], P.cloth[1], P.cloth[2])}${vg(`${t}vs`, P.vest[0], P.vest[1], P.vest[2])}${vg(`${t}sk`, P.skin[0], P.skin[1], P.skin[2])}</defs>
  <!-- shirt -->
  ${r(1.5, 1.5, 36, 28, `url(#${t}cl)`, 6, L(2))}
  <!-- neck and collar -->
  ${p('M14 1.5 L25 1.5 L22 7 L17 7 Z', `url(#${t}sk)`, L(1.4))}
  ${p('M11 1.5 L16 8 L19.5 4 Z', P.cloth[0], L(1.4))}${p('M28 1.5 L23 8 L19.5 4 Z', P.cloth[0], L(1.4))}
  <!-- plate carrier -->
  ${p('M5 6 L14 6 L19.5 11 L25 6 L34 6 Q36 6 36 9 L36 26 L3 26 L3 9 Q3 6 5 6 Z', `url(#${t}vs)`, L(1.8))}
  ${ln('M6 8.4 L13.4 8.4 M26 8.4 L33 8.4', '#7d8a5a', 1)}
  <!-- mag pouches -->
  ${[6, 15.5, 25].map((x) => `${r(x, 14, 8, 10, P.vest[1], 1.5, L(1.4))}${r(x - 0.4, 13, 8.8, 4, P.vest[0], 1.5, L(1.3))}${c(x + 4, 15, 0.8, '#1d2214', 'stroke="none"')}`).join('')}
  <!-- shoulder patch and radio -->
  ${r(28, 8.5, 6, 4, P.patch, 1, L(1))}
  ${r(4.5, 8, 4, 6, '#2c3036', 1, L(1.1))}${ln('M6.5 8 V4.5', O, 1.2)}
  `;
}

function arm(P, t) {
  return `
  <defs>${hg(`${t}cl`, P.cloth[2], P.cloth[0], P.cloth[2])}</defs>
  ${r(2.5, 0.5, 12, 32, `url(#${t}cl)`, 5.5, L(1.8))}
  ${r(2, 2, 13, 7, P.vest[1], 3, L(1.4))}
  ${r(4, 3.2, 4.5, 3.2, P.patch, 0.8, L(0.8))}
  ${r(2.5, 16, 12, 6, '#2c3036', 2.6, L(1.4))}
  ${ln('M5 25 L12 25', P.cloth[2], 1.2)}${ln('M5 29 L12 29', P.cloth[2], 1.2)}
  `;
}

function hand(P, t) {
  return `
  <defs>${vg(`${t}sk`, P.skin[0], P.skin[1], P.skin[2])}</defs>
  ${p('M3 4 Q3 1.5 6 1.5 L12 1.5 Q15 1.5 15 4.5 L15 10 Q15 13.5 11 13.5 L6 13.5 Q3 13.5 3 10 Z', P.glove, L(1.8))}
  ${[5, 8.2, 11.4].map((x) => r(x, 10.4, 2.8, 3, `url(#${t}sk)`, 1.2, L(0.9))).join('')}
  ${r(4.6, 3, 9, 3.2, '#4a505a', 1.4, L(1))}
  `;
}

// Boot with a jet unit strapped to the heel; the nozzle opens at the bottom left
// (local 4.5, 23), which is where combat.js bootNozzles() puts the flame.
function leg(P, t) {
  return `
  <defs>${hg(`${t}cl`, P.cloth[2], P.cloth[0], P.cloth[2])}${vg(`${t}bt`, P.boot[0], P.boot[1], P.boot[1])}
    <linearGradient id="${t}jm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3e454e"/><stop offset="0.45" stop-color="#c9d1d9"/><stop offset="1" stop-color="#4a525c"/></linearGradient>
    <linearGradient id="${t}jn" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a2f35"/><stop offset="0.5" stop-color="#8a939e"/><stop offset="1" stop-color="#22262b"/></linearGradient></defs>
  ${r(5, 0.5, 13, 14, `url(#${t}cl)`, 3, L(1.8))}
  ${r(5.5, 5.5, 12, 5, '#2c3036', 2.2, L(1.3))}
  ${p('M5 12.5 L18 12.5 L18 16.5 L20.4 17.4 Q21 20.4 18.6 20.6 L5 20.6 Q3.6 20.6 3.6 19 L3.6 14 Q3.6 12.5 5 12.5 Z', `url(#${t}bt)`, L(1.7))}
  ${ln('M4.6 19 L19.6 19', '#1a1410', 1.2)}
  ${ln('M8 14.6 L15 14.6', '#8a6e52', 0.9)}
  <!-- heel jet unit -->
  ${r(0.8, 11, 7.4, 9.6, `url(#${t}jm)`, 2, L(1.5))}
  ${ln('M1.6 13.6 L7.4 13.6', '#2c3036', 1)}
  ${`<circle cx="4.5" cy="16.8" r="1.2" fill="#ffb347" stroke="${O}" stroke-width="0.7"/>`}
  ${p('M2.4 20.4 L6.6 20.4 L7.6 23 L1.4 23 Z', `url(#${t}jn)`, L(1.3))}
  `;
}

// Part sizes match the old sprites so the rig code keeps its proportions.
export const PARTS = {
  head: { w: 52, h: 54, svg: (P, t) => head(P, t, 'idle') },
  head_focus: { w: 52, h: 53, svg: (P, t) => head(P, t, 'focus') },
  head_hurt: { w: 52, h: 53, svg: (P, t) => head(P, t, 'hurt') },
  body_front: { w: 39, h: 31, svg: body },
  arm: { w: 17, h: 33, svg: arm },
  hand: { w: 17, h: 15, svg: hand },
  leg: { w: 21, h: 23, svg: leg },
};
