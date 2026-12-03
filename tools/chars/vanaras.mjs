// Original thick-ink cartoon SVG parts for the six playable vanara characters.
const O = '#15171c';
const L = (w = 2) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const c = (x, y, rad, fill, s = L(1.4)) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${s}/>`;
const el = (cx, cy, rx, ry, fill, s = L(1.4)) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${s}/>`;
const ln = (d, col, w = 1.2) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const vg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.52" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
const hg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="0.5" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
const rg = (id, a, b, cc) => `<radialGradient id="${id}" cx="0.4" cy="0.35" r="0.72"><stop offset="0" stop-color="${a}"/><stop offset="0.55" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></radialGradient>`;

export const VANARA_LOOKS = {
  bali: {
    name: 'Bali', species: 'monkey', broad: true,
    fur: ['#eaa644', '#c57b24', '#844910'],
    muzzle: ['#f7d2a4', '#e2ad72', '#b37a42'],
    sash: ['#d8342a', '#961a14'],
    dhoti: ['#ce3428', '#921d15', '#580e0a'],
    gold: ['#fff08a', '#ebaa26', '#9b640a'],
    gear: 'crown', brow: '#3a1c08', gem: '#e82c34', tilak: '#ffd24a',
  },
  sugriva: {
    name: 'Sugriva', species: 'monkey', broad: false,
    fur: ['#d8653c', '#a84222', '#6a220e'],
    muzzle: ['#f4c99c', '#dea46e', '#a96f3e'],
    sash: ['#f4b838', '#b87e14'],
    dhoti: ['#dc9028', '#a06214', '#643a08'],
    gold: ['#fff08a', '#ebaa26', '#9b640a'],
    gear: 'band', brow: '#2e140a', gem: '#ff7034', tilak: '#ffe078',
  },
  angad: {
    name: 'Angad', species: 'monkey', broad: false,
    fur: ['#f0be6a', '#cf943e', '#92601e'],
    muzzle: ['#fbe3bc', '#e7be88', '#b68650'],
    sash: ['#347ce0', '#1c4d96'],
    dhoti: ['#3578cc', '#215294', '#12305c'],
    gold: ['#fff08a', '#ebaa26', '#9b640a'],
    gear: 'tuft_blue', brow: '#3a220c', gem: '#5ec8ff', tilak: '#ffcf48',
  },
  nala: {
    name: 'Nala', species: 'monkey', broad: false,
    fur: ['#d6a874', '#ac7c4a', '#724c28'],
    muzzle: ['#f6dcba', '#e0ba8c', '#b08456'],
    sash: ['#86909a', '#525962'],
    dhoti: ['#7b848e', '#565e67', '#353b42'],
    gold: ['#ede4d2', '#b8ad9b', '#70675a'],
    gear: 'builder', brow: '#2e1d0d', gem: '#f4a242', tilak: '#f2b84a',
  },
  neela: {
    name: 'Neela', species: 'monkey', broad: false,
    fur: ['#6c84a2', '#4a5e78', '#2b394d'],
    muzzle: ['#dedad2', '#bab3a6', '#888076'],
    sash: ['#2ab0aa', '#17706d'],
    dhoti: ['#289996', '#196966', '#0d403e'],
    gold: ['#fff08a', '#ebaa26', '#9b640a'],
    gear: 'teal_band', brow: '#16202e', gem: '#58ffe8', tilak: '#ffd24a',
  },
  jambavan: {
    name: 'Jambavan', species: 'bear', broad: true,
    fur: ['#55484c', '#372e31', '#1e181a'],
    muzzle: ['#f8f2e6', '#e0d6c4', '#aea28e'],
    sash: ['#c46224', '#7e3a10'],
    dhoti: ['#a24e1c', '#703210', '#441d06'],
    gold: ['#d88c3e', '#945218', '#562a08'],
    gear: 'bear', brow: '#f4ece0', gem: '#ff8a3c', tilak: '#f4b438',
  },
};

