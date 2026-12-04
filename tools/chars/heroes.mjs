// Vector SVG part definitions for all 8 animal & mythic warrior heroes (4x PNG render via tools/render-heroes.mjs).
const O = '#141216';
const L = (w = 2.1) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const r = (x, y, w, h, fill, rx = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s}/>`;
const c = (cx, cy, rad, fill, s = L(1.4)) => `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${fill}" ${s}/>`;
const el = (cx, cy, rx, ry, fill, s = L(1.4)) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${s}/>`;
const ln = (d, st = O, w = 1.4) => `<path d="${d}" fill="none" stroke="${st}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

const vg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.52" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
const hg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="0.5" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
const rg = (id, a, b, cc) => `<radialGradient id="${id}" cx="0.42" cy="0.32" r="0.72"><stop offset="0" stop-color="${a}"/><stop offset="0.55" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></radialGradient>`;

export const HERO_LOOKS = {
  langur: {
    id: 'langur', broad: false,
    fur: ['#e2d4bc', '#bda886', '#7d6b4e'],
    skin: ['#fcf8f0', '#ece2d0', '#bfb299'],
    mask: ['#54474e', '#3a3036', '#282024'],
    sash: ['#e64932', '#ab2618'],
    dhoti: ['#c93f2b', '#8d2216', '#54110a'],
    gold: ['#ffeb82', '#e09a24', '#8a520a'],
    gem: '#58ffe8',
  },
  bear: {
    id: 'bear', broad: true,
    fur: ['#6b5c62', '#3f3539', '#1e181a'],
    skin: ['#fbf6eb', '#e2d7c4', '#aea08a'],
    mask: ['#fbf6eb', '#e2d7c4', '#aea08a'],
    sash: ['#d8702e', '#9c4616'],
    dhoti: ['#a24e1c', '#703210', '#441d06'],
    gold: ['#f7ba66', '#b86c22', '#64340a'],
    gem: '#ff9842',
  },
  tiger: {
    id: 'tiger', broad: false,
    fur: ['#ff993b', '#e26816', '#9a3a08'],
    skin: ['#fbf2de', '#e5d4b4', '#b89f7c'],
    sash: ['#c2342e', '#7e1c1a'],
    dhoti: ['#8a1e1c', '#581110', '#320706'],
    gold: ['#ffda70', '#c48622', '#70460a'],
    gem: '#ffe266',
  },
  elephant: {
    id: 'elephant', broad: true,
    fur: ['#99a0ab', '#6c727d', '#434852'],
    skin: ['#b2b8c2', '#828894', '#555a66'],
    sash: ['#c83c30', '#8a1e16'],
    dhoti: ['#9c2c22', '#661812', '#3a0b08'],
    gold: ['#ffdc75', '#c88224', '#70420a'],
    gem: '#ff5238',
  },
  dragon: {
    id: 'dragon', broad: false,
    fur: ['#ec5434', '#ad2416', '#5c0c08'],
    skin: ['#ffd670', '#d88e24', '#824b0a'],
    sash: ['#46444e', '#26242c'],
    dhoti: ['#691812', '#420c08', '#240402'],
    gold: ['#ffdf78', '#bd7d1e', '#683c08'],
    gem: '#ffaa28',
  },
  scorpion: {
    id: 'scorpion', broad: false,
    fur: ['#634678', '#38244a', '#1b0f26'],
    skin: ['#e8ddc2', '#baa984', '#7a6c4e'],
    sash: ['#4c9e2e', '#265c14'],
    dhoti: ['#2c1c3b', '#1b0f26', '#0d0614'],
    gold: ['#ffda70', '#c48222', '#6b3e0a'],
    gem: '#7cff4a',
  },
  centaur: {
    id: 'centaur', broad: false,
    fur: ['#d69566', '#a8683e', '#6e3c1e'],
    skin: ['#c47d50', '#925530', '#5e3218'],
    sash: ['#c83a2c', '#821c16'],
    dhoti: ['#70442a', '#4a2a18', '#2a160c'],
    gold: ['#ffda6e', '#bd7d20', '#663c08'],
    gem: '#ffd862',
    coat: ['#6a432d', '#482b1c', '#29170e'],
  },
  rhino: {
    id: 'rhino', broad: true,
    fur: ['#8b959e', '#5d666e', '#363c44'],
    skin: ['#a4aeb8', '#757f89', '#495058'],
    sash: ['#3f7f94', '#265260'],
    dhoti: ['#5a626a', '#3b4147', '#202428'],
    gold: ['#de9644', '#9e5d1e', '#59300a'],
    gem: '#ffb84a',
  },
};

