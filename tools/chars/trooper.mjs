// Our own player characters, drawn as separate rig parts at the game's rig-pixel sizes.
// Each look picks a face, headgear, outfit, arms and legs, plus its own colours.
const O = '#15171c';
const L = (w = 2) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const c = (x, y, rad, fill, s = L(1.4)) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${s}/>`;
const ln = (d, col, w = 1.2) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const vg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.45" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
const rg2 = (id, a, b, cc) => `<radialGradient id="${id}" cx="0.38" cy="0.3" r="0.75"><stop offset="0" stop-color="${a}"/><stop offset="0.55" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></radialGradient>`;
const hg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="0.5" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;


export const LOOKS = {
  trooper: {
    name: 'Trooper', face: 'man', gear: 'helmet', outfit: 'vest', arms: 'sleeve', legs: 'cargo',
    skin: ['#e0a878', '#c98b5a', '#9c6438'], helm: ['#73843f', '#56652c', '#3a451c'],
    cloth: ['#6c7b45', '#55623a', '#3e4a2a'], vest: ['#4f5a36', '#3d4629', '#2a311b'],
    glove: '#2c3036', boot: ['#5a4634', '#3e3024'], brow: '#2a1e16', lens: ['#9fe3ff', '#2f7fb0'], patch: '#b9e22c',
  },
  nova: {
    name: 'Nova', face: 'woman', gear: 'ponytail', outfit: 'jacket', arms: 'rolled', legs: 'cargo',
    skin: ['#f6d2b4', '#e2ae8a', '#b98262'], hair: ['#c2492e', '#8e2a18'], helm: ['#3a3f46', '#2a2e33', '#1c1f23'],
    cloth: ['#3f6f8a', '#2e566d', '#1f3d4f'], vest: ['#2b3138', '#20252b', '#15181c'],
    glove: '#2c3036', boot: ['#3e3a3a', '#26242a'], brow: '#6a2a16', lens: ['#9fe3ff', '#2f7fb0'], patch: '#ffd25a', lips: '#c4524a',
  },
  brute: {
    name: 'Brute', face: 'bearded', gear: 'headband', outfit: 'tank', arms: 'bare', legs: 'cargo',
    skin: ['#c88a5a', '#a86a3e', '#7a4826'], hair: ['#2a1a10', '#140c08'], helm: ['#e04a3a', '#b02e22', '#7a1a12'],
    cloth: ['#5a5e66', '#44484f', '#2f3237'], vest: ['#5a4a32', '#46381f', '#2e2412'],
    glove: '#e8e0d0', boot: ['#4a3a2a', '#2e241a'], brow: '#1a100a', lens: ['#9fe3ff', '#2f7fb0'], patch: '#e04a3a',
  },
  ghost: {
    name: 'Ghost', face: 'masked', gear: 'hood', outfit: 'hoodie', arms: 'hoodie', legs: 'cargo',
    skin: ['#d9a47a', '#b98458', '#8a5a36'], helm: ['#4a4f58', '#363a42', '#23262c'],
    cloth: ['#4a4f58', '#363a42', '#23262c'], vest: ['#2a2d33', '#1e2125', '#141619'],
    glove: '#1c1e22', boot: ['#2e3034', '#1c1d20'], brow: '#141010', lens: ['#9fe3ff', '#2f7fb0'], patch: '#4ad3d3', mask: '#1c1e22',
  },
  cyber: {
    name: 'Cyber', face: 'visor', gear: 'visor', outfit: 'armor', arms: 'armor', legs: 'armor',
    skin: ['#e0a878', '#c98b5a', '#9c6438'], helm: ['#eef1f4', '#c3cad2', '#8a939e'],
    cloth: ['#3a3f46', '#2a2e33', '#1c1f23'], vest: ['#eef1f4', '#c3cad2', '#8a939e'],
    glove: '#3a3f46', boot: ['#3a3f46', '#22252a'], brow: '#2a1e16', lens: ['#7ff6ff', '#1aa6c8'], patch: '#36e0ff',
  },
  ranger: {
    name: 'Ranger', face: 'man', gear: 'boonie', outfit: 'scout', arms: 'rolled', legs: 'cargo',
    skin: ['#a8703f', '#83502c', '#5a331a'], helm: ['#c9ad78', '#a88c58', '#76603a'],
    cloth: ['#c9ad78', '#a88c58', '#76603a'], vest: ['#6a5a3a', '#544628', '#3a2f18'],
    glove: '#3a3026', boot: ['#7a5a3a', '#523a24'], brow: '#140c08', lens: ['#3a3f46', '#15171c'], patch: '#e8564a', scarf: '#b8452f',
  },
};

// Bots: a friendly white robot, in four eye-light colours.
const ROBOT = {
  face: 'robot', gear: 'robot', outfit: 'robot', arms: 'robot', legs: 'robot',
  skin: ['#ffffff', '#e6eaee', '#b8c0c8'], helm: ['#ffffff', '#e3e8ec', '#aab3bc'],
  cloth: ['#3a3f46', '#2a2e33', '#1c1f23'], vest: ['#ffffff', '#e3e8ec', '#aab3bc'],
  glove: '#25282d', boot: ['#ffffff', '#c3cad2'], brow: '#25282d', lens: ['#7ff6ff', '#1aa6c8'],
};
for (const [k, glow] of [['robo_cyan', '#3ee6ff'], ['robo_lime', '#9dff4a'], ['robo_pink', '#ff5fc8'], ['robo_amber', '#ffb340']]) {
  LOOKS[k] = { ...ROBOT, name: 'Robot', patch: glow };
}

// ---------- heads ----------
function eyes(P, mood) {
  const lash = P.face === 'woman';
  if (mood === 'hurt') return ln('M23 33 l4 2 l-4 2', O, 1.8) + ln('M37 33 l-4 2 l4 2', O, 1.8);
  const lid = mood === 'focus' ? 30 : 28;
  const pr = mood === 'focus' ? 1.5 : 2;
  let s = `${p(`M21 32 Q25 ${lid} 29 32 Q25 35 21 32 Z`, '#ffffff', L(1.4))}${p(`M33 32 Q37 ${lid} 41 32 Q37 35 33 32 Z`, '#ffffff', L(1.4))}`;
  s += `${c(26.4, 32.2, pr, O, 'stroke="none"')}${c(38.4, 32.2, pr, O, 'stroke="none"')}`;
  if (mood !== 'focus') s += `${c(27, 31.2, 0.6, '#ffffff', 'stroke="none"')}${c(39, 31.2, 0.6, '#ffffff', 'stroke="none"')}`;
  if (lash) s += ln('M20.5 31.5 l-1.8 -1.6 M21.4 30.4 l-1.2 -2', O, 1.1) + ln('M41.5 31.5 l1.8 -1.6 M40.6 30.4 l1.2 -2', O, 1.1);
  return s;
}
function brows(P, mood) {
  const w = P.face === 'woman' ? 1.6 : P.face === 'bearded' ? 3.2 : 2.6;
  if (mood === 'hurt') return ln('M20 27 L29 29', P.brow, w) + ln('M42 27 L33 29', P.brow, w);
  if (mood === 'focus') return ln('M20 26.5 L29 29.5', P.brow, w + 0.2) + ln('M42 26.5 L33 29.5', P.brow, w + 0.2);
  return P.face === 'woman' ? ln('M20 27.5 Q24.5 25.5 29 27.5', P.brow, w) + ln('M33 27.5 Q37.5 25.5 42 27.5', P.brow, w) : ln('M20 27 L29 28', P.brow, w) + ln('M42 27 L33 28', P.brow, w);
}
function mouth(P, mood) {
  if (P.face === 'woman') {
    if (mood === 'hurt') return p('M27.5 43 Q31 40 35 43 Q31 45.5 27.5 43 Z', '#5a2a22', L(1.2));
    if (mood === 'focus') return p('M27.5 42.6 Q31.5 41.6 35.5 42.6 Q31.5 44.6 27.5 42.6 Z', P.lips, L(1.1));
    return p('M27.5 42.4 Q31.5 41.2 35.5 42.4 Q31.5 45.4 27.5 42.4 Z', P.lips, L(1.1));
  }
  if (mood === 'hurt') return p('M27 43 Q31 39 36 43 Q31 46 27 43 Z', '#5a2a22', L(1.4));
  if (mood === 'focus') return `${r(26, 41.5, 11, 4, '#ffffff', 1.5, L(1.3))}${ln('M29.5 41.6 v3.8 M33 41.6 v3.8', O, 0.8)}`;
  return ln('M27 42.5 Q31.5 45 36 42', O, 1.6);
}
function face(P, t, mood) {
  const S = P.skin;
  const woman = P.face === 'woman';
  const jaw = woman ? 'M12 24 L42 24 L43 39 Q42 49 32 50 L22 50 Q12 49 11 39 Z' : 'M11 24 L43 24 L44 40 Q43 50 33 51 L21 51 Q11 50 10 40 Z';
  let s = `${c(9.5, 33, woman ? 3.4 : 4, S[1], L(1.6))}${c(44.5, 33, woman ? 3.4 : 4, S[1], L(1.6))}`;
  if (woman) s += `${c(9.5, 37.5, 1.3, '#ffd25a', L(0.8))}${c(44.5, 37.5, 1.3, '#ffd25a', L(0.8))}`;
  s += p(jaw, `url(#${t}sk)`, L(2.2));
  s += p('M12 41 Q13 49 21 50 L33 50 Q41 49 42 41 Q36 46 27 46 Q18 46 12 41 Z', S[2], 'stroke="none" opacity="0.3"');
  s += `${c(17, 39, 2.6, '#e5786a', `stroke="none" opacity="${woman ? 0.5 : 0.32}"`)}${c(41, 39, 2.6, '#e5786a', `stroke="none" opacity="${woman ? 0.5 : 0.32}"`)}`;
  s += brows(P, mood) + eyes(P, mood);
  s += p('M32 34 Q34 38 32 39.5', 'none', `stroke="${S[2]}" stroke-width="1.6" fill="none" stroke-linecap="round"`);
  if (P.face === 'bearded') {
    s += p('M10 36 Q10 52 22 53 L32 53 Q44 52 44 36 Q41 44 36 45.5 Q31.5 43 27 45.5 Q14 44 10 36 Z', P.hair[0], L(1.8));
    s += ln('M14 44 q2 3 4 4 M38 44 q-2 3 -4 4', P.hair[1], 1.2);
    s += mood === 'hurt' ? p('M27 46 Q31 43 36 46 Q31 48.5 27 46 Z', '#5a2a22', L(1.2)) : ln('M27 46.4 Q31.5 48 36 46.2', '#f2d8c8', 1.4);
  } else s += mouth(P, mood);
  if (P.face === 'masked') {
    s += p('M10.5 36 Q27 33 43.5 36 L43.5 41 Q42 50 33 51 L21 51 Q12 50 10.5 41 Z', P.mask, L(2));
    s += ln('M14 40 Q27 38 40 40 M15 44 Q27 42 39 44', '#2e3136', 1.1);
  }
  return s;
}