function eyes(P, mood) {
  if (mood === 'hurt') {
    return ln('M21.5 32 l4.2 2 l-4.2 2', O, 1.9) + ln('M38.5 32 l-4.2 2 l4.2 2', O, 1.9);
  }
  const topY = mood === 'focus' ? 30.2 : 28.4;
  const botY = mood === 'focus' ? 34.4 : 34.8;
  const pr = mood === 'focus' ? 1.55 : 1.95;
  const iris = P.species === 'bear' ? '#4a2e16' : '#3a1f0c';
  let s = '';
  // Subtle upper-lid shadow
  s += ln(`M20.5 31 Q25 ${topY - 1.2} 29 31.2`, P.muzzle[2], 1.2);
  s += ln(`M32.5 31.2 Q36.5 ${topY - 1.2} 41 31`, P.muzzle[2], 1.2);
  s += p(`M21 32 Q25 ${topY} 29 32 Q25 ${botY} 21 32 Z`, '#ffffff', L(1.35));
  s += p(`M32.5 32 Q36.5 ${topY} 40.5 32 Q36.5 ${botY} 32.5 32 Z`, '#ffffff', L(1.35));
  // Iris + pupil + sharp catchlight
  s += c(25.6, 32, pr + 0.4, iris, 'stroke="none"') + c(37.2, 32, pr + 0.4, iris, 'stroke="none"');
  s += c(25.8, 32, pr * 0.7, O, 'stroke="none"') + c(37.4, 32, pr * 0.7, O, 'stroke="none"');
  s += c(26.4, 31.1, 0.7, '#ffffff', 'stroke="none"') + c(38, 31.1, 0.7, '#ffffff', 'stroke="none"');
  return s;
}

function brows(P, mood) {
  const w = P.broad ? 2.7 : 2.3;
  if (mood === 'hurt') {
    return ln('M20 28.2 L29 29.8', P.brow, w) + ln('M41.5 28.2 L32.5 29.8', P.brow, w);
  }
  if (mood === 'focus') {
    return p('M19.5 26.2 L29.2 29.4 L28.4 30.8 L19.8 28 Z', P.brow, 'stroke="none"') +
      p('M42 26.2 L32.2 29.4 L33 30.8 L41.7 28 Z', P.brow, 'stroke="none"');
  }
  // Fierce, proud hero brow
  return p('M19.5 27.6 Q24.5 25.5 29.2 28.5 L28.4 29.6 Q24.5 27.4 20.2 29 Z', P.brow, 'stroke="none"') +
    p('M42 27.6 Q37 25.5 32.2 28.5 L33 29.6 Q37 27.4 41.3 29 Z', P.brow, 'stroke="none"');
}

