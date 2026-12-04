// Vector SVG part definitions for playable animal-warrior heroes (4x PNG render via tools/render-heroes.mjs).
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
    id: 'langur',
    broad: false,
    fur: ['#e2d4bc', '#bda886', '#7d6b4e'],
    skin: ['#fcf8f0', '#ece2d0', '#bfb299'],
    mask: ['#54474e', '#3a3036', '#282024'],
    sash: ['#e64932', '#ab2618'],
    dhoti: ['#c93f2b', '#8d2216', '#54110a'],
    gold: ['#ffeb82', '#e09a24', '#8a520a'],
    gem: '#58ffe8',
  },
  bear: {
    id: 'bear',
    broad: true,
    fur: ['#6b5c62', '#3f3539', '#1e181a'],
    skin: ['#fbf6eb', '#e2d7c4', '#aea08a'],
    mask: ['#fbf6eb', '#e2d7c4', '#aea08a'],
    sash: ['#d8702e', '#9c4616'],
    dhoti: ['#a24e1c', '#703210', '#441d06'],
    gold: ['#f7ba66', '#b86c22', '#64340a'],
    gem: '#ff9842',
  },
};

function eyes34(lx, rx, y, iris, mood, lidCol) {
  if (mood === 'hurt') {
    return ln(`M${lx - 4} ${y - 1.8} L${lx + 3.5} ${y} L${lx - 4} ${y + 1.8}`, O, 2.0)
      + ln(`M${rx + 4} ${y - 1.8} L${rx - 3.5} ${y} L${rx + 4} ${y + 1.8}`, O, 2.0);
  }
  const w = 4.5;
  const h = mood === 'focus' ? 2.15 : 2.8;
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
  let s = `<defs>
    ${rg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}
    ${vg(`${t}mk`, P.mask[0], P.mask[1], P.mask[2])}
    ${vg(`${t}bd`, P.skin[0], P.skin[1], P.skin[2])}
    ${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}
    ${vg(`${t}rd`, P.sash[0], P.sash[1], '#66110a')}
  </defs>`;
  s += p('M13 26 Q3 24 4.2 34 Q5 41.5 14 39 Z', P.fur[1], L(2.2));
  s += p('M11.5 29 Q7.2 30.5 7.8 34.5 Q8.8 37.2 12.2 36.2', 'none', 'stroke="#594933" stroke-width="1.5" stroke-linecap="round"');
  s += c(7.2, 40.8, 2.6, `url(#${t}gd)`, L(1.3)) + c(6.6, 40.2, 0.8, '#fff7c2', 'stroke="none"');
  s += p('M51 26 Q60.8 24 59.5 34 Q58.5 41.5 50 39 Z', P.fur[1], L(2.2));
  s += p('M52.5 29 Q56.8 30.5 56.2 34.5 Q55.2 37.2 51.8 36.2', 'none', 'stroke="#594933" stroke-width="1.5" stroke-linecap="round"');
  s += c(56.8, 40.8, 2.6, `url(#${t}gd)`, L(1.3)) + c(56.2, 40.2, 0.8, '#fff7c2', 'stroke="none"');
  s += p('M12 33 Q12 14 23 11.5 L27.5 4 L32.5 9.5 L37.8 4.2 L42 11.5 Q52 14 52 33 L54.5 38 Q50 51 33 54 Q15 51 9.5 38 Z', `url(#${t}fr)`, L(2.3));
  s += ln('M20 14 Q32 10.5 44 14', '#ffffff', 1.2).replace('/>', ' opacity="0.26"/>');
  s += p('M9.5 35 Q13 40 19 37.5 Q33 41 46.5 37.5 Q51.5 40 54.5 35 L52 46 L46.5 49.5 L44 54.5 L38 54 L33 59.5 L27 54 L21 54.5 L18 49.5 L12.5 46 Z', `url(#${t}bd)`, L(2.2));
  s += ln('M17 44 L19.5 48.5 M25 50 L27 54 M33 51 L33 56.5 M41 50 L39 54 M48 44 L45.5 48.5', P.skin[2], 1.2);
  s += p('M17.5 28.5 Q20 20 33 20 Q45.5 20 47.5 28.5 Q48.5 38 42.5 43.5 Q33 47 23.5 43.5 Q17 38 17.5 28.5 Z', `url(#${t}mk)`, L(1.8));
  s += ln('M19.5 36.5 Q23 39 27 38.5 M45.5 36.5 Q42 39 38 38.5', '#55494d', 1.1);
  s += p('M13.5 21.5 Q33 16.5 50.5 21.5 L49.5 26.5 Q33 22.5 14.5 26.5 Z', `url(#${t}rd)`, L(1.9));
  s += p('M13.5 22 L17.5 22 L16.5 33 L13 31 Z', `url(#${t}gd)`, L(1.4));
  s += p('M50.5 22 L46.5 22 L47.5 33 L51 31 Z', `url(#${t}gd)`, L(1.4));
  s += p('M27 17.5 L38.5 17.5 L36.5 25 L32.5 29 L28.5 25 Z', `url(#${t}gd)`, L(1.6));
  s += c(32.5, 22, 1.7, P.gem, L(0.9));
  if (mood === 'focus') {
    s += p('M18.5 26.5 L31 29.8 L30 31.5 L19.2 28.8 Z', P.skin[0], 'stroke="none"');
    s += p('M47 26.5 L34.5 29.8 L35.5 31.5 L46.3 28.8 Z', P.skin[0], 'stroke="none"');
  } else {
    s += p('M19 28 Q25 25.2 30.8 29 L29.8 30.8 Q25 28 19.8 30 Z', P.skin[0], 'stroke="none"');
    s += p('M46.5 28 Q40.5 25.2 34.8 29 L35.8 30.8 Q40.5 28 45.5 30 Z', P.skin[0], 'stroke="none"');
  }
  s += eyes34(25.8, 39.4, 32.8, '#e88b22', mood, '#5a4e52');
  s += c(31.2, 37.8, 1.15, '#121012', 'stroke="none"') + c(35.2, 37.8, 1.15, '#121012', 'stroke="none"');
  if (mood === 'hurt') {
    s += p('M27 43 Q33 40 39 43 Q33 45.5 27 43 Z', '#401818', L(1.3));
  } else {
    s += p('M25.5 41.2 Q33 43.2 41 40 L39.5 43.8 Q33 46.2 26.5 44 Z', '#211518', L(1.2));
    s += p('M27 41.4 L28.5 43.6 L30.2 41.8 Z', '#fffaf0', 'stroke="none"');
    s += p('M39 40.6 L37.5 43.2 L35.8 41.5 Z', '#fffaf0', 'stroke="none"');
    s += ln('M28 42.2 Q33 43.5 38 42', '#fffaf0', 1.4);
  }
  return s;
}