function eyes34(lx, rx, y, iris, mood, lidCol) {
  if (mood === 'hurt') {
    return ln(`M${lx - 4} ${y - 1.8} L${lx + 3.5} ${y} L${lx - 4} ${y + 1.8}`, O, 2.0)
      + ln(`M${rx + 4} ${y - 1.8} L${rx - 3.5} ${y} L${rx + 4} ${y + 1.8}`, O, 2.0);
  }
  const w = 4.5;
  const h = mood === 'focus' ? 2.1 : 2.8;
  const pr = mood === 'focus' ? 1.75 : 2.2;
  let s = '';
  s += ln(`M${lx - w - 0.8} ${y - 0.6} Q${lx} ${y - h - 1.3} ${lx + w + 0.4} ${y - 0.3}`, lidCol, 1.3);
  s += ln(`M${rx - w - 0.4} ${y - 0.3} Q${rx} ${y - h - 1.3} ${rx + w + 0.8} ${y - 0.6}`, lidCol, 1.3);
  s += p(`M${lx - w} ${y} Q${lx} ${y - h} ${lx + w} ${y} Q${lx} ${y + h * 0.85} ${lx - w} ${y} Z`, '#ffffff', L(1.4));
  s += p(`M${rx - w * 0.92} ${y} Q${rx} ${y - h} ${rx + w * 0.92} ${y} Q${rx} ${y + h * 0.85} ${rx - w * 0.92} ${y} Z`, '#ffffff', L(1.4));
  s += c(lx + 0.6, y, pr, iris, 'stroke="none"') + c(rx + 0.3, y, pr * 0.95, iris, 'stroke="none"');
  s += c(lx + 0.7, y, pr * 0.58, O, 'stroke="none"') + c(rx + 0.4, y, pr * 0.56, O, 'stroke="none"');
  s += c(lx + 1.4, y - 0.85, 0.72, '#ffffff', 'stroke="none"') + c(rx + 1.0, y - 0.85, 0.68, '#ffffff', 'stroke="none"');
  return s;
}

function langurHead(P, t, mood) {
  let s = `<defs>${rg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}${vg(`${t}mk`, P.mask[0], P.mask[1], P.mask[2])}${vg(`${t}bd`, P.skin[0], P.skin[1], P.skin[2])}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}${vg(`${t}rd`, P.sash[0], P.sash[1], '#66110a')}</defs>`;
  s += p('M13 26 Q3 24 4.2 34 Q5 41.5 14 39 Z', P.fur[1], L(2.2));
  s += p('M11.5 29 Q7.2 30.5 7.8 34.5 Q8.8 37.2 12.2 36.2', 'none', 'stroke="#594933" stroke-width="1.5" stroke-linecap="round"');
  s += c(7.2, 40.8, 2.6, `url(#${t}gd)`, L(1.3)) + c(6.6, 40.2, 0.8, '#fff7c2', 'stroke="none"');
  s += p('M51 26 Q60.8 24 59.5 34 Q58.5 41.5 50 39 Z', P.fur[1], L(2.2));
  s += p('M52.5 29 Q56.8 30.5 56.2 34.5 Q55.2 37.2 51.8 36.2', 'none', 'stroke="#594933" stroke-width="1.5" stroke-linecap="round"');
  s += c(56.8, 40.8, 2.6, `url(#${t}gd)`, L(1.3)) + c(56.2, 40.2, 0.8, '#fff7c2', 'stroke="none"');
  s += p('M12 33 Q12 14 23 11.5 L27.5 4 L32.5 9.5 L37.8 4.2 L42 11.5 Q52 14 52 33 L54.5 38 Q50 51 33 54 Q15 51 9.5 38 Z', `url(#${t}fr)`, L(2.3));
  s += p('M9.5 35 Q13 40 19 37.5 Q33 41 46.5 37.5 Q51.5 40 54.5 35 L52 46 L46.5 49.5 L44 54.5 L38 54 L33 59.5 L27 54 L21 54.5 L18 49.5 L12.5 46 Z', `url(#${t}bd)`, L(2.2));
  s += p('M17.5 28.5 Q20 20 33 20 Q45.5 20 47.5 28.5 Q48.5 38 42.5 43.5 Q33 47 23.5 43.5 Q17 38 17.5 28.5 Z', `url(#${t}mk)`, L(1.8));
  s += p('M13.5 21.5 Q33 16.5 50.5 21.5 L49.5 26.5 Q33 22.5 14.5 26.5 Z', `url(#${t}rd)`, L(1.9));
  s += p('M13.5 22 L17.5 22 L16.5 33 L13 31 Z M50.5 22 L46.5 22 L47.5 33 L51 31 Z', `url(#${t}gd)`, L(1.4));
  s += p('M27 17.5 L38.5 17.5 L36.5 25 L32.5 29 L28.5 25 Z', `url(#${t}gd)`, L(1.6)) + c(32.5, 22, 1.7, P.gem, L(0.9));
  s += p('M19 28 Q25 25.2 30.8 29 L29.8 30.8 Q25 28 19.8 30 Z M46.5 28 Q40.5 25.2 34.8 29 L35.8 30.8 Q40.5 28 45.5 30 Z', P.skin[0], 'stroke="none"');
  s += eyes34(25.8, 39.4, 32.8, '#e88b22', mood, '#5a4e52');
  s += c(31.2, 37.8, 1.15, '#121012', 'stroke="none"') + c(35.2, 37.8, 1.15, '#121012', 'stroke="none"');
  if (mood === 'hurt') s += p('M27 43 Q33 40 39 43 Q33 45.5 27 43 Z', '#401818', L(1.3));
  else s += p('M25.5 41.2 Q33 43.2 41 40 L39.5 43.8 Q33 46.2 26.5 44 Z', '#211518', L(1.2)) + ln('M28 42.2 Q33 43.5 38 42', '#fffaf0', 1.4);
  return s;
}