function bearHead(P, t, mood) {
  const defs = `<defs>${rg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}${vg(`${t}mz`, P.muzzle[0], P.muzzle[1], P.muzzle[2])}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}</defs>`;
  let s = defs;
  // Rugged round bear ears with inner fur shading
  s += c(12.5, 14.5, 6.4, P.fur[1], L(2)) + c(12.5, 14.5, 3.2, P.fur[2], 'stroke="none"');
  s += c(41.5, 14.5, 6.4, P.fur[1], L(2)) + c(41.5, 14.5, 3.2, P.fur[2], 'stroke="none"');
  // Broad wise bear cranium with cheek ruffs
  s += p('M8 29 Q7 9 27 8 Q47 9 46 29 L48 35 Q46 41 42 44 Q37 51 27 52 Q17 51 12 44 Q8 41 6 35 Z', `url(#${t}fr)`, L(2.2));
  s += ln('M16 11.5 Q27 9 38 11.5', '#ffffff', 1.2).replace('/>', ' opacity="0.18"/>');
  // Wise white muzzle + layered sage beard
  s += p('M12 36 Q16 30 27 31 Q38 30 42 36 L43 42 Q40 50 27 52 Q14 50 11 42 Z', `url(#${t}mz)`, L(1.8));
  s += p('M13 42 Q18 47 27 47.5 Q36 47 41 42 L39 48 Q33 53 27 53.2 Q21 53 15 48 Z', P.muzzle[0], L(1.6));
  s += ln('M20 48 L21 51.5 M27 48.5 L27 52.5 M34 48 L33 51.5', P.muzzle[2], 1.1);
  // Tilak on forehead
  s += p('M25.8 16.5 L28.2 16.5 L27.6 24.5 L26.4 24.5 Z', P.tilak, 'stroke="none"');
  s += c(27, 25.6, 1.1, '#d83a28', 'stroke="none"');
  s += brows(P, mood) + eyes(P, mood);
  // Sculpted bear nose with highlight
  s += el(31, 37, 4.4, 2.9, '#191616', L(1.2)) + el(29.8, 36.1, 1.4, 0.7, '#ffffff', 'stroke="none" opacity="0.45"');
  if (mood === 'hurt') s += p('M25.5 43.5 Q30.5 40.5 35.5 43.5 Q30.5 46 25.5 43.5 Z', '#4d221c', L(1.3));
  else if (mood === 'focus') s += ln('M25 43 L36 42.8', O, 1.9);
  else s += ln('M26 42.6 Q31 44.8 35.5 42.2', O, 1.6);
  return s;
}