// Hair that shows under caps and bands.
const hairTop = (col, y = 22) => p(`M10 ${y + 6} Q9 ${y - 6} 27 ${y - 8} Q45 ${y - 6} 44 ${y + 6} L44 ${y + 3} Q27 ${y - 1} 10 ${y + 3} Z`, col, L(1.8));

function gear(P, t) {
  const H = `url(#${t}hm)`;
  const lens = (y = 17) => `${ln(`M6 ${y} Q27 ${y - 6} 48 ${y}`, O, 4.2)}${ln(`M6 ${y} Q27 ${y - 6} 48 ${y}`, '#3a3f47', 2.2)}
  ${r(17, y - 6, 10, 8, '#2c3036', 3, L(1.6))}${r(29, y - 6, 10, 8, '#2c3036', 3, L(1.6))}
  ${r(18.6, y - 4.6, 6.8, 5.2, `url(#${t}ln)`, 2.4, 'stroke="none"')}${r(30.6, y - 4.6, 6.8, 5.2, `url(#${t}ln)`, 2.4, 'stroke="none"')}
  ${ln(`M20 ${y - 3.4} l2 0`, '#ffffff', 1.2)}${ln(`M32 ${y - 3.4} l2 0`, '#ffffff', 1.2)}`;
  switch (P.gear) {
    case 'ponytail': {
      const [h0, h1] = P.hair;
      return `
      ${p('M6 22 Q2 34 3 44 Q1 49 1.5 52 Q6 50 8.5 44 Q11 34 11 26 Z', h1, L(1.8))}
      ${p('M43 18 Q51 20 51 32 Q51.5 44 47 51 Q48 42 46 34 Q45 26 42 24 Z', h0, L(2))}
      ${ln('M47 24 Q49.5 32 49 42', h1, 1.4)}
      ${r(42, 19, 5, 6, P.patch, 1.5, L(1.2))}
      ${p('M9 29 Q7 8 27 6 Q47 8 45 29 Q44 24 38 21 Q30 24 22 20 Q14 23 9 29 Z', h0, L(2.2))}
      ${ln('M16 12 Q26 8 36 11', '#ffffff', 1.4).replace('/>', ' opacity="0.35"/>')}
      ${ln('M24 8 Q20 15 13 20', h1, 1.4)}
      ${ln('M6 26 Q4 34 8 40 L16 44', O, 2.6)}${ln('M6 26 Q4 34 8 40 L16 44', '#3a3f47', 1.2)}
      ${c(7, 26, 3.6, '#2c3036', L(1.4))}${c(17, 44.4, 1.6, '#2c3036', L(1))}`;
    }
    case 'headband': {
      return `
      ${p('M9 28 Q8 10 27 8 Q46 10 45 28 Q44 22 27 20 Q10 22 9 28 Z', `url(#${t}sk)`, L(2.2))}
      ${ln('M15 13 Q27 9 39 13', '#ffffff', 1.4).replace('/>', ' opacity="0.3"/>')}
      ${p('M8 20 Q27 15 46 20 L46 26 Q27 21 8 26 Z', H, L(1.8))}
      ${p('M8 21 Q2 22 1 29 Q4 29 7 25 Q4 33 5 37 Q10 31 9 24 Z', P.helm[1], L(1.6))}`;
    }
    case 'hood': {
      return `
      ${p('M4 44 Q0 24 8 12 Q17 2 27 2 Q37 2 46 12 Q54 24 50 44 Q48 30 45 26 Q42 22 27 21 Q12 22 9 26 Q6 30 4 44 Z', H, L(2.2))}
      ${ln('M12 10 Q27 3 42 10', '#ffffff', 1.4).replace('/>', ' opacity="0.25"/>')}
      ${ln('M9 26 Q27 19 45 26', P.helm[2], 2)}`;
    }
    case 'visor': {
      return `
      ${p('M5 30 Q3 6 27 4 Q51 6 49 30 L49 44 Q48 52 38 53 L16 53 Q6 52 5 44 Z', `url(#${t}hm)`, L(2.2))}
      ${p('M8 26 Q27 21 46 26 L45 38 Q27 34 9 38 Z', `url(#${t}ln)`, L(2))}
      ${ln('M12 27 Q27 23 42 27', '#ffffff', 1.6).replace('/>', ' opacity="0.6"/>')}
      ${ln('M14 41 L40 41 M16 45 L38 45', P.helm[2], 1.4)}
      ${r(22, 47, 10, 3, '#2c3036', 1, L(1))}
      ${ln('M14 9 Q27 5 40 9', '#ffffff', 1.6).replace('/>', ' opacity="0.5"/>')}
      ${r(47, 22, 4, 10, P.helm[2], 1.5, L(1.2))}${c(49, 20, 1.6, P.patch, 'stroke="none"')}`;
    }
    case 'boonie': {
      return `
      ${hairTop(P.brow, 25)}
      ${p('M1.5 22 Q27 14 50.5 22 Q51 26.5 47 26 Q27 20 5 26 Q1 26.5 1.5 22 Z', P.helm[1], L(2))}
      ${p('M10 22 Q9 6 27 5 Q45 6 44 22 Q27 18 10 22 Z', H, L(2.2))}
      ${ln('M10 18 Q27 14 44 18', P.helm[2], 2.2)}
      ${ln('M15 10 Q27 7 39 10', '#ffffff', 1.4).replace('/>', ' opacity="0.3"/>')}
      ${r(19, 29, 9, 5, '#22262b', 2, L(1.2))}${r(30, 29, 9, 5, '#22262b', 2, L(1.2))}${ln('M28 30.5 L30 30.5', O, 1.2)}
      ${ln('M20.5 30.4 l2 0 M31.5 30.4 l2 0', '#7a828c', 1)}`;
    }
    default:
      return `${ln('M10 28 L13 44 Q20 50 26 49', O, 3)}${ln('M10 28 L13 44 Q20 50 26 49', '#3a3f47', 1.4)}
      ${p('M5 27 Q4 6 27 4 Q50 6 49 27 Q49 30 45 29.5 Q27 25 9 29.5 Q5 30 5 27 Z', H, L(2.2))}
      ${ln('M12 10 Q26 5 40 9', '#ffffff', 1.6).replace('/>', ' opacity="0.35"/>')}
      ${ln('M7 26 Q27 22 47 26', P.helm[2], 1.4)}
      ${[16, 24, 32, 40].map((x) => c(x, 25.2 - Math.abs(x - 28) * 0.08, 0.9, P.helm[2], 'stroke="none"')).join('')}
      ${lens()}`;
  }
}

function robotHead(P, t, mood) {
  const g = P.patch;
  const eye = (cx) => {
    if (mood === 'hurt') return ln(`M${cx - 3} 27 l6 5 M${cx + 3} 27 l-6 5`, g, 2.4);
    if (mood === 'focus') return `${ln(`M${cx - 4.5} 30 Q${cx} 26 ${cx + 4.5} 30`, g, 2.6)}`;
    return `${c(cx, 29.5, 5, '#0c1014', `stroke="${g}" stroke-width="2.2"`)}${c(cx, 29.5, 2.2, '#1a2430', 'stroke="none"')}${c(cx - 1.6, 27.8, 1.1, '#ffffff', 'stroke="none"')}`;
  };
  return `
  <defs>${rg2(`${t}dm`, '#ffffff', '#e6eaee', '#a9b2bb')}</defs>
  ${r(2, 21, 7, 16, '#2a2e33', 3, L(1.8))}${ln('M4.2 24 L4.2 34', g, 1.8)}
  ${r(45, 21, 7, 16, '#2a2e33', 3, L(1.8))}${ln('M49.8 24 L49.8 34', g, 1.8)}
  ${p('M6 28 Q5 4 27 3 Q49 4 48 28 Q48 47 36 51 Q27 53 18 51 Q6 47 6 28 Z', `url(#${t}dm)`, L(2.2))}
  ${ln('M14 9 Q27 4 40 9', '#ffffff', 2).replace('/>', ' opacity="0.9"/>')}
  ${ln('M16 7 Q27 5 38 7', '#c9d0d6', 1)}
  ${r(9, 20, 36, 19, '#14181d', 9, L(2))}
  ${ln('M13 23 Q20 21.5 27 22', '#3a4250', 1.4)}
  ${eye(19.5)}${eye(34.5)}
  ${mood === 'hurt' ? p('M24 45.5 Q27 43 30 45.5', 'none', L(1.6)) : ln('M23 44.5 Q27 47 31 44.5', '#25282d', 1.6)}
  `;
}

function head(P, t, mood) {
  if (P.face === 'robot') return robotHead(P, t, mood);
  const S = P.skin;
  const defs = `<defs>${vg(`${t}sk`, S[0], S[1], S[2])}${vg(`${t}hm`, P.helm[0], P.helm[1], P.helm[2])}${hg(`${t}ln`, P.lens[0], P.lens[1], P.lens[0])}</defs>`;
  if (P.face === 'visor') return defs + gear(P, t);
  return defs + face(P, t, mood) + gear(P, t);
}

// ---------- body, arms, hands ----------
function body(P, t) {
  const defs = `<defs>${vg(`${t}cl`, P.cloth[0], P.cloth[1], P.cloth[2])}${vg(`${t}vs`, P.vest[0], P.vest[1], P.vest[2])}${vg(`${t}sk`, P.skin[0], P.skin[1], P.skin[2])}</defs>`;
  const neck = p('M14 1.5 L25 1.5 L22 7 L17 7 Z', `url(#${t}sk)`, L(1.4));
  switch (P.outfit) {
    case 'robot':
      return `${defs}
      ${r(3, 14, 33, 15, '#25282d', 4, L(1.8))}
      ${[17, 20].map((y) => ln(`M5 ${y} L34 ${y}`, '#3e444c', 1.4)).join('')}
      ${p('M4 6 Q4 1.5 10 1.5 L29 1.5 Q35 1.5 35 6 L34 15 Q19.5 21 5 15 Z', `url(#${t}vs)`, L(2))}
      ${ln('M9 4.4 L28 4.4', '#ffffff', 1.4)}
      ${c(10, 10, 0.9, '#8a939e', 'stroke="none"')}${c(29, 10, 0.9, '#8a939e', 'stroke="none"')}
      ${r(16, 8, 7, 3, '#25282d', 1.4, L(1))}${ln('M17.5 9.5 L21.5 9.5', P.patch, 1.2)}`;
    case 'jacket':
      return `${defs}
      ${r(3, 1.5, 33, 28, `url(#${t}cl)`, 7, L(2))}
      ${neck}
      ${p('M12 1.5 L17 9 L19.5 5 Z', P.cloth[0], L(1.3))}${p('M27 1.5 L22 9 L19.5 5 Z', P.cloth[0], L(1.3))}
      ${ln('M19.5 9 L19.5 27', P.vest[2], 1.6)}${[12, 16, 20, 24].map((y) => ln(`M18.6 ${y} l1.8 0`, '#c9d0d6', 0.9)).join('')}
      ${p('M6 4 L11 4 L33 24 L33 28 L29 28 L6 8 Z', `url(#${t}vs)`, L(1.4))}
      ${r(23, 12, 9, 7, P.vest[1], 1.5, L(1.2))}${r(22.6, 11, 9.8, 3, P.vest[0], 1.2, L(1))}
      ${r(6, 13, 7, 5, P.cloth[1], 1.2, L(1.1))}
      ${r(28.5, 4, 5, 3.6, P.patch, 1, L(0.9))}`;
    case 'tank':
      return `${defs}
      ${p('M3 6 Q3 1.5 8 1.5 L31 1.5 Q36 1.5 36 6 L36 26 L3 26 Z', `url(#${t}sk)`, L(2))}
      ${p('M9 1.5 L13 1.5 Q19.5 9 26 1.5 L30 1.5 L32 26 L7 26 Z', `url(#${t}cl)`, L(1.8))}
      ${ln('M12 12 Q19.5 15 27 12', P.cloth[2], 1.2)}
      ${p('M5 3 L9 1.5 L35 25 L31 26.5 Z', '#5a4626', L(1.4))}
      ${[0, 1, 2, 3, 4, 5].map((i) => r(8 + i * 4.2, 4 + i * 3.7, 2.4, 4, '#e8c050', 1, L(0.7))).join('')}
      ${p('M34 3 L30 1.5 L4 25 L8 26.5 Z', '#5a4626', L(1.4))}
      ${[0, 1, 2, 3, 4, 5].map((i) => r(29 - i * 4.2, 4 + i * 3.7, 2.4, 4, '#e8c050', 1, L(0.7))).join('')}`;
    case 'hoodie':
      return `${defs}
      ${r(2.5, 1.5, 34, 28, `url(#${t}cl)`, 7, L(2))}
      ${p('M9 1.5 Q19.5 9 30 1.5 L28 1.5 Q19.5 6 11 1.5 Z', P.vest[1], L(1.4))}
      ${ln('M16 6 L15 14 M23 6 L24 14', '#c9d0d6', 1.1)}${c(15, 14.4, 0.9, '#c9d0d6', 'stroke="none"')}${c(24, 14.4, 0.9, '#c9d0d6', 'stroke="none"')}
      ${p('M9 17 L30 17 L32 25 L7 25 Z', P.vest[0], L(1.4))}${ln('M19.5 17 L19.5 25', P.vest[2], 1.2)}
      ${r(27, 6, 6, 4, P.patch, 1, L(0.9))}`;
    case 'armor':
      return `${defs}
      ${r(2, 1.5, 35, 28, `url(#${t}cl)`, 6, L(2))}
      ${p('M5 3 L34 3 Q36 3 36 6 L35 15 Q19.5 20 4 15 L3 6 Q3 3 5 3 Z', `url(#${t}vs)`, L(1.8))}
      ${ln('M8 6 L31 6', '#ffffff', 1.2).replace('/>', ' opacity="0.6"/>')}
      ${c(19.5, 10, 3, P.patch, L(1.3))}${c(19.5, 10, 1.4, '#ffffff', 'stroke="none"')}
      ${[0, 1, 2].map((i) => r(9 + i * 7.5, 17, 6.5, 6, P.vest[1], 1.6, L(1.2))).join('')}
      ${ln('M5 15.5 L3 22 M34 15.5 L36 22', P.patch, 1.2)}`;
    case 'scout':
      return `${defs}
      ${r(2.5, 1.5, 34, 28, `url(#${t}cl)`, 6, L(2))}
      ${p('M8 1 Q19.5 10 31 1 Q33 4 30 7 Q19.5 14 9 7 Q6 4 8 1 Z', P.scarf, L(1.6))}
      ${ln('M12 5 Q19.5 10 27 5', '#7a2a1c', 1)}${p('M27 7 L31 15 L27 15 Z', P.scarf, L(1.2))}
      ${p('M5 12 L34 12 L34 26 L5 26 Z', `url(#${t}vs)`, L(1.6))}
      ${[7, 14.5, 22, 29].map((x) => `${r(x, 14, 6, 8, P.vest[1], 1.2, L(1.1))}${r(x - 0.3, 13.2, 6.6, 3, P.vest[0], 1, L(0.9))}`).join('')}
      ${ln('M8 12 L11 1.5 M31 12 L28 1.5', P.vest[2], 1.8)}`;
    default:
      return `${defs}
      ${r(1.5, 1.5, 36, 28, `url(#${t}cl)`, 6, L(2))}
      ${neck}
      ${p('M11 1.5 L16 8 L19.5 4 Z', P.cloth[0], L(1.4))}${p('M28 1.5 L23 8 L19.5 4 Z', P.cloth[0], L(1.4))}
      ${p('M5 6 L14 6 L19.5 11 L25 6 L34 6 Q36 6 36 9 L36 26 L3 26 L3 9 Q3 6 5 6 Z', `url(#${t}vs)`, L(1.8))}
      ${ln('M6 8.4 L13.4 8.4 M26 8.4 L33 8.4', '#7d8a5a', 1)}
      ${[6, 15.5, 25].map((x) => `${r(x, 14, 8, 10, P.vest[1], 1.5, L(1.4))}${r(x - 0.4, 13, 8.8, 4, P.vest[0], 1.5, L(1.3))}${c(x + 4, 15, 0.8, '#1d2214', 'stroke="none"')}`).join('')}
      ${r(28, 8.5, 6, 4, P.patch, 1, L(1))}
      ${r(4.5, 8, 4, 6, '#2c3036', 1, L(1.1))}${ln('M6.5 8 V4.5', O, 1.2)}`;
  }
}

function arm(P, t) {
  const defs = `<defs>${hg(`${t}cl`, P.cloth[2], P.cloth[0], P.cloth[2])}${hg(`${t}sk`, P.skin[2], P.skin[0], P.skin[2])}${hg(`${t}vs`, P.vest[2], P.vest[0], P.vest[2])}</defs>`;
  switch (P.arms) {
    case 'robot':
      return `${defs}
      ${r(4, 0.5, 9, 32, '#25282d', 4, L(1.6))}
      ${c(8.5, 5, 4.6, '#3a3f46', L(1.5))}${c(8.5, 5, 1.8, '#5a636e', 'stroke="none"')}
      ${r(2, 12, 13, 19, `url(#${t}vs)`, 5, L(1.6))}
      ${ln('M5 15 L12 15', '#ffffff', 1.2)}${ln('M4.5 26 L12.5 26', '#aab3bc', 1)}`;
    case 'bare':
      return `${defs}
      ${r(2.5, 0.5, 12, 32, `url(#${t}sk)`, 5.5, L(1.8))}
      ${ln('M6 6 Q8.5 10 11 6', P.skin[2], 1.2)}
      ${r(2.5, 25, 12, 6, P.glove, 2, L(1.3))}${ln('M4 27 L13 29', '#b8ae9c', 0.9)}`;
    case 'rolled':
      return `${defs}
      ${r(2.5, 0.5, 12, 32, `url(#${t}sk)`, 5.5, L(1.8))}
      ${r(2.5, 0.5, 12, 15, `url(#${t}cl)`, 5.5, L(1.8))}
      ${r(2, 12, 13, 4.5, P.cloth[0], 2, L(1.3))}
      ${r(4, 3.2, 4.5, 3.2, P.patch, 0.8, L(0.8))}`;
    case 'hoodie':
      return `${defs}
      ${r(2.5, 0.5, 12, 32, `url(#${t}cl)`, 5.5, L(1.8))}
      ${ln('M5 10 L12 11 M5 20 L12 21', P.cloth[2], 1.1)}
      ${r(2.5, 27, 12, 5, P.vest[1], 2, L(1.2))}`;
    case 'armor':
      return `${defs}
      ${r(2.5, 0.5, 12, 32, `url(#${t}cl)`, 5.5, L(1.8))}
      ${r(1.5, 1, 14, 9, `url(#${t}vs)`, 3.5, L(1.5))}
      ${r(2.5, 14, 12, 7, `url(#${t}vs)`, 2.5, L(1.4))}
      ${ln('M5 3.5 L12 3.5', '#ffffff', 1).replace('/>', ' opacity="0.6"/>')}
      ${ln('M4 24 L13 24', P.patch, 1.2)}`;
    default:
      return `${defs}
      ${r(2.5, 0.5, 12, 32, `url(#${t}cl)`, 5.5, L(1.8))}
      ${r(2, 2, 13, 7, P.vest[1], 3, L(1.4))}
      ${r(4, 3.2, 4.5, 3.2, P.patch, 0.8, L(0.8))}
      ${r(2.5, 16, 12, 6, '#2c3036', 2.6, L(1.4))}
      ${ln('M5 25 L12 25', P.cloth[2], 1.2)}${ln('M5 29 L12 29', P.cloth[2], 1.2)}`;
  }
}

function hand(P, t) {
  if (P.arms === 'robot') {
    return `${p('M3 4 Q3 1.5 6 1.5 L12 1.5 Q15 1.5 15 4.5 L15 10 Q15 13.5 11 13.5 L6 13.5 Q3 13.5 3 10 Z', P.glove, L(1.8))}
    ${ln('M6.5 8.5 L6.5 12.5 M9.5 8.5 L9.5 12.8 M12.5 8.5 L12.5 12.5', '#4a505a', 1.1)}
    ${c(9, 4.5, 1.2, '#5a636e', 'stroke="none"')}`;
  }
  const sk = `<defs>${vg(`${t}sk`, P.skin[0], P.skin[1], P.skin[2])}</defs>`;
  if (P.arms === 'bare') {
    return `${sk}
    ${p('M3 4 Q3 1.5 6 1.5 L12 1.5 Q15 1.5 15 4.5 L15 10 Q15 13.5 11 13.5 L6 13.5 Q3 13.5 3 10 Z', `url(#${t}sk)`, L(1.8))}
    ${r(3, 1.5, 12, 4, P.glove, 1.5, L(1.2))}
    ${ln('M6.5 9 L6.5 12.5 M9.5 9 L9.5 12.8 M12.5 9 L12.5 12.5', P.skin[2], 1)}`;
  }
  return `${sk}
  ${p('M3 4 Q3 1.5 6 1.5 L12 1.5 Q15 1.5 15 4.5 L15 10 Q15 13.5 11 13.5 L6 13.5 Q3 13.5 3 10 Z', P.glove, L(1.8))}
  ${P.arms === 'armor' ? r(4.6, 3, 9, 7, '#c3cad2', 1.6, L(1)) + ln('M6 6.5 L12 6.5', P.patch, 1) : [5, 8.2, 11.4].map((x) => r(x, 10.4, 2.8, 3, `url(#${t}sk)`, 1.2, L(0.9))).join('') + r(4.6, 3, 9, 3.2, '#4a505a', 1.4, L(1))}`;
}

function cargoLeg(P, t) {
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

function robotLeg(P, t) {
  return `
  <defs>${hg(`${t}sh`, '#aab3bc', '#ffffff', '#aab3bc')}
    <linearGradient id="${t}jm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3e454e"/><stop offset="0.45" stop-color="#c9d1d9"/><stop offset="1" stop-color="#4a525c"/></linearGradient>
    <linearGradient id="${t}jn" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a2f35"/><stop offset="0.5" stop-color="#8a939e"/><stop offset="1" stop-color="#22262b"/></linearGradient></defs>
  ${r(7, 0.5, 9, 10, '#25282d', 3, L(1.6))}
  ${c(11.5, 6, 3.4, '#3a3f46', L(1.3))}
  ${r(5, 8, 13, 7, `url(#${t}sh)`, 3, L(1.6))}
  ${p('M4 13 L18 13 L18 16 Q21 17 21 19.5 Q21 21 19 21 L4 21 Q2.6 21 2.6 19.5 L2.6 14.5 Q2.6 13 4 13 Z', `url(#${t}sh)`, L(1.7))}
  ${ln('M3.6 19.4 L20 19.4', '#25282d', 1.4)}
  ${r(0.8, 11, 7.4, 9.6, `url(#${t}jm)`, 2, L(1.5))}
  ${`<circle cx="4.5" cy="16.8" r="1.2" fill="${P.patch}" stroke="${O}" stroke-width="0.7"/>`}
  ${p('M2.4 20.4 L6.6 20.4 L7.6 23 L1.4 23 Z', `url(#${t}jn)`, L(1.3))}
  `;
}

function leg(P, t) {
  if (P.legs === 'robot') return robotLeg(P, t);
  if (P.legs !== 'armor') return cargoLeg(P, t);
  const base = cargoLeg({ ...P, cloth: P.cloth }, t);
  return `${base}
  <defs>${hg(`${t}ap`, P.vest[2], P.vest[0], P.vest[2])}</defs>
  ${r(4.5, 1, 12, 5, `url(#${t}ap)`, 2, L(1.3))}
  ${r(5, 6.5, 11, 5, `url(#${t}ap)`, 2, L(1.3))}
  ${ln('M7 9 L14 9', P.patch, 1)}`;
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