function bearHead(P, t, mood) {
  let s = `<defs>${rg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}${vg(`${t}mz`, P.skin[0], P.skin[1], P.skin[2])}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}${vg(`${t}cl`, P.sash[0], P.sash[1], '#562108')}</defs>`;
  s += c(14, 14.5, 7.3, P.fur[1], L(2.3)) + c(14, 14.5, 3.7, P.fur[2], 'stroke="none"');
  s += c(50, 14.5, 7.3, P.fur[1], L(2.3)) + c(50, 14.5, 3.7, P.fur[2], 'stroke="none"');
  s += p('M55.5 11.5 L58.5 13 L57 18 L54 16.5 Z', `url(#${t}gd)`, L(1.2));
  s += p('M9.5 30 Q8.5 9.5 32 8.5 Q55.5 9.5 54.5 30 L57.5 37.5 Q55 44.5 50 47.5 Q43 54.5 32 55.5 Q21 54.5 14 47.5 Q9 44.5 6.5 37.5 Z', `url(#${t}fr)`, L(2.3));
  s += ln('M41 25.5 L45 31', '#1b1517', 1.5);
  s += p('M11.5 20.5 Q32 17.5 52.5 20.5 L51.5 25 Q32 22 12.5 25 Z', `url(#${t}gd)`, L(1.9));
  s += p('M27.5 17.5 L36.5 17.5 L35.5 24.5 L28.5 24.5 Z', `url(#${t}cl)`, L(1.5)) + c(32, 21, 1.7, P.gem, L(0.9));
  s += p('M16 49 Q32 55 48 49 L45 57.5 Q32 61 19 57.5 Z', `url(#${t}cl)`, L(1.9));
  s += p('M15.5 38.5 Q20 31.5 33 32.5 Q45 31.5 49.5 38.5 L50.5 45.5 Q46 53.5 33 55.5 Q20 53.5 14.5 45.5 Z', `url(#${t}mz)`, L(2));
  s += p('M16.5 45.5 Q22 50 33 50.5 Q43 50 48.5 45.5 L45.5 53 L40 54 L33 59.5 L26 54 L20.5 53 Z', P.skin[0], L(1.9));
  s += p('M18 28.5 Q25 25.5 30.8 29.2 L29.8 31 Q25 28 19 30.2 Z M46.5 28.5 Q40 25.5 34.5 29.2 L35.5 31 Q40 28 45.5 30.2 Z', '#f6efe2', 'stroke="none"');
  s += eyes34(26, 39.2, 33.4, '#6b3e18', mood, '#8d8170');
  s += el(33.2, 39.6, 5.2, 3.3, '#181415', L(1.4)) + el(31.5, 38.5, 1.8, 0.9, '#ffffff', 'stroke="none" opacity="0.5"');
  if (mood === 'hurt') s += p('M27 45.5 Q33 43 38.5 45.5 Q33 48 27 45.5 Z', '#4d221c', L(1.3));
  else if (mood === 'focus') s += ln('M26.5 45.8 L39 45.5', O, 2.0);
  else s += ln('M27 45.8 Q33 48 38.5 45.4', O, 1.9);
  return s;
}

