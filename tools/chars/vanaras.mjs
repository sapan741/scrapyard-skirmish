// Original thick-ink cartoon SVG parts for the six playable vanara characters.
const O = '#15171c';
const L = (w = 2) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const c = (x, y, rad, fill, s = L(1.4)) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${s}/>`;
const el = (cx, cy, rx, ry, fill, s = L(1.4)) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${s}/>`;
const ln = (d, col, w = 1.2) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const vg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.5" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
const hg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="0.5" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;

export const VANARA_LOOKS = {
  bali: {
    name: 'Bali', species: 'monkey', broad: true,
    fur: ['#e09a42', '#bd7624', '#824b12'],
    muzzle: ['#f6cfa0', '#e3ad72', '#b87f47'],
    sash: ['#d4322a', '#9c1e18'],
    dhoti: ['#c83228', '#8c1d16', '#5c100c'],
    gold: ['#ffe270', '#e8a828', '#9e680c'],
    gear: 'crown', brow: '#3a1e08', gem: '#e03636',
  },
  sugriva: {
    name: 'Sugriva', species: 'monkey', broad: false,
    fur: ['#cc5d38', '#a03e20', '#69230e'],
    muzzle: ['#f2c598', '#dca36d', '#ad7342'],
    sash: ['#f0b232', '#b87d14'],
    dhoti: ['#d48a28', '#9e6214', '#663c08'],
    gold: ['#ffe270', '#e8a828', '#9e680c'],
    gear: 'band', brow: '#2e140a',
  },
  angad: {
    name: 'Angad', species: 'monkey', broad: false,
    fur: ['#ebb968', '#cb923e', '#926220'],
    muzzle: ['#fae0b8', '#e6bd88', '#ba8c56'],
    sash: ['#3278d4', '#1d4f96'],
    dhoti: ['#3578cc', '#225496', '#143460'],
    gold: ['#ffe270', '#e8a828', '#9e680c'],
    gear: 'tuft_blue', brow: '#3a220c',
  },
  nala: {
    name: 'Nala', species: 'monkey', broad: false,
    fur: ['#d2a470', '#a97a49', '#734f2b'],
    muzzle: ['#f5d9b6', '#dfba8c', '#b3885a'],
    sash: ['#7d858e', '#555c64'],
    dhoti: ['#7d858e', '#585f68', '#393e44'],
    gold: ['#d8cfc0', '#a89f90', '#6e665a'],
    gear: 'builder', brow: '#2e1d0d',
  },
  neela: {
    name: 'Neela', species: 'monkey', broad: false,
    fur: ['#687c96', '#4a5c74', '#2e3a4c'],
    muzzle: ['#d8d4cc', '#b8b2a6', '#8a8278'],
    sash: ['#2aa4a0', '#196f6d'],
    dhoti: ['#289996', '#1a6b68', '#0e4240'],
    gold: ['#ffe270', '#e8a828', '#9e680c'],
    gear: 'teal_band', brow: '#182230',
  },
  jambavan: {
    name: 'Jambavan', species: 'bear', broad: true,
    fur: ['#4d4144', '#332a2c', '#1c1618'],
    muzzle: ['#f6f0e4', '#ded4c2', '#b0a490'],
    sash: ['#b85e24', '#7a3a12'],
    dhoti: ['#9c4b1c', '#6e3210', '#451d06'],
    gold: ['#c47d38', '#8a4c18', '#522a08'],
    gear: 'bear', brow: '#f0e8da',
  },
};

function eyes(P, mood) {
  if (mood === 'hurt') return ln('M22 33 l4 2 l-4 2', O, 1.8) + ln('M37 33 l-4 2 l4 2', O, 1.8);
  const lid = mood === 'focus' ? 30 : 27.8;
  const pr = mood === 'focus' ? 1.6 : 2.1;
  let s = `${p(`M20.5 32 Q24.5 ${lid} 28.5 32 Q24.5 35 20.5 32 Z`, '#ffffff', L(1.4))}${p(`M32.5 32 Q36.5 ${lid} 40.5 32 Q36.5 35 32.5 32 Z`, '#ffffff', L(1.4))}`;
  s += `${c(25.6, 32.1, pr, O, 'stroke="none"')}${c(37.6, 32.1, pr, O, 'stroke="none"')}`;
  if (mood !== 'focus') s += `${c(26.3, 31.1, 0.65, '#ffffff', 'stroke="none"')}${c(38.3, 31.1, 0.65, '#ffffff', 'stroke="none"')}`;
  return s;
}