function monkeyHead(P, t, mood) {
  const defs = `<defs>${rg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}${vg(`${t}mz`, P.muzzle[0], P.muzzle[1], P.muzzle[2])}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}</defs>`;
  let s = defs;
  // Sculpted ears with inner rim + royal kundala (gold earrings) for Bali/Sugriva/Angad
  s += p('M9.5 27 Q3.5 26 4 32.5 Q4.5 38 10.5 37 Z', P.muzzle[1], L(1.8));
  s += p('M8.5 29.5 Q6 30 6.2 33 Q6.6 35 9 34.8', 'none', `stroke="${P.muzzle[2]}" stroke-width="1.3" stroke-linecap="round"`);
  s += p('M44.5 27 Q50.5 26 50 32.5 Q49.5 38 43.5 37 Z', P.muzzle[1], L(1.8));
  s += p('M45.5 29.5 Q48 30 47.8 33 Q47.4 35 45 34.8', 'none', `stroke="${P.muzzle[2]}" stroke-width="1.3" stroke-linecap="round"`);
  if (P.gear === 'crown' || P.gear === 'band' || P.gear === 'tuft_blue') {
    s += c(6.8, 37.6, 2.3, P.gold[1], L(1.1)) + c(47.2, 37.6, 2.3, P.gold[1], L(1.1));
  }

  // Distinct hair/mane silhouette per warrior
  if (P.gear === 'crown') {
    // Bali's lion-like cheek mane ruffs
    s += p('M10 27 Q8 10 27 9 Q46 10 44 27 L47 34 L44 37 L45 42 Q41 48 35 50 L19 50 Q13 48 9 42 L10 37 L7 34 Z', `url(#${t}fr)`, L(2.2));
  } else if (P.gear === 'tuft_blue') {
    // Angad's youthful spiky crest
    s += p('M10 28 Q9 11 27 10 Q45 11 44 28 Q45 42 36 49 L18 49 Q9 42 10 28 Z', `url(#${t}fr)`, L(2.2));
    s += p('M16 14 L18 6 L24 11 L28 3 L32 10 L38 6 L37 15 Z', P.fur[0], L(1.7));
  } else if (P.gear === 'band') {
    // Sugriva's fierce swept fur tufts
    s += p('M10 28 Q9 10 27 9 Q45 10 44 28 L46 35 L43 41 Q39 48 34 49.5 L20 49.5 Q15 48 11 41 L8 35 Z', `url(#${t}fr)`, L(2.2));
  } else {
    s += p('M10 28 Q9 10 27 9 Q45 10 44 28 Q45 43 35 49.5 L19 49.5 Q9 43 10 28 Z', `url(#${t}fr)`, L(2.2));
  }

  // Heart-shaped muzzle mask with sculpted chin shadow & jawline
  s += p('M13 30 Q14.5 23 22.5 24 Q27 26.2 27 28.5 Q27 26.2 31.5 24 Q39.5 23 41 30 L42.5 38 Q42 48.5 32.5 50 L21.5 50 Q12 48.5 11.5 38 Z', `url(#${t}mz)`, L(1.6));
  // Lower jaw / chin depth shadow (no cute pink blush!)
  s += p('M13.5 42.5 Q16 48.5 22.5 49.5 L31.5 49.5 Q38 48.5 40.5 42.5 Q35 47 27 47.2 Q19 47 13.5 42.5 Z', P.muzzle[2], 'stroke="none" opacity="0.45"');
  // Subtle warrior tilak on brow bridge
  s += p('M26 20 L28 20 L27.4 26 L26.6 26 Z', P.tilak, 'stroke="none"');
  s += c(27, 26.8, 0.9, '#d83428', 'stroke="none"');

  s += brows(P, mood) + eyes(P, mood);

  // Defined vanara snout bridge + nostrils
  s += ln('M30 34.5 Q32 36.2 31 37.6', P.muzzle[2], 1.3);
  s += c(29.2, 37.6, 0.85, P.brow, 'stroke="none"') + c(32.5, 37.6, 0.85, P.brow, 'stroke="none"');

  // Expressive heroic mouth (determined smirk / battle grit / hurt)
  if (mood === 'hurt') {
    s += p('M25.5 43 Q30.5 39.2 36 43 Q30.5 45.8 25.5 43 Z', '#5a221c', L(1.4));
  } else if (mood === 'focus') {
    s += p('M25 41.2 L36.5 41.2 Q37 43.2 35.8 45 L25.8 45 Q24.5 43.2 25 41.2 Z', '#ffffff', L(1.3));
    s += ln('M28.5 41.4 v3.4 M31.5 41.4 v3.4 M34 41.4 v3.4', O, 0.8);
  } else {
    s += ln('M26.5 43 Q31.5 44.6 36.2 41.4', O, 1.7);
    s += ln('M29.2 45.6 Q31 46.2 32.8 45.6', P.muzzle[2], 1.1);
  }

  // Headgear
  if (P.gear === 'crown') {
    // Ornate layered golden Mukut (crown) with central spire, side peaks, and ruby gems
    s += p('M11 22 L9 12 L16.5 16.5 L20.5 9.5 L24 14 L27 4.5 L30 14 L33.5 9.5 L37.5 16.5 L45 12 L43 22 Z', `url(#${t}gd)`, L(1.9));
    // Crown rim band
    s += p('M10.5 19.5 Q27 16 43.5 19.5 L43 24 Q27 20.5 11 24 Z', P.gold[1], L(1.7));
    s += ln('M13 20.8 Q27 17.8 41 20.8', P.gold[0], 1.1);
    // Crown jewel centerpiece & side gems
    s += c(27, 15.6, 2.7, P.gem, L(1.1)) + c(26.2, 14.7, 0.8, '#ffffff', 'stroke="none" opacity="0.8"');
    s += c(17.5, 18.8, 1.5, P.gem, L(0.9)) + c(36.5, 18.8, 1.5, P.gem, L(0.9));
  } else if (P.gear === 'band') {
    // Sugriva golden crown-band with fluttering ribbon
    s += p('M10 21 Q3 22 2 29 Q6 29 9.5 24.5 Z', P.sash[0], L(1.5));
    s += p('M10.5 19.5 Q27 15.5 43.5 19.5 L43.5 24.5 Q27 20.5 10.5 24.5 Z', `url(#${t}gd)`, L(1.8));
    s += c(27, 20.2, 2.3, P.gem, L(1)) + c(26.4, 19.5, 0.7, '#ffffff', 'stroke="none"');
  } else if (P.gear === 'tuft_blue') {
    // Angad's blue warrior headband with flowing tail
    s += p('M10 21 Q3 22 2 29 Q6 29 9.5 24.5 Z', P.sash[1], L(1.5));
    s += p('M10.5 19.5 Q27 15.5 43.5 19.5 L43.5 24.5 Q27 20.5 10.5 24.5 Z', P.sash[0], L(1.8));
    s += ln('M14 21.5 Q27 18.5 40 21.5', P.gold[0], 1.2);
    s += c(27, 20.2, 1.8, P.gold[0], L(0.9));
  } else if (P.gear === 'builder') {
    // Nala's rugged artisan brow-band with brass emblem
    s += p('M10.5 19.5 Q27 15.5 43.5 19.5 L43.5 25 Q27 21 10.5 25 Z', P.sash[0], L(1.8));
    s += r(23, 18, 8, 5, P.gold[1], 1.5, L(1.2));
    s += c(27, 20.5, 1.2, P.gem, 'stroke="none"');
  } else if (P.gear === 'teal_band') {
    // Neela's sleek crest tuft + teal band
    s += p('M21 12 Q27 4 33 12 Z', P.fur[0], L(1.7));
    s += p('M10.5 19.5 Q27 15.5 43.5 19.5 L43.5 24.5 Q27 20.5 10.5 24.5 Z', P.sash[0], L(1.8));
    s += c(27, 20.2, 2, P.gold[0], L(1));
  }
  return s;
}