function tigerHead(P, t, mood) {
  let s = `<defs>${rg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}${vg(`${t}mz`, P.skin[0], P.skin[1], P.skin[2])}${vg(`${t}ar`, P.sash[0], P.sash[1], '#440c0a')}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}</defs>`;
  s += p('M11 23 L7 7 Q16.5 9.5 23 16 Z', `url(#${t}fr)`, L(2.3)) + p('M12.5 20 L10.5 10.5 L18.5 15 Z', '#241a18', 'stroke="none"');
  s += p('M53 23 L57 7 L51.5 11.5 L54 14 Q48 11 41 16 Z', `url(#${t}fr)`, L(2.3)) + p('M51.5 20 L53 11.5 L45.5 15 Z', '#241a18', 'stroke="none"');
  s += p('M12.5 24 Q14 10.5 32 10.5 Q50 10.5 51.5 24 L60 33.5 L53 38.5 L58.5 44.5 L47 48.5 Q40 55 32 55.5 Q24 55 17 48.5 L5.5 44.5 L11 38.5 L4 33.5 Z', `url(#${t}fr)`, L(2.3));
  s += p('M19 50.5 Q32 54 45 50.5 L42 58 Q32 61 22 58 Z', `url(#${t}ar)`, L(1.9)) + p('M28 53 L36 53 L35 58.5 L29 58.5 Z', `url(#${t}gd)`, L(1.3));
  s += p('M16 39 Q22 33.5 32 34.5 Q42 33.5 48 39 L48.5 46.5 Q40 54.5 32 55 Q24 54.5 15.5 46.5 Z', `url(#${t}mz)`, L(1.9));
  s += p('M28.5 11 L35.5 11 L33.2 21.5 L30.8 21.5 Z M18 14 Q25 15.5 28 21 L25 23.2 Q20.5 18.8 15.5 17.5 Z M46 14 Q39 15.5 36 21 L39 23.2 Q43.5 18.8 48.5 17.5 Z', '#1a1514', 'stroke="none"');
  s += p('M7 33.5 L19.5 35 L16 38.8 L9 36.8 Z M57 33.5 L44.5 35 L48 38.8 L55 36.8 Z M10.5 43 L20.5 42.2 L18 45.8 Z M53.5 43 L43.5 42.2 L46 45.8 Z', '#1a1514', 'stroke="none"');
  s += ln('M18 29 L21 35', '#781d14', 1.3);
  s += p('M17.5 25.8 L30.2 29.8 L29.2 31.8 L18 28.5 Z M46.5 25.8 L33.8 29.8 L34.8 31.8 L46 28.5 Z', '#1a1514', 'stroke="none"');
  s += eyes34(25, 39, 32.6, '#f2a418', mood, '#8a3e10');
  s += p('M27.8 38.5 L36.2 38.5 L32 42.5 Z', '#c44d44', L(1.5));
  s += p('M24.2 45.2 Q32 42.5 39.8 45.2 L38.2 49.8 Q32 51.5 25.8 49.8 Z', '#2e0e12', L(1.4));
  s += p('M25.5 45.5 L27.5 49 L29.4 45.2 Z M34.6 45.2 L36.5 49 L38.5 45.5 Z', '#ffffff', 'stroke="none"');
  return s;
}

function elephantHead(P, t, mood) {
  let s = `<defs>${rg(`${t}sk`, P.fur[0], P.fur[1], P.fur[2])}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}${vg(`${t}tk`, '#fcf5e3', '#e2d3ae', '#ab966c')}${vg(`${t}rd`, P.sash[0], P.sash[1], '#4a0b08')}</defs>`;
  s += p('M16 16 Q1.5 13 2.2 34 Q3.2 48 16 44 Z M48 16 Q62.5 13 61.8 34 Q60.8 48 48 44 Z', P.fur[1], L(2.3));
  s += p('M11 16.5 L4.5 20.5 L6 24.5 L12.5 20 Z M53 16.5 L59.5 20.5 L58 24.5 L51.5 20 Z', `url(#${t}gd)`, L(1.3));
  s += p('M15 30 Q14 8.5 32 8.5 Q50 8.5 49 30 Q49 43 42 48 L22 48 Q15 43 15 30 Z', `url(#${t}sk)`, L(2.3));
  s += p('M17 19 Q32 9.5 47 19 L45 27.5 Q32 23 19 27.5 Z', `url(#${t}gd)`, L(2));
  s += p('M27 12.5 L37 12.5 L35 28.5 L32 32 L29 28.5 Z', `url(#${t}rd)`, L(1.5)) + c(32, 19.5, 2.6, '#ffe97d', L(1.3));
  s += p('M17.5 28 Q24 25 29.8 28.6 L28.8 30.5 Q24 27.8 18.5 30 Z M46.5 28 Q40 25 34.2 28.6 L35.2 30.5 Q40 27.8 45.5 30 Z', '#3c4048', 'stroke="none"');
  s += eyes34(24.5, 39.5, 31.8, '#5c3c1c', mood, '#4c515c');
  s += p('M22 40 Q7 46 5 32 Q11.5 39 20 36.8 Z M42 40 Q57 46 59 32 Q52.5 39 44 36.8 Z', `url(#${t}tk)`, L(2));
  s += p('M13 39.5 L15.5 42.5 L17.8 39.2 L15 37.2 Z M51 39.5 L48.5 42.5 L46.2 39.2 L49 37.2 Z', `url(#${t}gd)`, L(1.2));
  s += p('M24.5 35.5 Q32 33.5 39.5 35.5 Q40.5 47 45.5 53 Q50.5 57.5 53 51.5 Q55 49 57 52.5 Q54.5 61.5 44 61.5 Q34.5 60 31.5 52 Q28.5 47 24.5 45.5 Z', `url(#${t}sk)`, L(2.3));
  s += p('M25.5 36.8 Q32 35.2 38.5 36.8 L39 40.5 Q32 39 26 40.5 Z', `url(#${t}gd)`, L(1.3));
  s += ln('M27.5 43.2 Q32.5 42.2 37.5 43.2 M31.2 48 Q35.8 47.2 40 48.5 M36 53.5 Q40.5 53.2 44.5 54.5', '#3e424c', 1.5);
  return s;
}