function brows(P, mood) {
  const w = P.broad ? 2.8 : 2.3;
  if (mood === 'hurt') return ln('M19.5 27.5 L28.5 29.5', P.brow, w) + ln('M41.5 27.5 L32.5 29.5', P.brow, w);
  if (mood === 'focus') return ln('M19.5 26.5 L28.5 29.5', P.brow, w + 0.3) + ln('M41.5 26.5 L32.5 29.5', P.brow, w + 0.3);
  return ln('M19.5 27 Q24 25.4 28.5 27.5', P.brow, w) + ln('M32.5 27.5 Q37 25.4 41.5 27', P.brow, w);
}

function bearHead(P, t, mood) {
  const defs = `<defs>${vg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}${vg(`${t}mz`, P.muzzle[0], P.muzzle[1], P.muzzle[2])}</defs>`;
  let s = defs;
  // Round bear ears
  s += `${c(13, 14, 6.2, P.fur[1], L(2))}${c(13, 14, 3, P.fur[2], 'stroke="none"')}`;
  s += `${c(41, 14, 6.2, P.fur[1], L(2))}${c(41, 14, 3, P.fur[2], 'stroke="none"')}`;
  // Broad wise bear head
  s += p('M9 29 Q8 9 27 8 Q46 9 45 29 Q46 47 35 51 L19 51 Q8 47 9 29 Z', `url(#${t}fr)`, L(2.2));
  s += ln('M16 12 Q27 9 38 12', '#ffffff', 1.2).replace('/>', ' opacity="0.2"/>');
  // White muzzle & beard
  s += p('M12 37 Q17 31 27 32 Q37 31 42 37 Q42 50 32 51.5 L22 51.5 Q12 50 12 37 Z', `url(#${t}mz)`, L(1.8));
  s += p('M16 45 Q27 54 38 45 Q35 52.5 27 53 Q19 52.5 16 45 Z', P.muzzle[0], L(1.6));
  // Tilak mark on forehead
  s += p('M26.2 18 L27.8 18 L27.4 24 L26.6 24 Z', '#e8a828', 'stroke="none"');
  s += brows(P, mood) + eyes(P, mood);
  // Bear nose
  s += el(31, 37.5, 4.2, 2.8, '#1b1818', L(1.2)) + c(29.8, 36.8, 0.9, '#ffffff', 'stroke="none" opacity="0.45"');
  if (mood === 'hurt') s += p('M25.5 44 Q30 41 35 44 Q30 46.5 25.5 44 Z', '#5a2a22', L(1.3));
  else if (mood === 'focus') s += ln('M25 43.5 L35.5 43.5', O, 1.8);
  else s += ln('M25.5 43 Q30.5 46 35.5 42.5', O, 1.6);
  return s;
}