function bearHead(P, t, mood) {
  let s = `<defs>
    ${rg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}
    ${vg(`${t}mz`, P.skin[0], P.skin[1], P.skin[2])}
    ${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}
    ${vg(`${t}cl`, P.sash[0], P.sash[1], '#562108')}
  </defs>`;
  s += c(14, 14.5, 7.3, P.fur[1], L(2.3)) + c(14, 14.5, 3.7, P.fur[2], 'stroke="none"');
  s += c(50, 14.5, 7.3, P.fur[1], L(2.3)) + c(50, 14.5, 3.7, P.fur[2], 'stroke="none"');
  s += p('M55.5 11.5 L58.5 13 L57 18 L54 16.5 Z', `url(#${t}gd)`, L(1.2));
  s += p('M9.5 30 Q8.5 9.5 32 8.5 Q55.5 9.5 54.5 30 L57.5 37.5 Q55 44.5 50 47.5 Q43 54.5 32 55.5 Q21 54.5 14 47.5 Q9 44.5 6.5 37.5 Z', `url(#${t}fr)`, L(2.3));
  s += ln('M18 11.5 Q32 8.8 46 11.5', '#ffffff', 1.3).replace('/>', ' opacity="0.22"/>');
  s += ln('M41 25.5 L45 31', '#1b1517', 1.5);
  s += p('M11.5 20.5 Q32 17.5 52.5 20.5 L51.5 25 Q32 22 12.5 25 Z', `url(#${t}gd)`, L(1.9));
  s += p('M27.5 17.5 L36.5 17.5 L35.5 24.5 L28.5 24.5 Z', `url(#${t}cl)`, L(1.5));
  s += c(32, 21, 1.7, P.gem, L(0.9));
  s += p('M16 49 Q32 55 48 49 L45 57.5 Q32 61 19 57.5 Z', `url(#${t}cl)`, L(1.9));
  s += p('M15.5 38.5 Q20 31.5 33 32.5 Q45 31.5 49.5 38.5 L50.5 45.5 Q46 53.5 33 55.5 Q20 53.5 14.5 45.5 Z', `url(#${t}mz)`, L(2));
  s += p('M16.5 45.5 Q22 50 33 50.5 Q43 50 48.5 45.5 L45.5 53 L40 54 L33 59.5 L26 54 L20.5 53 Z', P.skin[0], L(1.9));
  s += ln('M23 50.5 L25 54 M32.5 52 L32.5 57.5 M42 50.5 L40 54', '#9e917d', 1.3);
  if (mood === 'focus') {
    s += p('M18 27 L31 30 L30 31.8 L19 29.2 Z', '#f6efe2', 'stroke="none"');
    s += p('M46.5 27 L34 30 L35 31.8 L45.5 29.2 Z', '#f6efe2', 'stroke="none"');
  } else {
    s += p('M18 28.5 Q25 25.5 30.8 29.2 L29.8 31 Q25 28 19 30.2 Z', '#f6efe2', 'stroke="none"');
    s += p('M46.5 28.5 Q40 25.5 34.5 29.2 L35.5 31 Q40 28 45.5 30.2 Z', '#f6efe2', 'stroke="none"');
  }
  s += eyes34(26, 39.2, 33.4, '#6b3e18', mood, '#8d8170');
  s += el(33.2, 39.6, 5.2, 3.3, '#181415', L(1.4)) + el(31.5, 38.5, 1.8, 0.9, '#ffffff', 'stroke="none" opacity="0.5"');
  if (mood === 'hurt') s += p('M27 45.5 Q33 43 38.5 45.5 Q33 48 27 45.5 Z', '#4d221c', L(1.3));
  else if (mood === 'focus') s += ln('M26.5 45.8 L39 45.5', O, 2.0);
  else s += ln('M27 45.8 Q33 48 38.5 45.4', O, 1.9);
  return s;
}