function dragonHead(P, t, mood) {
  let s = `<defs>${rg(`${t}sc`, P.fur[0], P.fur[1], P.fur[2])}${vg(`${t}bl`, P.skin[0], P.skin[1], P.skin[2])}${vg(`${t}hn`, P.sash[0], P.sash[1], '#121016')}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}</defs>`;
  s += p('M24 16 Q13 7 8 4 Q12 13 18 20 Z M33 17 Q22 6 15 3 Q20 13 27 21 Z', `url(#${t}hn)`, L(2.2));
  s += p('M16 24 L4 21 L12 30 L5 33 L14 38 L8 42 L18 45 Z', `url(#${t}sc)`, L(2.2));
  s += p('M14 31 Q15 14 32 14 Q43 14 48 22 L59 26.5 L57 35 L46 37 L44 50 Q31 55 18 49 Z', `url(#${t}sc)`, L(2.3));
  s += p('M35 16 Q46 18 55 24.5 L52 27.5 Q44 23 34 21.5 Z', `url(#${t}gd)`, L(1.6));
  s += p('M18 47 Q32 52 45 48 L43 57 Q31 61 19.5 55.5 Z', `url(#${t}bl)`, L(2.0));
  s += p('M34 37 L55 37 L52 45 Q42 48 33 45 Z', '#2a090c', L(1.7));
  s += p('M37 36.5 L39 40.5 L41 36.5 Z M47 36.5 L49 41 L51 36.5 Z M42 44 L44 40 L46 44 Z', '#fff7e0', 'stroke="none"');
  s += el(55.5, 29, 1.8, 1.1, '#ffaa28', L(1.0));
  s += p('M24 23.5 L42 25 L40 29 L25 27 Z', '#24181a', L(1.3));
  if (mood === 'hurt') s += ln('M28 28 L38 30 L28 32', '#ffe966', 2);
  else s += p('M27 29.5 Q33 26.5 39 29.5 Q33 32.8 27 29.5 Z', '#ffea60', L(1.4)) + el(33.8, 29.5, 0.85, 2.0, O, 'stroke="none"') + c(34.5, 28.5, 0.6, '#ffffff', 'stroke="none"');
  return s;
}

function scorpionHead(P, t, mood) {
  let s = `<defs>${rg(`${t}ch`, P.fur[0], P.fur[1], P.fur[2])}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}${vg(`${t}md`, P.skin[0], P.skin[1], P.skin[2])}</defs>`;
  s += p('M16 20 L8 6 L21 14 L27 3 L32 13 L37 3 L43 14 L56 6 L48 20 Z', `url(#${t}gd)`, L(2.2));
  s += p('M13 24 L4 30 L8 37 L5 43 L16 47 Z M51 24 L60 30 L56 37 L59 43 L48 47 Z', `url(#${t}ch)`, L(2.2));
  s += p('M14 27 Q16 14 32 14 Q48 14 50 27 L51 39 Q46 52 32 54 Q18 52 13 39 Z', `url(#${t}ch)`, L(2.3));
  s += p('M16 21 Q32 16 48 21 L46.5 26 Q32 22 17.5 26 Z', '#21132e', L(1.8)) + c(32, 20.5, 2.6, P.gem, L(1.2));
  s += p('M17 48 Q32 54 47 48 L44 57.5 Q32 61 20 57.5 Z', `url(#${t}gd)`, L(1.9));
  s += p('M14 38 Q12 49 24 52 L28 46 Q20 44 20 37 Z M50 38 Q52 49 40 52 L36 46 Q44 44 44 37 Z', `url(#${t}md)`, L(1.9));
  s += p('M17 27 L30 30.2 L29 32.4 L17.5 29.8 Z M47 27 L34 30.2 L35 32.4 L46.5 29.8 Z', '#140b1d', 'stroke="none"');
  if (mood === 'hurt') s += ln('M20 31 L28 33 L20 35 M44 31 L36 33 L44 35', '#9eff68', 2);
  else s += p('M19 32.5 Q24.5 29.8 29.5 32.8 Q24.5 35.8 19 32.5 Z M34.5 32.8 Q39.5 29.8 45 32.5 Q39.5 35.8 34.5 32.8 Z', '#8cff54', L(1.4)) + el(24.8, 32.8, 0.9, 2.0, O, 'stroke="none"') + el(39.2, 32.8, 0.9, 2.0, O, 'stroke="none"');
  s += p('M26 42 Q32 39.5 38 42 L37 46 Q32 47.5 27 46 Z', '#1b0a14', L(1.2)) + p('M28 42.2 L29.5 45.2 L31 42.2 Z M33 42.2 L34.5 45.2 L36 42.2 Z', '#9eff68', 'stroke="none"');
  return s;
}