function head(P, t, mood) {
  return P.species === 'bear' ? bearHead(P, t, mood) : monkeyHead(P, t, mood);
}

function body(P, t) {
  const defs = `<defs>${vg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}${vg(`${t}mz`, P.muzzle[0], P.muzzle[1], P.muzzle[2])}${vg(`${t}dh`, P.dhoti[0], P.dhoti[1], P.dhoti[2])}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}</defs>`;
  const broad = P.broad;
  const sw = broad ? 36 : 33; // shoulder width
  const ww = broad ? 28 : 25; // athletic V-tapered waist width
  const xL = (39 - sw) / 2;
  const xR = xL + sw;
  const wL = (39 - ww) / 2;
  const wR = wL + ww;
  let s = defs;

  // Muscular V-tapered warrior torso (broad delts tapering to athletic waist)
  s += p(`M${xL + 2} 3 Q19.5 0.5 ${xR - 2} 3 Q${xR + 1} 9 ${wR} 21 L${wL} 21 Q${xL - 1} 9 ${xL + 2} 3 Z`, `url(#${t}fr)`, L(2));
  // Strong neck & traps
  s += p('M13.5 1.5 L25.5 1.5 L23 6 L16 6 Z', P.fur[1], L(1.3));
  // Sculpted chest / pectoral highlight & midline
  s += p(`M${xL + 5} 7 Q13 13 19 10.5 Q26 13 ${xR - 5} 7 Q28 16 19.5 16.5 Q11 16 ${xL + 5} 7 Z`, P.muzzle[1], 'stroke="none" opacity="0.38"');
  s += ln('M12 11.5 Q15.5 13 19 11.5 M20 11.5 Q23.5 13 27 11.5', P.fur[2], 1.15);
  s += ln('M19.5 12 L19.5 18.5', P.fur[2], 1);

  // Chest ornaments
  if (P.species === 'bear') {
    for (let i = 0; i < 7; i++) {
      const bx = 11 + i * 2.8;
      const by = 6.2 + Math.sin((i / 6) * Math.PI) * 5.2;
      s += c(bx, by, 1.8, i % 2 ? '#8f471e' : '#d89440', L(0.9));
    }
  } else if (P.gear === 'crown') {
    // Bali's golden shoulder pauldrons (skandhamala) & kantha necklace
    s += p(`M${xL - 0.5} 4.5 Q${xL + 5} 1 ${xL + 9.5} 6.5 L${xL + 2.5} 10.5 Q${xL - 1} 8 ${xL - 0.5} 4.5 Z`, `url(#${t}gd)`, L(1.4));
    s += p(`M${xR + 0.5} 4.5 Q${xR - 5} 1 ${xR - 9.5} 6.5 L${xR - 2.5} 10.5 Q${xR + 1} 8 ${xR + 0.5} 4.5 Z`, `url(#${t}gd)`, L(1.4));
    s += p('M10.5 5.5 Q19.5 15 28.5 5.5 Q25 11.5 19.5 12 Q14 11.5 10.5 5.5 Z', `url(#${t}gd)`, L(1.2));
    s += c(19.5, 11.2, 2.3, P.gem, L(1)) + c(18.8, 10.4, 0.7, '#ffffff', 'stroke="none"');
  } else {
    // Golden necklace / warrior torc
    s += ln('M11.5 5.8 Q19.5 12.2 27.5 5.8', P.gold[0], 2.1);
    s += c(19.5, 9.6, 1.5, P.gold[1], L(0.8));
  }

  // Diagonal warrior sash or Nala's tool belt
  if (P.gear === 'builder') {
    s += p(`M${xL + 3} 3 L${xL + 8} 2.5 L${wR - 1} 20 L${wR - 5} 21 Z`, P.sash[1], L(1.4));
    s += r(9.5, 16, 7.5, 6.2, '#8b5e34', 1.4, L(1.1)) + r(22, 16, 7.5, 6.2, '#8b5e34', 1.4, L(1.1));
    s += ln('M11.5 18.5 L15 18.5 M24 18.5 L27.5 18.5', P.gold[0], 1);
  } else {
    s += p(`M${xL + 3.5} 3 L${xL + 8.5} 2.5 L${wR - 1.5} 20 L${wR - 6} 21 Z`, P.sash[0], L(1.4));
    s += ln(`M${xL + 6} 3.5 L${wR - 3.5} 20`, P.gold[0], 0.9);
  }

  // Sculpted pleated warrior dhoti with gold zari border & central fold
  s += p(`M${wL - 1} 19.5 Q19.5 21.5 ${wR + 1} 19.5 L${wR + 2.5} 29 Q19.5 30.5 ${wL - 2.5} 29 Z`, `url(#${t}dh)`, L(1.8));
  // Gold waist kamarband & center pleat drape
  s += p(`M${wL - 0.5} 19.5 Q19.5 21.5 ${wR + 0.5} 19.5 L${wR + 0.5} 22.8 Q19.5 24.5 ${wL - 0.5} 22.8 Z`, `url(#${t}gd)`, L(1.3));
  s += p(`M16.5 23 L22.5 23 L24 29.6 Q19.5 30.6 15 29.6 Z`, P.dhoti[0], L(1.2));
  s += ln(`M${wL + 1.5} 27.5 Q19.5 29 ${wR - 1.5} 27.5`, P.gold[0], 1.3);
  s += c(19.5, 21.6, 1.8, P.gem || P.gold[0], L(0.9));
  return s;
}

