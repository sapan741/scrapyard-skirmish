// Original thick-ink cartoon SVG parts for the four rakshasa bot looks (no gore).
const O = '#15171c';
const L = (w = 2) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const c = (x, y, rad, fill, s = L(1.4)) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${s}/>`;
const ln = (d, col, w = 1.2) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const vg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.5" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
const hg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="0.5" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;

export const RAKSHASA_LOOKS = {
  rakshasa_soldier: {
    name: 'Rakshasa Soldier', style: 'soldier',
    skin: ['#a83834', '#7e2422', '#4f1210'],
    armour: ['#c88842', '#945c22', '#5c3610'],
    helm: ['#767e88', '#4f5660', '#2e333a'],
    eye: '#ffd866', tusk: '#f2ead4', cloth: '#542022',
  },
  rakshasa_archer: {
    name: 'Rakshasa Archer', style: 'archer',
    skin: ['#4e7848', '#345630', '#1d341a'],
    armour: ['#6e5034', '#4e3620', '#302010'],
    helm: ['#364830', '#243220', '#141e12'],
    eye: '#ffae42', tusk: '#efe6cc', cloth: '#2b3d26',
  },
  rakshasa_brute: {
    name: 'Rakshasa Brute', style: 'brute',
    skin: ['#786c8a', '#564b68', '#362e44'],
    armour: ['#7e8690', '#585f68', '#32363c'],
    helm: ['#4a4256', '#322b3c', '#1e1924'],
    eye: '#ff6644', tusk: '#fff2d8', cloth: '#3b3248',
  },
  rakshasa_mayavi: {
    name: 'Mayavi', style: 'mayavi',
    skin: ['#3c4664', '#262d44', '#141828'],
    armour: ['#7a3ec8', '#522494', '#2e105a'],
    helm: ['#3a205c', '#25123e', '#140824'],
    eye: '#d678ff', tusk: '#e8e0f4', cloth: '#301a52',
  },
};

function eyes(P, mood) {
  if (mood === 'hurt') return ln('M21 32 l4.5 2 l-4.5 2', P.eye, 2) + ln('M37 32 l-4.5 2 l4.5 2', P.eye, 2);
  const s = mood === 'focus' ? 28.5 : 27;
  return `
    ${p(`M20 31 Q24.5 ${s} 29 31 Q24.5 34.5 20 31 Z`, '#140c10', L(1.3))}
    ${p(`M32 31 Q36.5 ${s} 41 31 Q36.5 34.5 32 31 Z`, '#140c10', L(1.3))}
    ${c(25, 31.2, 1.9, P.eye, 'stroke="none"')}
    ${c(37, 31.2, 1.9, P.eye, 'stroke="none"')}
    ${c(25.6, 30.5, 0.7, '#ffffff', 'stroke="none"')}${c(37.6, 30.5, 0.7, '#ffffff', 'stroke="none"')}`;
}

function head(P, t, mood) {
  const defs = `<defs>${vg(`${t}sk`, P.skin[0], P.skin[1], P.skin[2])}${vg(`${t}hm`, P.helm[0], P.helm[1], P.helm[2])}</defs>`;
  let s = defs;
  // Pointed rakshasa ears
  s += p('M10 29 L3 25 L9 36 Z', P.skin[1], L(1.6)) + p('M44 29 L51 25 L45 36 Z', P.skin[1], L(1.6));
  // Jaw & face
  const jaw = P.style === 'brute'
    ? 'M9 23 L45 23 L46 40 Q45 51 34 52 L20 52 Q9 51 8 40 Z'
    : 'M11 23 L43 23 L44 39 Q43 50 33 51 L21 51 Q11 50 10 39 Z';
  s += p(jaw, `url(#${t}sk)`, L(2.2));
  // Heavy scowling brows
  s += ln('M18 25.5 L29 29', O, 2.8) + ln('M43 25.5 L32 29', O, 2.8);
  s += eyes(P, mood);
  // Snarl & tusks
  s += p('M24 41 Q30.5 38.5 37 41 Q37 45.5 24 45.5 Z', '#241012', L(1.4));
  const th = P.style === 'brute' ? 8 : 5;
  s += p(`M23 44 L25 ${44 - th} L27.5 44 Z`, P.tusk, L(1.2));
  s += p(`M34 44 L36 ${44 - th} L38.5 44 Z`, P.tusk, L(1.2));

  // Horns & headgear per class
  if (P.style === 'soldier') {
    // Iron helmet + small horns
    s += p('M12 18 L7 7 L17 14 Z', '#dcd2be', L(1.6)) + p('M42 18 L47 7 L37 14 Z', '#dcd2be', L(1.6));
    s += p('M7 26 Q7 7 27 5 Q47 7 47 26 L44 27 Q27 22 10 27 Z', `url(#${t}hm)`, L(2.2));
    s += p('M24 6 L30 6 L28.5 23 L25.5 23 Z', P.armour[0], L(1.3));
  } else if (P.style === 'archer') {
    // Forest hood + subtle horns peeking
    s += p('M4 42 Q2 18 12 8 Q27 2 42 8 Q52 18 50 42 Q46 27 42 23 Q27 19 12 23 Q8 27 4 42 Z', `url(#${t}hm)`, L(2.2));
    s += p('M16 14 L13 6 L20 11 Z', '#dcd2be', L(1.4)) + p('M38 14 L41 6 L34 11 Z', '#dcd2be', L(1.4));
  } else if (P.style === 'brute') {
    // Big curved horns + spiked iron band
    s += p('M12 20 Q2 11 6 3 Q12 9 18 16 Z', '#e6dac2', L(1.8));
    s += p('M42 20 Q52 11 48 3 Q42 9 36 16 Z', '#e6dac2', L(1.8));
    s += p('M9 21 Q27 16 45 21 L45 26 Q27 21 9 26 Z', `url(#${t}hm)`, L(1.8));
    s += p('M24 14 L27 7 L30 14 Z', '#b4bcc4', L(1.2));
  } else {
    // Mayavi: tall dark crown-collar & glowing brow jewel
    s += p('M13 18 L8 5 L18 14 Z', '#a088c8', L(1.5)) + p('M41 18 L46 5 L36 14 Z', '#a088c8', L(1.5));
    s += p('M10 24 Q10 9 27 8 Q44 9 44 24 Q27 20 10 24 Z', `url(#${t}hm)`, L(2));
    s += c(27, 17, 2.8, P.eye, L(1.1));
  }
  return s;
}