function centaurHead(P, t, mood) {
  let s = `<defs>${rg(`${t}sk`, P.fur[0], P.fur[1], P.fur[2])}${vg(`${t}hr`, '#362724', '#1d1413', '#0e0908')}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}${vg(`${t}rd`, P.sash[0], P.sash[1], '#460a08')}</defs>`;
  s += p('M18 19 Q3 24 2 41 L8 44 L6 53 L15 55 L20 42 Z', `url(#${t}hr)`, L(2.2));
  s += p('M22 15 Q14 4 8 11 Q16 15 12 22 L26 19 Z M25 14 L32 2.5 L39 14 Z', `url(#${t}hr)`, L(2.1));
  s += p('M24.5 11.5 L36.5 11.5 L35.5 15 L25.5 15 Z', `url(#${t}gd)`, L(1.4));
  s += p('M16 29 Q17 13 33 13 Q48 13 49 28 L48 41 Q44 51 33 53 Q21 51 17 41 Z', `url(#${t}sk)`, L(2.3));
  s += p('M17 48 Q33 53 47 47 L45 57 Q33 61 19 56.5 Z', `url(#${t}rd)`, L(1.9));
  s += p('M18 39 Q23 44 33 43 Q43 44 48 39 L47 47 Q41 55 36 56 L33 60 L29 56 Q22 54 18 47 Z', `url(#${t}hr)`, L(2.0));
  s += p('M17 21.5 Q33 18 48 21.5 L47.5 25 Q33 22.5 18 25 Z', `url(#${t}rd)`, L(1.6)) + ln('M41 34 L45 40', '#701e16', 1.5);
  s += p('M21 26.8 L31.5 29.8 L30.8 31.5 L21.5 29 Z M46 26.8 L36 29.8 L36.8 31.5 L45.5 29 Z', '#1a1110', 'stroke="none"');
  s += eyes34(26.5, 40.5, 32.5, '#6e401c', mood, '#7c4b2c');
  return s;
}

function rhinoHead(P, t, mood) {
  let s = `<defs>${rg(`${t}sk`, P.fur[0], P.fur[1], P.fur[2])}${vg(`${t}hn`, '#f7efe0', '#d4c6aa', '#998c72')}${vg(`${t}bz`, P.gold[0], P.gold[1], P.gold[2])}${vg(`${t}st`, '#909ca8', '#58626e', '#2d333a')}</defs>`;
  s += p('M16 19.5 Q11.5 11 20 11 Q24.5 13.8 23 22 Z', '#555d66', L(2.2));
  s += p('M10 33 Q9.5 17 28 16 Q42.5 17 48.5 29 L53.5 39 Q50.5 49.5 36 51.5 L14.5 49.5 Q10 43.5 10 33 Z', `url(#${t}sk)`, L(2.3));
  s += p('M19.5 17.5 Q33 16 42.5 22 L40.5 26.2 Q32 21.5 20.5 22.5 Z M11 28 L22.5 26.5 L25 40.5 L12.5 42 Z', `url(#${t}st)`, L(1.7));
  s += p('M12 42.5 Q25 46.5 39.5 44.5 L44.5 54 Q27 59 13 54 Z', `url(#${t}bz)`, L(2.1));
  s += c(18.5, 49.8, 1.4, '#ffe288', L(0.7)) + c(27, 51.5, 1.4, '#ffe288', L(0.7)) + c(35.5, 50.2, 1.4, '#ffe288', L(0.7));
  s += p('M34 20 L38 11 L42.5 22 Z', `url(#${t}hn)`, L(2.0));
  s += p('M42 27.5 Q54.5 16 54.5 5 Q60 17 57 22 L54.5 23.5 L56.5 26 Q55 29.5 53.5 32.5 Z', `url(#${t}hn)`, L(2.4));
  s += p('M42 26.2 L53.5 31.5 L52 35 L40.8 29.6 Z', `url(#${t}bz)`, L(1.6));
  s += p('M23.5 25 L43.5 27.2 L41.5 31 L24.5 28.5 Z', '#2a3036', 'stroke="none"');
  if (mood === 'hurt') s += ln('M28 30 L37 32 L28 34', '#ffdf80', 2);
  else s += p('M27.5 31.8 Q33 28.8 38.5 31.8 Q33 34.8 27.5 31.8 Z', '#ffffff', L(1.5)) + c(33.5, 31.8, 2.0, '#c46f1c', 'stroke="none"') + c(33.7, 31.8, 1.1, O, 'stroke="none"');
  s += ln('M39 42.5 L49.8 41.2', O, 2.0);
  return s;
}