function body(P, t) {
  const defs = `<defs>${vg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}${vg(`${t}sk`, P.skin[0], P.skin[1], P.skin[2])}${vg(`${t}dh`, P.dhoti[0], P.dhoti[1], P.dhoti[2])}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}</defs>`;
  const broad = P.broad;
  const sw = broad ? 36 : 33;
  const ww = broad ? 28 : 25;
  const xL = (39 - sw) / 2;
  const xR = xL + sw;
  const wL = (39 - ww) / 2;
  const wR = wL + ww;
  let s = defs;
  s += p(`M${xL + 2} 3 Q19.5 0.5 ${xR - 2} 3 Q${xR + 1} 9 ${wR} 21 L${wL} 21 Q${xL - 1} 9 ${xL + 2} 3 Z`, `url(#${t}fr)`, L(2));
  s += p('M13.5 1.5 L25.5 1.5 L23 6 L16 6 Z', P.fur[1], L(1.3));
  s += p(`M${xL + 5} 7 Q13 13 19 10.5 Q26 13 ${xR - 5} 7 Q28 16 19.5 16.5 Q11 16 ${xL + 5} 7 Z`, P.skin[1], 'stroke="none" opacity="0.38"');
  s += ln('M12 11.5 Q15.5 13 19 11.5 M20 11.5 Q23.5 13 27 11.5', P.fur[2], 1.15);
  s += ln('M19.5 12 L19.5 18.5', P.fur[2], 1);
  if (P.id === 'bear') {
    for (let i = 0; i < 7; i++) {
      const bx = 11 + i * 2.8;
      const by = 6.2 + Math.sin((i / 6) * Math.PI) * 5.2;
      s += c(bx, by, 1.8, i % 2 ? '#8f471e' : '#d89440', L(0.9));
    }
  } else {
    s += p(`M${xL - 0.5} 4.5 Q${xL + 5} 1 ${xL + 9.5} 6.5 L${xL + 2.5} 10.5 Q${xL - 1} 8 ${xL - 0.5} 4.5 Z`, `url(#${t}gd)`, L(1.4));
    s += p(`M${xR + 0.5} 4.5 Q${xR - 5} 1 ${xR - 9.5} 6.5 L${xR - 2.5} 10.5 Q${xR + 1} 8 ${xR + 0.5} 4.5 Z`, `url(#${t}gd)`, L(1.4));
    s += ln('M11.5 5.8 Q19.5 12.2 27.5 5.8', P.gold[0], 2.1);
    s += c(19.5, 9.6, 1.7, P.gem, L(0.8));
  }
  s += p(`M${xL + 3.5} 3 L${xL + 8.5} 2.5 L${wR - 1.5} 20 L${wR - 6} 21 Z`, P.sash[0], L(1.4));
  s += ln(`M${xL + 6} 3.5 L${wR - 3.5} 20`, P.gold[0], 0.9);
  s += p(`M${wL - 1} 19.5 Q19.5 21.5 ${wR + 1} 19.5 L${wR + 2.5} 29 Q19.5 30.5 ${wL - 2.5} 29 Z`, `url(#${t}dh)`, L(1.8));
  s += p(`M${wL - 0.5} 19.5 Q19.5 21.5 ${wR + 0.5} 19.5 L${wR + 0.5} 22.8 Q19.5 24.5 ${wL - 0.5} 22.8 Z`, `url(#${t}gd)`, L(1.3));
  s += p('M16.5 23 L22.5 23 L24 29.6 Q19.5 30.6 15 29.6 Z', P.dhoti[0], L(1.2));
  s += ln(`M${wL + 1.5} 27.5 Q19.5 29 ${wR - 1.5} 27.5`, P.gold[0], 1.3);
  s += c(19.5, 21.6, 1.8, P.gem, L(0.9));
  return s;
}

