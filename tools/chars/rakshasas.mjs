// Original thick-ink cartoon SVG parts for the four rakshasa bot looks (no gore).
const O = '#15171c';
const L = (w = 2) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const c = (x, y, rad, fill, s = L(1.4)) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${s}/>`;
const ln = (d, col, w = 1.2) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const vg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.52" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
const hg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="0.5" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
const rg = (id, a, b, cc) => `<radialGradient id="${id}" cx="0.4" cy="0.35" r="0.72"><stop offset="0" stop-color="${a}"/><stop offset="0.55" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></radialGradient>`;

export const RAKSHASA_LOOKS = {
  rakshasa_soldier: {
    name: 'Rakshasa Soldier', style: 'soldier',
    skin: ['#b43c36', '#842422', '#4c1110'],
    armour: ['#d49246', '#985c22', '#58320e'],
    helm: ['#7c8692', '#505863', '#2b3038'],
    eye: '#ffe066', tusk: '#f5edd6', cloth: '#5a1e20',
  },
  rakshasa_archer: {
    name: 'Rakshasa Archer', style: 'archer',
    skin: ['#56844e', '#365a32', '#1d341a'],
    armour: ['#7a5838', '#523820', '#2e1e0e'],
    helm: ['#3a4e34', '#253422', '#141e12'],
    eye: '#ffb442', tusk: '#f0e7ce', cloth: '#2c4028',
  },
  rakshasa_brute: {
    name: 'Rakshasa Brute', style: 'brute',
    skin: ['#807494', '#584c6c', '#342c42'],
    armour: ['#88909c', '#58606a', '#2e333a'],
    helm: ['#4c445a', '#302a3c', '#1c1724'],
    eye: '#ff643e', tusk: '#fff4da', cloth: '#3a3048',
  },
  rakshasa_mayavi: {
    name: 'Mayavi', style: 'mayavi',
    skin: ['#404c6e', '#28304a', '#14182a'],
    armour: ['#8444d6', '#56249a', '#2e0e5c'],
    helm: ['#3e2262', '#261342', '#130824'],
    eye: '#dc80ff', tusk: '#ebe3f6', cloth: '#301954',
  },
};

function eyes(P, mood) {
  if (mood === 'hurt') return ln('M21 32 l4.5 2 l-4.5 2', P.eye, 2) + ln('M38 32 l-4.5 2 l4.5 2', P.eye, 2);
  const topY = mood === 'focus' ? 29.2 : 27.6;
  return `
    ${p(`M20 31 Q24.5 ${topY} 29.5 31.2 Q24.5 34.8 20 31 Z`, '#120a0e', L(1.3))}
    ${p(`M32 31.2 Q37 ${topY} 41.5 31 Q37 34.8 32 31.2 Z`, '#120a0e', L(1.3))}
    ${c(25.2, 31.2, 1.9, P.eye, 'stroke="none"')}
    ${c(37.2, 31.2, 1.9, P.eye, 'stroke="none"')}
    ${c(25.8, 30.5, 0.7, '#ffffff', 'stroke="none"')}${c(37.8, 30.5, 0.7, '#ffffff', 'stroke="none"')}`;
}

function head(P, t, mood) {
  const defs = `<defs>${rg(`${t}sk`, P.skin[0], P.skin[1], P.skin[2])}${vg(`${t}hm`, P.helm[0], P.helm[1], P.helm[2])}${vg(`${t}ar`, P.armour[0], P.armour[1], P.armour[2])}</defs>`;
  let s = defs;
  // Sharp pointed rakshasa ears with inner shading
  s += p('M10 28 L2 24 L8.5 36 Z', P.skin[1], L(1.6)) + ln('M8.5 30 L5 28', P.skin[2], 1.2);
  s += p('M44 28 L52 24 L45.5 36 Z', P.skin[1], L(1.6)) + ln('M45.5 30 L49 28', P.skin[2], 1.2);

  // Sculpted angular jaw & cheekbones
  const jaw = P.style === 'brute'
    ? 'M9 22 L45 22 L47 36 L44 45 Q40 52 33 52.5 L21 52.5 Q14 52 10 45 L7 36 Z'
    : 'M11 22 L43 22 L45 35 L42 44 Q38 51 32 51.5 L22 51.5 Q16 51 12 44 L9 35 Z';
  s += p(jaw, `url(#${t}sk)`, L(2.2));
  // Chin / jaw shadow
  s += p('M13 43 Q17 50 23 51 L31 51 Q37 50 41 43 Q35 48 27 48 Q19 48 13 43 Z', P.skin[2], 'stroke="none" opacity="0.45"');
  // Scowling brow ridge + nose ridge
  s += p('M18 25.5 L29.5 29.2 L28.8 30.8 L18.5 27.6 Z', O, 'stroke="none"');
  s += p('M43.5 25.5 L32 29.2 L32.7 30.8 L43 27.6 Z', O, 'stroke="none"');
  s += eyes(P, mood);
  s += ln('M29.5 35 Q31.5 37 33 35.5', P.skin[2], 1.4);

  // Snarl & curved ivory tusks
  s += p('M23 41.2 Q30.5 38.2 38.5 41.2 L37.5 45.8 Q30.5 47 23.5 45.8 Z', '#220e12', L(1.4));
  const th = P.style === 'brute' ? 8.5 : 5.5;
  s += p(`M22.5 44.5 Q23 ${44 - th * 0.6} 25 ${44 - th} L27.5 44.5 Z`, P.tusk, L(1.2));
  s += p(`M34.5 44.5 L37 ${44 - th} Q39 ${44 - th * 0.6} 39.5 44.5 Z`, P.tusk, L(1.2));

  // Horns & sculpted headgear per class (no floating parts!)
  if (P.style === 'soldier') {
    s += p('M12 18 L6.5 6.5 L17 14 Z', '#e2d6be', L(1.6)) + p('M42 18 L47.5 6.5 L37 14 Z', '#e2d6be', L(1.6));
    s += p('M6.5 26 Q7 7 27 5 Q47 7 47.5 26 L44 27 Q27 22 10 27 Z', `url(#${t}hm)`, L(2.2));
    s += ln('M13 11 Q27 7 41 11', '#ffffff', 1.2).replace('/>', ' opacity="0.28"/>');
    s += p('M23.5 5.5 L30.5 5.5 L29 24 L25 24 Z', `url(#${t}ar)`, L(1.4));
    s += ln('M9 24.5 Q27 20 45 24.5', P.armour[0], 1.5);
  } else if (P.style === 'archer') {
    s += p('M4 42 Q2 17 12 8 Q27 2 42 8 Q52 17 50 42 Q46 27 42 23 Q27 19 12 23 Q8 27 4 42 Z', `url(#${t}hm)`, L(2.2));
    s += ln('M12 12 Q27 6 42 12', '#ffffff', 1.1).replace('/>', ' opacity="0.18"/>');
    s += p('M16 14 L12.5 5.5 L20.5 11.5 Z', '#e2d6be', L(1.4)) + p('M38 14 L41.5 5.5 L33.5 11.5 Z', '#e2d6be', L(1.4));
    s += p('M24.5 21.5 L29.5 21.5 L27 25 Z', P.armour[0], L(1));
  } else if (P.style === 'brute') {
    // Big curved horns + spiked iron brow band (center spike anchored directly on the band!)
    s += p('M12 20 Q1.5 10 6 2.5 Q12 8.5 18.5 16 Z', '#ece0c6', L(1.8));
    s += p('M42 20 Q52.5 10 48 2.5 Q41.5 8.5 35.5 16 Z', '#ece0c6', L(1.8));
    s += p('M9 20 Q27 15.5 45 20 L45 25.5 Q27 21 9 25.5 Z', `url(#${t}hm)`, L(1.9));
    // Center iron crest spike sitting cleanly ON the brow band
    s += p('M23.5 18 L27 7.5 L30.5 18 Z', '#b8c0c8', L(1.5));
    s += ln('M12 23 L42 23', P.armour[0], 1.2);
  } else {
    // Mayavi: tall mystic horned crown-collar & glowing third-eye jewel
    s += p('M13 18 L7.5 4.5 L18.5 14 Z', '#b498dc', L(1.6)) + p('M41 18 L46.5 4.5 L35.5 14 Z', '#b498dc', L(1.6));
    s += p('M9.5 24 Q10 8 27 6.5 Q44 8 44.5 24 Q27 19.5 9.5 24 Z', `url(#${t}hm)`, L(2));
    s += p('M21 12 L27 4 L33 12 L29 19 L25 19 Z', `url(#${t}ar)`, L(1.5));
    s += c(27, 15.5, 2.8, P.eye, L(1.1)) + c(26.2, 14.6, 0.9, '#ffffff', 'stroke="none"');
  }
  return s;
}