const HEAD_FN = { langur: langurHead, bear: bearHead, tiger: tigerHead, elephant: elephantHead, dragon: dragonHead, scorpion: scorpionHead, centaur: centaurHead, rhino: rhinoHead };

function body(P, t) {
  const defs = `<defs>${vg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}${vg(`${t}sk`, P.skin[0], P.skin[1], P.skin[2])}${vg(`${t}dh`, P.dhoti[0], P.dhoti[1], P.dhoti[2])}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}</defs>`;
  const sw = P.broad ? 36 : 33;
  const ww = P.broad ? 28 : 25;
  const xL = (39 - sw) / 2, xR = xL + sw, wL = (39 - ww) / 2, wR = wL + ww;
  let s = defs;
  s += p(`M${xL + 2} 3 Q19.5 0.5 ${xR - 2} 3 Q${xR + 1} 9 ${wR} 21 L${wL} 21 Q${xL - 1} 9 ${xL + 2} 3 Z`, `url(#${t}fr)`, L(2));
  s += p(`M${xL + 5} 7 Q13 13 19 10.5 Q26 13 ${xR - 5} 7 Q28 16 19.5 16.5 Q11 16 ${xL + 5} 7 Z`, P.skin[1], 'stroke="none" opacity="0.4"');
  if (P.id === 'tiger') s += p(`M${xL + 2} 8 L${xL + 9} 10 L${xL + 3} 13 Z M${xR - 2} 8 L${xR - 9} 10 L${xR - 3} 13 Z`, '#1a1514', 'stroke="none"');
  if (P.id === 'scorpion') s += p('M12 4 L19.5 14 L27 4 L23 16 L16 16 Z', P.gem, L(1));
  if (P.id === 'dragon' || P.id === 'rhino' || P.id === 'elephant') {
    s += p(`M${xL - 0.5} 4.5 Q${xL + 5} 1 ${xL + 9.5} 6.5 L${xL + 2.5} 10.5 Z M${xR + 0.5} 4.5 Q${xR - 5} 1 ${xR - 9.5} 6.5 L${xR - 2.5} 10.5 Z`, `url(#${t}gd)`, L(1.4));
  }
  s += p(`M${xL + 3.5} 3 L${xL + 8.5} 2.5 L${wR - 1.5} 20 L${wR - 6} 21 Z`, P.sash[0], L(1.4));
  s += p(`M${wL - 1} 19.5 Q19.5 21.5 ${wR + 1} 19.5 L${wR + 2.5} 29 Q19.5 30.5 ${wL - 2.5} 29 Z`, `url(#${t}dh)`, L(1.8));
  s += p(`M${wL - 0.5} 19.5 Q19.5 21.5 ${wR + 0.5} 19.5 L${wR + 0.5} 22.8 Q19.5 24.5 ${wL - 0.5} 22.8 Z`, `url(#${t}gd)`, L(1.3));
  s += c(19.5, 21.6, 1.8, P.gem, L(0.9));
  return s;
}