function monkeyHead(P, t, mood) {
  const defs = `<defs>${vg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}${vg(`${t}mz`, P.muzzle[0], P.muzzle[1], P.muzzle[2])}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}</defs>`;
  let s = defs;
  // Monkey ears
  s += `${c(8.5, 32, 5.2, P.muzzle[1], L(1.8))}${c(8.5, 32, 2.6, P.muzzle[2], 'stroke="none"')}`;
  s += `${c(45.5, 32, 5.2, P.muzzle[1], L(1.8))}${c(45.5, 32, 2.6, P.muzzle[2], 'stroke="none"')}`;
  // Fur head silhouette
  s += p('M10 28 Q9 10 27 9 Q45 10 44 28 Q45 45 36 49 L18 49 Q9 45 10 28 Z', `url(#${t}fr)`, L(2.2));
  // Face heart-shaped muzzle mask
  s += p('M13 30 Q14 23 22 24 Q27 26 27 28 Q27 26 32 24 Q40 23 41 30 L42 39 Q41 49 32 50 L22 50 Q13 49 12 39 Z', `url(#${t}mz)`, L(1.6));
  s += `${c(17.5, 39.5, 2.4, '#e5786a', 'stroke="none" opacity="0.3"')}${c(40, 39.5, 2.4, '#e5786a', 'stroke="none" opacity="0.3"')}`;
  s += brows(P, mood) + eyes(P, mood);
  // Monkey nose
  s += ln('M29.5 36.5 Q31.5 38.2 33.5 36.5', P.muzzle[2], 1.6);
  if (mood === 'hurt') s += p('M26 43 Q30.5 39.5 35.5 43 Q30.5 46 26 43 Z', '#5a2a22', L(1.4));
  else if (mood === 'focus') s += `${r(25.5, 41.5, 10.5, 4, '#ffffff', 1.4, L(1.2))}${ln('M29 41.6 v3.8 M32.5 41.6 v3.8', O, 0.8)}`;
  else s += ln('M26 42.5 Q30.8 45.2 35.5 42', O, 1.6);

  // Headgear
  if (P.gear === 'crown') {
    s += p('M12 22 L10 11 L18 16 L27 5 L36 16 L44 11 L42 22 Z', `url(#${t}gd)`, L(2));
    s += p('M12 20 Q27 17 42 20 L42 23.5 Q27 20.5 12 23.5 Z', P.gold[1], L(1.6));
    s += c(27, 15.5, 2.5, P.gem, L(1)) + c(17.5, 18.5, 1.4, P.gem, L(0.8)) + c(36.5, 18.5, 1.4, P.gem, L(0.8));
    s += ln('M23 9 L27 6.5 L31 9', '#ffffff', 1.1).replace('/>', ' opacity="0.7"/>');
  } else if (P.gear === 'band') {
    s += p('M11 20 Q27 16 43 20 L43 24.5 Q27 20.5 11 24.5 Z', `url(#${t}gd)`, L(1.7));
    s += c(27, 20.5, 2, '#f0e2a8', L(1));
  } else if (P.gear === 'tuft_blue') {
    s += p('M20 11 Q25 4 29 9 Q33 4 36 11 Z', P.fur[0], L(1.8));
    s += p('M11 20 Q27 16 43 20 L43 24.5 Q27 20.5 11 24.5 Z', P.sash[0], L(1.7));
    s += p('M11 21 Q5 22 4 28 Q7 28 10 24 Z', P.sash[1], L(1.4));
  } else if (P.gear === 'builder') {
    s += p('M11 20 Q27 16 43 20 L43 25 Q27 21 11 25 Z', P.sash[0], L(1.7));
    s += ln('M16 21.5 L38 21.5', '#b4bcc4', 1);
  } else if (P.gear === 'teal_band') {
    s += p('M11 20 Q27 16 43 20 L43 24.5 Q27 20.5 11 24.5 Z', P.sash[0], L(1.7));
    s += c(27, 20.5, 1.8, P.gold[0], L(0.9));
  }
  return s;
}

function head(P, t, mood) {
  return P.species === 'bear' ? bearHead(P, t, mood) : monkeyHead(P, t, mood);
}

function body(P, t) {
  const defs = `<defs>${vg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}${vg(`${t}mz`, P.muzzle[0], P.muzzle[1], P.muzzle[2])}${vg(`${t}dh`, P.dhoti[0], P.dhoti[1], P.dhoti[2])}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}</defs>`;
  const neck = p('M14 1.5 L25 1.5 L22 6 L17 6 Z', P.fur[1], L(1.3));
  const w = P.broad ? 36 : 32;
  const x0 = (39 - w) / 2;
  let s = defs;
  // Torso fur + chest highlight
  s += r(x0, 2, w, 27, `url(#${t}fr)`, 8, L(2));
  s += neck;
  s += p(`M${x0 + 6} 9 Q19.5 15 ${x0 + w - 6} 9 Q19.5 20 ${x0 + 6} 9 Z`, P.muzzle[1], 'stroke="none" opacity="0.45"');
  // Chest ornament
  if (P.species === 'bear') {
    // Mala / prayer beads
    for (let i = 0; i < 7; i++) {
      const bx = 11.5 + i * 2.7;
      const by = 6.5 + Math.sin((i / 6) * Math.PI) * 5;
      s += c(bx, by, 1.7, i % 2 ? '#8f471e' : '#c98838', L(0.9));
    }
  } else if (P.gear === 'crown') {
    // Bali's gold necklace and shoulder plates
    s += p(`M${x0 + 1} 4 Q${x0 + 6} 2 ${x0 + 9} 7 L${x0 + 2} 10 Z`, `url(#${t}gd)`, L(1.3));
    s += p(`M${x0 + w - 1} 4 Q${x0 + w - 6} 2 ${x0 + w - 9} 7 L${x0 + w - 2} 10 Z`, `url(#${t}gd)`, L(1.3));
    s += ln(`M11 6 Q19.5 14 28 6`, P.gold[0], 2.6);
    s += c(19.5, 10.5, 2.2, P.gem, L(0.9));
  } else {
    s += ln('M12 6 Q19.5 12 27 6', P.gold[1], 1.8);
  }
  // Diagonal sash or tool belt
  if (P.gear === 'builder') {
    s += p(`M${x0 + 2} 3 L${x0 + 7} 2 L${x0 + w - 2} 22 L${x0 + w - 6} 24 Z`, P.sash[1], L(1.4));
    s += r(10, 17, 7, 6, '#8a623a', 1.4, L(1.1)) + r(22, 17, 7, 6, '#8a623a', 1.4, L(1.1));
  } else {
    s += p(`M${x0 + 3} 3 L${x0 + 8} 2.5 L${x0 + w - 3} 22 L${x0 + w - 8} 23 Z`, P.sash[0], L(1.4));
  }
  // Waist dhoti wrap
  s += p(`M${x0} 20 L${x0 + w} 20 L${x0 + w - 1} 29 L${x0 + 1} 29 Z`, `url(#${t}dh)`, L(1.8));
  s += ln(`M${x0 + 3} 23 L${x0 + w - 3} 23`, P.gold[0], 1.5);
  return s;
}