function arm(P, t) {
  const defs = `<defs>${hg(`${t}fr`, P.fur[2], P.fur[0], P.fur[2])}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}</defs>`;
  // Tapered muscular arm: broad deltoid/bicep tapering to athletic wrist
  let s = defs;
  s += p('M3.5 6 Q3.5 0.5 8.5 0.5 Q13.5 0.5 13.5 6 L14.5 13 Q14.5 18 12.8 22 L12.5 31 Q8.5 32.5 4.5 31 L4.2 22 Q2.5 18 2.5 13 Z', `url(#${t}fr)`, L(1.8));
  // Bicep curve & highlight
  s += ln('M6.5 5 Q8.5 7 10.5 5', P.fur[0], 1.1);
  // Ornate Keyura (upper armlet) with lotus crest & gem
  s += p('M2 9.5 Q8.5 11.5 15 9.5 L14.5 13.5 Q8.5 15 2.5 13.5 Z', `url(#${t}gd)`, L(1.3));
  if (P.gear === 'crown' || P.gear === 'band') s += c(8.5, 11.4, 1.5, P.gem, L(0.8));
  // Sculpted Kankana (wrist bracer)
  s += p('M3.8 23.5 Q8.5 24.8 13.2 23.5 L12.8 28.2 Q8.5 29.2 4.2 28.2 Z', P.gear === 'tuft_blue' ? P.sash[0] : `url(#${t}gd)`, L(1.3));
  s += ln('M5 25.6 L12 25.6', '#ffffff', 0.9).replace('/>', ' opacity="0.45"/>');
  return s;
}