function arm(P, t) {
  const defs = `<defs>${hg(`${t}fr`, P.fur[2], P.fur[0], P.fur[2])}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}</defs>`;
  return `${defs}
    ${p('M3.5 6 Q3.5 0.5 8.5 0.5 Q13.5 0.5 13.5 6 L14.5 13 Q14.5 18 12.8 22 L12.5 31 Q8.5 32.5 4.5 31 L4.2 22 Q2.5 18 2.5 13 Z', `url(#${t}fr)`, L(1.8))}
    ${p('M2 9.5 Q8.5 11.5 15 9.5 L14.5 13.5 Q8.5 15 2.5 13.5 Z M3.8 23.5 Q8.5 24.8 13.2 23.5 L12.8 28.2 Q8.5 29.2 4.2 28.2 Z', `url(#${t}gd)`, L(1.3))}`;
}

function hand(P, t) {
  const src = P.mask || P.fur;
  const defs = `<defs>${vg(`${t}mz`, src[0], src[1], src[2])}</defs>`;
  return `${defs}
    ${p('M3.5 4.2 Q3.5 1.5 6.5 1.5 L12 1.5 Q15 1.5 15 4.5 L14.8 10 Q14.5 13.5 10.8 13.5 L6 13.5 Q3.2 13.5 3.2 10 Z', `url(#${t}mz)`, L(1.8))}
    ${r(3.4, 1.5, 11.2, 3, P.gold[1], 1.2, L(1.1))}`;
}

function leg(P, t) {
  const foot = P.id === 'centaur' ? P.coat : P.mask || P.fur;
  const top = P.id === 'centaur' ? P.coat : P.dhoti;
  const defs = `<defs>${hg(`${t}fr`, foot[2], foot[0], foot[2])}${vg(`${t}dh`, top[0], top[1], top[2])}${vg(`${t}mz`, foot[0], foot[1], foot[2])}</defs>`;
  return `${defs}
    ${p('M4.5 1.5 Q11 0 17.5 1.5 L16.8 10.5 Q11 12 5.2 10.5 Z', `url(#${t}dh)`, L(1.7))}
    ${p('M6 10 L16 10 L15.2 16.8 L6.8 16.8 Z', `url(#${t}fr)`, L(1.6))}
    ${r(5.8, 14.2, 10.4, 2.5, P.gold[1], 1, L(1.1))}
    ${p('M6 16.8 L15.5 16.8 L19.8 18.6 Q20.5 21.2 17.8 21.2 L5.4 21.2 Q4 21.2 4 19.2 Q4 17 6 16.8 Z', `url(#${t}mz)`, L(1.7))}`;
}

function tail(P, t) {
  const defs = `<defs>${vg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}</defs>`;
  if (P.id === 'bear' || P.id === 'elephant' || P.id === 'rhino') return `${defs}${c(22, 14, 4.5, `url(#${t}fr)`, L(1.8))}`;
  if (P.id === 'scorpion') {
    // Segmented scorpion tail curving up toward top stinger
    return `<svg viewBox="0 0 44 44">${defs}
      ${p('M34 38 Q16 40 10 27 Q6 13 18 6 Q26 3 31 10 L25 11 Q21 8 16 14 Q13 24 19 31 Q24 35 34 33 Z', `url(#${t}fr)`, L(2.0))}
      ${ln('M12 22 L17 20 M14 14 L19 16 M22 33 L24 37', P.gold[1], 1.4)}
      ${p('M26 7 L37 14 L25 16 Z', P.gem, L(1.4))}</svg>`;
  }
  if (P.id === 'dragon') {
    return `${defs}${p('M26 16 Q16 21 8 16 L3 10 L10 11 L7 18 Q16 18 26 13 Z', `url(#${t}fr)`, L(1.8))}`;
  }
  if (P.id === 'centaur') {
    return `<defs>${vg(`${t}ct`, '#362724', '#1d1413', '#0e0908')}</defs>${p('M26 10 Q13 8 6 20 Q12 20 14 16 Q18 15 26 14 Z', `url(#${t}ct)`, L(1.8))}`;
  }
  return `${defs}${p('M26 15.5 Q18 22.5 9.5 18 Q2 14 4.5 6.5 Q6.5 1.5 12 3.5 Q15.5 5 13 9.2 Q10.5 7 9 8.8 Q7.8 11.8 12.5 14 Q19 16.8 26 12 Z', `url(#${t}fr)`, L(1.8))}`;
}

function wings(P, t) {
  const defs = `<defs>${vg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}</defs>`;
  return `${defs}
    ${p('M38 26 L8 6 L15 18 L4 21 L18 28 L10 32 L38 30 Z', `url(#${t}fr)`, L(2.1))}
    ${ln('M10 9 L35 26 M8 21 L35 28', P.gold[1], 1.4)}`;
}

function horse(P, t) {
  const coat = P.coat || P.fur;
  const defs = `<defs>${vg(`${t}ct`, coat[0], coat[1], coat[2])}${vg(`${t}rd`, P.sash[0], P.sash[1], '#460a08')}</defs>`;
  return `${defs}
    ${p('M4 12 Q4 4 14 4 L34 4 Q42 4 42 13 Q42 20 33 20 L11 20 Q4 20 4 12 Z', `url(#${t}ct)`, L(2.1))}
    ${p('M14 4 L30 4 L29 14 L15 14 Z', `url(#${t}rd)`, L(1.5))}`;
}

function headSvg(P, t, mood) {
  const inner = HEAD_FN[P.id](P, t, mood);
  return `<g transform="translate(2, 2) scale(0.875)">${inner}</g>`;
}

export const HERO_PARTS = {
  head: { w: 60, h: 60, svg: (P, t) => headSvg(P, t, 'idle') },
  head_focus: { w: 60, h: 60, svg: (P, t) => headSvg(P, t, 'focus') },
  head_hurt: { w: 60, h: 60, svg: (P, t) => headSvg(P, t, 'hurt') },
  body_front: { w: 39, h: 31, svg: body },
  arm: { w: 17, h: 33, svg: arm },
  hand: { w: 17, h: 15, svg: hand },
  leg: { w: 21, h: 23, svg: leg },
  tail: { w: 44, h: 44, svg: (P, t) => (P.id === 'scorpion' ? tail(P, t) : `<g transform="translate(8,10)">${tail(P, t)}</g>`) },
  wings: { w: 42, h: 34, svg: wings, only: ['dragon'] },
  horse: { w: 46, h: 24, svg: horse, only: ['centaur'] },
};