function arm(P, t) {
  const defs = `<defs>${hg(`${t}fr`, P.fur[2], P.fur[0], P.fur[2])}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}</defs>`;
  let s = `${defs}${r(2.5, 0.5, 12, 31.5, `url(#${t}fr)`, 5.5, L(1.8))}`;
  // Gold armlet (keyura) & wristband
  s += r(1.8, 7.5, 13.4, 4.5, `url(#${t}gd)`, 1.8, L(1.3));
  if (P.gear === 'crown') s += c(8.5, 9.7, 1.5, P.gem, L(0.8));
  s += r(2.2, 23, 12.6, 4.2, P.gear === 'tuft_blue' ? P.sash[0] : `url(#${t}gd)`, 1.6, L(1.2));
  return s;
}

function hand(P, t) {
  const defs = `<defs>${vg(`${t}mz`, P.muzzle[0], P.muzzle[1], P.muzzle[2])}</defs>`;
  return `${defs}
  ${p('M3 4 Q3 1.5 6 1.5 L12 1.5 Q15 1.5 15 4.5 L15 10 Q15 13.5 11 13.5 L6 13.5 Q3 13.5 3 10 Z', `url(#${t}mz)`, L(1.8))}
  ${r(3.2, 1.5, 11.6, 3.2, P.gold[1], 1.2, L(1.1))}
  ${ln('M6.5 9 L6.5 12.5 M9.5 9 L9.5 12.8 M12.5 9 L12.5 12.5', P.muzzle[2], 1)}`;
}

function leg(P, t) {
  // Vanara / bear leg: dhoti thigh, furred shin, gold anklet, bare foot (no jet boots).
  const defs = `<defs>${hg(`${t}fr`, P.fur[2], P.fur[0], P.fur[2])}${vg(`${t}dh`, P.dhoti[0], P.dhoti[1], P.dhoti[2])}${vg(`${t}mz`, P.muzzle[0], P.muzzle[1], P.muzzle[2])}</defs>`;
  return `${defs}
  ${r(5, 0.5, 12.5, 10, `url(#${t}dh)`, 3, L(1.7))}
  ${r(5.8, 9.5, 10.8, 7.5, `url(#${t}fr)`, 2.5, L(1.6))}
  ${r(5.2, 14.2, 11.8, 2.8, P.gold[1], 1.2, L(1.1))}
  ${p('M5.5 16.8 L16.8 16.8 L19.6 18.2 Q20.4 20.8 18 21 L5.4 21 Q3.8 21 3.8 19.2 Q3.8 17 5.5 16.8 Z', `url(#${t}mz)`, L(1.7))}
  ${ln('M15 19.5 L18 19.5', P.muzzle[2], 1)}`;
}

function tail(P, t) {
  const defs = `<defs>${vg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}</defs>`;
  if (P.species === 'bear') {
    return `${defs}${c(22, 14, 4.5, `url(#${t}fr)`, L(1.8))}`;
  }
  return `${defs}
  ${p('M26 16 Q18 22 10 18 Q3 14 5 7 Q7 2 12 4 Q15 6 12 10 Q10 8 9 9.5 Q8 12.5 13 14.5 Q19 16.5 26 12.5 Z', `url(#${t}fr)`, L(1.8))}
  ${ln('M24 14 Q16 18 10 14', P.fur[0], 1.3)}`;
}

export const VANARA_PARTS = {
  head: { w: 52, h: 54, svg: (P, t) => head(P, t, 'idle') },
  head_focus: { w: 52, h: 53, svg: (P, t) => head(P, t, 'focus') },
  head_hurt: { w: 52, h: 53, svg: (P, t) => head(P, t, 'hurt') },
  body_front: { w: 39, h: 31, svg: body },
  arm: { w: 17, h: 33, svg: arm },
  hand: { w: 17, h: 15, svg: hand },
  leg: { w: 21, h: 23, svg: leg },
  tail: { w: 28, h: 24, svg: tail },
};