function arm(P, t) {
  const defs = `<defs>${hg(`${t}fr`, P.fur[2], P.fur[0], P.fur[2])}${vg(`${t}gd`, P.gold[0], P.gold[1], P.gold[2])}</defs>`;
  let s = defs;
  s += p('M3.5 6 Q3.5 0.5 8.5 0.5 Q13.5 0.5 13.5 6 L14.5 13 Q14.5 18 12.8 22 L12.5 31 Q8.5 32.5 4.5 31 L4.2 22 Q2.5 18 2.5 13 Z', `url(#${t}fr)`, L(1.8));
  s += ln('M6.5 5 Q8.5 7 10.5 5', P.fur[0], 1.1);
  s += p('M2 9.5 Q8.5 11.5 15 9.5 L14.5 13.5 Q8.5 15 2.5 13.5 Z', `url(#${t}gd)`, L(1.3));
  s += p('M3.8 23.5 Q8.5 24.8 13.2 23.5 L12.8 28.2 Q8.5 29.2 4.2 28.2 Z', `url(#${t}gd)`, L(1.3));
  return s;
}

function hand(P, t) {
  const src = P.id === 'langur' ? P.mask : P.skin;
  const defs = `<defs>${vg(`${t}mz`, src[0], src[1], src[2])}</defs>`;
  return `${defs}
  ${p('M3.5 4.2 Q3.5 1.5 6.5 1.5 L12 1.5 Q15 1.5 15 4.5 L14.8 10 Q14.5 13.5 10.8 13.5 L6 13.5 Q3.2 13.5 3.2 10 Z', `url(#${t}mz)`, L(1.8))}
  ${r(3.4, 1.5, 11.2, 3, P.gold[1], 1.2, L(1.1))}
  ${ln('M6.5 8.5 L6.5 12.2 M9.5 8.5 L9.5 12.5 M12.2 8.5 L12.2 12.2', src[2], 1.1)}`;
}

function leg(P, t) {
  const foot = P.id === 'langur' ? P.mask : P.skin;
  const defs = `<defs>${hg(`${t}fr`, P.fur[2], P.fur[0], P.fur[2])}${vg(`${t}dh`, P.dhoti[0], P.dhoti[1], P.dhoti[2])}${vg(`${t}mz`, foot[0], foot[1], foot[2])}</defs>`;
  return `${defs}
  ${p('M4.5 1.5 Q11 0 17.5 1.5 L16.8 10.5 Q11 12 5.2 10.5 Z', `url(#${t}dh)`, L(1.7))}
  ${ln('M7 9 Q11 10.5 15 9', P.gold[0], 1.1)}
  ${p('M6 10 L16 10 L15.2 16.8 L6.8 16.8 Z', `url(#${t}fr)`, L(1.6))}
  ${r(5.8, 14.2, 10.4, 2.5, P.gold[1], 1, L(1.1))}
  ${p('M6 16.8 L15.5 16.8 L19.8 18.6 Q20.5 21.2 17.8 21.2 L5.4 21.2 Q4 21.2 4 19.2 Q4 17 6 16.8 Z', `url(#${t}mz)`, L(1.7))}
  ${ln('M14.5 19.6 L18 19.6', foot[2], 1)}`;
}

function tail(P, t) {
  const defs = `<defs>${vg(`${t}fr`, P.fur[0], P.fur[1], P.fur[2])}</defs>`;
  if (P.id === 'bear') return `${defs}${c(22, 14, 4.5, `url(#${t}fr)`, L(1.8))}`;
  return `${defs}
  ${p('M26 15.5 Q18 22.5 9.5 18 Q2 14 4.5 6.5 Q6.5 1.5 12 3.5 Q15.5 5 13 9.2 Q10.5 7 9 8.8 Q7.8 11.8 12.5 14 Q19 16.8 26 12 Z', `url(#${t}fr)`, L(1.8))}
  ${ln('M24.5 13.8 Q16 18 9.5 14 Q6.5 11.5 6.8 8', P.fur[0], 1.4)}`;
}

function headSvg(P, t, mood) {
  const inner = P.id === 'bear' ? bearHead(P, t, mood) : langurHead(P, t, mood);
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
  tail: { w: 28, h: 24, svg: tail },
};