function body(P, t) {
  const defs = `<defs>${vg(`${t}sk`, P.skin[0], P.skin[1], P.skin[2])}${vg(`${t}ar`, P.armour[0], P.armour[1], P.armour[2])}</defs>`;
  const w = P.style === 'brute' ? 37 : 33;
  const x0 = (39 - w) / 2;
  let s = defs;
  s += r(x0, 2, w, 27, `url(#${t}sk)`, 7, L(2));
  if (P.style === 'soldier') {
    // Bronze chestplate & shoulder pads
    s += p(`M${x0 + 2} 3 L${x0 + w - 2} 3 L${x0 + w - 1} 20 Q19.5 25 ${x0 + 1} 20 Z`, `url(#${t}ar)`, L(1.8));
    s += ln(`M${x0 + 6} 8 L${x0 + w - 6} 8 M19.5 5 L19.5 21`, P.armour[2], 1.6);
  } else if (P.style === 'archer') {
    // Quiver strap & leather tunic
    s += r(x0 + 1, 3, w - 2, 24, `url(#${t}ar)`, 5, L(1.7));
    s += p(`M${x0 + 2} 3 L${x0 + 8} 2 L${x0 + w - 2} 22 L${x0 + w - 7} 24 Z`, P.cloth, L(1.4));
    s += ln('M6 3 L12 0 M9 4 L15 1', '#e8c45a', 2);
  } else if (P.style === 'brute') {
    // Chain armour bands across chest
    s += p(`M${x0 + 1} 4 L${x0 + w - 1} 4 L${x0 + w - 2} 22 L${x0 + 2} 22 Z`, `url(#${t}ar)`, L(1.8));
    s += [8, 13, 18].map((y) => ln(`M${x0 + 4} ${y} L${x0 + w - 4} ${y}`, '#2a2e34', 1.8)).join('');
  } else {
    // Mayavi dark mystic robes with violet trim
    s += r(x0, 2, w, 27, P.cloth, 6, L(2));
    s += p(`M${x0 + 5} 2 L19.5 14 L${x0 + w - 5} 2 L${x0 + w - 3} 28 L${x0 + 3} 28 Z`, `url(#${t}ar)`, L(1.6));
    s += c(19.5, 13, 2.5, P.eye, L(1));
  }
  // Waist sash
  s += r(x0, 21, w, 8, P.cloth, 2, L(1.6));
  return s;
}

function arm(P, t) {
  const defs = `<defs>${hg(`${t}sk`, P.skin[2], P.skin[0], P.skin[2])}${hg(`${t}ar`, P.armour[2], P.armour[0], P.armour[2])}</defs>`;
  return `${defs}
  ${r(2.5, 0.5, 12, 31.5, `url(#${t}sk)`, 5.5, L(1.8))}
  ${r(1.5, 1.5, 14, 9, `url(#${t}ar)`, 3.5, L(1.5))}
  ${r(2, 22, 13, 5, `url(#${t}ar)`, 2, L(1.3))}`;
}

function hand(P, t) {
  const defs = `<defs>${vg(`${t}sk`, P.skin[0], P.skin[1], P.skin[2])}</defs>`;
  return `${defs}
  ${p('M3 4 Q3 1.5 6 1.5 L12 1.5 Q15 1.5 15 4.5 L15 10 Q15 13.5 11 13.5 L6 13.5 Q3 13.5 3 10 Z', `url(#${t}sk)`, L(1.8))}
  ${r(3, 1.5, 12, 3.6, P.armour[1], 1.2, L(1.1))}
  ${ln('M6.5 9 L6.5 12.5 M9.5 9 L9.5 12.8 M12.5 9 L12.5 12.5', P.skin[2], 1)}`;
}

function leg(P, t) {
  const defs = `<defs>${hg(`${t}sk`, P.skin[2], P.skin[0], P.skin[2])}${vg(`${t}ar`, P.armour[0], P.armour[1], P.armour[2])}</defs>`;
  return `${defs}
  ${r(5, 0.5, 12.5, 11, P.cloth, 3, L(1.7))}
  ${r(5.5, 10, 11.5, 6, `url(#${t}sk)`, 2, L(1.5))}
  ${p('M4.5 14 L18 14 L20.4 17.8 Q21 20.8 18.6 21 L5 21 Q3.6 21 3.6 19.2 L3.6 15.5 Q3.6 14 4.5 14 Z', `url(#${t}ar)`, L(1.7))}`;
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