function hand(P, t) {
  const defs = `<defs>${vg(`${t}mz`, P.muzzle[0], P.muzzle[1], P.muzzle[2])}</defs>`;
  return `${defs}
  ${p('M3.5 4.2 Q3.5 1.5 6.5 1.5 L12 1.5 Q15 1.5 15 4.5 L14.8 10 Q14.5 13.5 10.8 13.5 L6 13.5 Q3.2 13.5 3.2 10 Z', `url(#${t}mz)`, L(1.8))}
  ${r(3.4, 1.5, 11.2, 3, P.gold[1], 1.2, L(1.1))}
  ${ln('M6.5 8.5 L6.5 12.2 M9.5 8.5 L9.5 12.5 M12.2 8.5 L12.2 12.2', P.muzzle[2], 1.1)}`;
}

function leg(P, t) {
  // Athletic vanara / bear leg: draped dhoti thigh, muscular furred calf, gold anklet, agile bare foot.
  const defs = `<defs>${hg(`${t}fr`, P.fur[2], P.fur[0], P.fur[2])}${vg(`${t}dh`, P.dhoti[0], P.dhoti[1], P.dhoti[2])}${vg(`${t}mz`, P.muzzle[0], P.muzzle[1], P.muzzle[2])}</defs>`;
  return `${defs}
  ${p('M4.5 1.5 Q11 0 17.5 1.5 L16.8 10.5 Q11 12 5.2 10.5 Z', `url(#${t}dh)`, L(1.7))}
  ${ln('M7 9 Q11 10.5 15 9', P.gold[0], 1.1)}
  ${p('M6 10 L16 10 L15.2 16.8 L6.8 16.8 Z', `url(#${t}fr)`, L(1.6))}
  ${r(5.8, 14.2, 10.4, 2.5, P.gold[1], 1, L(1.1))}
  ${p('M6 16.8 L15.5 16.8 L19.8 18.6 Q20.5 21.2 17.8 21.2 L5.4 21.2 Q4 21.2 4 19.2 Q4 17 6 16.8 Z', `url(#${t}mz)`, L(1.7))}
  ${ln('M14.5 19.6 L18 19.6', P.muzzle[2], 1)}`;
}

function tail(P, t) {
  const defs = `<defs>${vg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}</defs>`;
  if (P.species === 'bear') {
    return `${defs}${c(22, 14, 4.5, `url(#${t}fr)`, L(1.8))}`;
  }
  // Dynamic tapered S-curve tail with expressive curled tip
  return `${defs}
  ${p('M26 15.5 Q18 22.5 9.5 18 Q2 14 4.5 6.5 Q6.5 1.5 12 3.5 Q15.5 5 13 9.2 Q10.5 7 9 8.8 Q7.8 11.8 12.5 14 Q19 16.8 26 12 Z', `url(#${t}fr)`, L(1.8))}
  ${ln('M24.5 13.8 Q16 18 9.5 14 Q6.5 11.5 6.8 8', P.fur[0], 1.4)}`;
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