function body(P, t) {
  const defs = `<defs>${vg(`${t}sk`, P.skin[0], P.skin[1], P.skin[2])}${vg(`${t}ar`, P.armour[0], P.armour[1], P.armour[2])}</defs>`;
  const brute = P.style === 'brute';
  const sw = brute ? 37 : 34;
  const ww = brute ? 31 : 27;
  const xL = (39 - sw) / 2;
  const xR = xL + sw;
  const wL = (39 - ww) / 2;
  const wR = wL + ww;
  let s = defs;

  // Muscular rakshasa torso
  s += p(`M${xL + 2} 3 Q19.5 0.5 ${xR - 2} 3 Q${xR + 1} 10 ${wR} 21 L${wL} 21 Q${xL - 1} 10 ${xL + 2} 3 Z`, `url(#${t}sk)`, L(2));

  if (P.style === 'soldier') {
    // Sculpted bronze chestplate, shoulder pauldrons & chest buckle
    s += p(`M${xL + 2} 3.5 Q19.5 6 ${xR - 2} 3.5 L${wR - 0.5} 20 Q19.5 23 ${wL + 0.5} 20 Z`, `url(#${t}ar)`, L(1.8));
    s += p(`M${xL - 0.5} 4 Q${xL + 4} 1.5 ${xL + 8} 6 L${xL + 2} 10 Z`, P.helm[1], L(1.3));
    s += p(`M${xR + 0.5} 4 Q${xR - 4} 1.5 ${xR - 8} 6 L${xR - 2} 10 Z`, P.helm[1], L(1.3));
    s += ln(`M${xL + 6} 8.5 Q19.5 11 ${xR - 6} 8.5 M19.5 6 L19.5 20.5`, P.armour[2], 1.5);
    s += c(19.5, 12, 2.2, P.helm[0], L(1));
  } else if (P.style === 'archer') {
    // Leather scout jerkin, quiver arrows peeking over shoulder, cross-strap
    s += p(`M${xL + 2.5} 3 Q19.5 5 ${xR - 2.5} 3 L${wR} 21 L${wL} 21 Z`, `url(#${t}ar)`, L(1.7));
    s += ln('M6 3.5 L12 0.5 M9 4.5 L15 1.5 M12 5.5 L17 2.5', '#e8c45a', 2);
    s += p(`M${xL + 3} 3 L${xL + 8} 2.5 L${wR - 1} 20 L${wR - 6} 21 Z`, P.cloth, L(1.4));
    s += c(19.5, 11.5, 1.8, '#c89442', L(0.9));
  } else if (P.style === 'brute') {
    // Heavy spiked shoulder-caps & riveted iron chest bands
    s += p(`M${xL + 1.5} 4 L${xR - 1.5} 4 L${wR} 21 L${wL} 21 Z`, `url(#${t}ar)`, L(1.8));
    s += [8.5, 13.5, 18].map((y) => ln(`M${wL + 2} ${y} L${wR - 2} ${y}`, '#25282e', 1.9)).join('');
    s += p(`M${xL + 2} 4 L${xL + 7} 3 L${wR - 2} 20 L${wR - 6} 21 Z`, P.cloth, L(1.3));
    s += c(19.5, 12.5, 2.5, '#b8c0c8', L(1.1));
  } else {
    // Mayavi: layered mystic robes & glowing arcane collar
    s += p(`M${xL + 2} 3 Q19.5 0.5 ${xR - 2} 3 L${wR + 1} 21 L${wL - 1} 21 Z`, P.cloth, L(2));
    s += p(`M${xL + 5} 2.5 L19.5 14.5 L${xR - 5} 2.5 L${wR - 2} 22 L${wL + 2} 22 Z`, `url(#${t}ar)`, L(1.6));
    s += c(19.5, 13.2, 2.6, P.eye, L(1)) + c(19, 12.5, 0.8, '#ffffff', 'stroke="none"');
  }

  // Sculpted waist cloth / armor skirt
  s += p(`M${wL - 1} 19.5 Q19.5 21.5 ${wR + 1} 19.5 L${wR + 2} 29 Q19.5 30.5 ${wL - 2} 29 Z`, P.cloth, L(1.8));
  s += p(`M${wL} 19.8 Q19.5 21.5 ${wR} 19.8 L${wR} 22.8 Q19.5 24 ${wL} 22.8 Z`, P.armour[1], L(1.2));
  return s;
}

function arm(P, t) {
  const defs = `<defs>${hg(`${t}sk`, P.skin[2], P.skin[0], P.skin[2])}${hg(`${t}ar`, P.armour[2], P.armour[0], P.armour[2])}</defs>`;
  return `${defs}
  ${p('M3.5 6 Q3.5 0.5 8.5 0.5 Q13.5 0.5 13.5 6 L14.2 13 Q14.2 18 12.6 22 L12.4 31 Q8.5 32.5 4.6 31 L4.4 22 Q2.8 18 2.8 13 Z', `url(#${t}sk)`, L(1.8))}
  ${p('M1.5 3 Q8.5 0.5 15.5 3 L14.5 10 Q8.5 12 2.5 10 Z', `url(#${t}ar)`, L(1.5))}
  ${p('M3.2 22 Q8.5 23.5 13.8 22 L13.2 28 Q8.5 29.2 3.8 28 Z', `url(#${t}ar)`, L(1.4))}`;
}

function hand(P, t) {
  const defs = `<defs>${vg(`${t}sk`, P.skin[0], P.skin[1], P.skin[2])}</defs>`;
  return `${defs}
  ${p('M3.5 4.2 Q3.5 1.5 6.5 1.5 L12 1.5 Q15 1.5 15 4.5 L14.8 10 Q14.5 13.5 10.8 13.5 L6 13.5 Q3.2 13.5 3.2 10 Z', `url(#${t}sk)`, L(1.8))}
  ${r(3.2, 1.5, 11.6, 3.4, P.armour[1], 1.2, L(1.1))}
  ${ln('M6.5 8.5 L6.5 12.2 M9.5 8.5 L9.5 12.5 M12.2 8.5 L12.2 12.2', P.skin[2], 1.1)}`;
}

function leg(P, t) {
  const defs = `<defs>${hg(`${t}sk`, P.skin[2], P.skin[0], P.skin[2])}${vg(`${t}ar`, P.armour[0], P.armour[1], P.armour[2])}</defs>`;
  return `${defs}
  ${p('M4.5 1.5 Q11 0 17.5 1.5 L16.8 11 Q11 12.2 5.2 11 Z', P.cloth, L(1.7))}
  ${p('M6 10.5 L16 10.5 L15.5 15 L6.5 15 Z', `url(#${t}sk)`, L(1.5))}
  ${p('M4.8 14 L17.6 14 L20.4 17.8 Q21 20.8 18.4 21 L5 21 Q3.6 21 3.6 19.2 L3.6 15.5 Q3.6 14 4.8 14 Z', `url(#${t}ar)`, L(1.7))}
  ${ln('M5 18.8 L19.2 18.8', P.armour[2], 1.2)}`;
}

export const RAKSHASA_PARTS = {
  head: { w: 52, h: 54, svg: (P, t) => head(P, t, 'idle') },
  head_focus: { w: 52, h: 53, svg: (P, t) => head(P, t, 'focus') },
  head_hurt: { w: 52, h: 53, svg: (P, t) => head(P, t, 'hurt') },
  body_front: { w: 39, h: 31, svg: body },
  arm: { w: 17, h: 33, svg: arm },
  hand: { w: 17, h: 15, svg: hand },
  leg: { w: 21, h: 23, svg: leg },
};
