// Painted parallax scenery behind each map: a far layer and a mid layer.
// Each layer is (map width + 2400) wide and 760 tall in world units; its ground band
// (bottom `baseRow` px) is the flat colour the game extends downwards (theme.far / theme.mid).
import { f1, L, shade, mix } from './paint.mjs';

const LH = 760;

function layer(w, res, body) {
  return { w, h: LH, res, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${LH}" viewBox="0 0 ${w} ${LH}">${body}</svg>` };
}

// a soft ridge line filled down to the bottom
function ridge(K, w, base, amp, col, f = 1, step = 20) {
  const p1 = K.rnd() * 6; const p2 = K.rnd() * 6; const p3 = K.rnd() * 6;
  const pts = [[0, LH]];
  const ys = [];
  for (let x = 0; x <= w; x += step) {
    const y = base - amp * (0.55 * Math.sin(x * 0.0019 * f + p1) + 0.3 * Math.sin(x * 0.0051 * f + p2) + 0.15 * Math.sin(x * 0.013 * f + p3));
    pts.push([x, y]);
    ys.push([x, y]);
  }
  pts.push([w, LH]);
  return { svg: `<path d="${L(pts)} Z" fill="${col}"/>`, at: (x) => ys[Math.max(0, Math.min(ys.length - 1, Math.round(x / step)))][1] };
}

function tree(K, x, y, s, col, kind = 'round') {
  let t = `<rect x="${f1(x - 2.5 * s)}" y="${f1(y - 26 * s)}" width="${f1(5 * s)}" height="${f1(26 * s)}" fill="${col}"/>`;
  if (kind === 'palm') {
    t = `<path d="M${x} ${y} Q${f1(x + 6 * s)} ${f1(y - 40 * s)} ${f1(x + 2 * s)} ${f1(y - 80 * s)}" stroke="${col}" stroke-width="${f1(4 * s)}" fill="none"/>`;
    for (let i = 0; i < 7; i++) { const a = -Math.PI + (i / 6) * Math.PI; t += `<path d="M${f1(x + 2 * s)} ${f1(y - 80 * s)} q${f1(Math.cos(a) * 14 * s)} ${f1(Math.sin(a) * 10 * s - 4 * s)} ${f1(Math.cos(a) * 26 * s)} ${f1(Math.sin(a) * 6 * s + 10 * s)}" stroke="${col}" stroke-width="${f1(4 * s)}" fill="none" stroke-linecap="round"/>`; }
    return t;
  }
  if (kind === 'khejri') {
    t += `<ellipse cx="${x}" cy="${f1(y - 34 * s)}" rx="${f1(30 * s)}" ry="${f1(12 * s)}" fill="${col}"/><ellipse cx="${f1(x - 12 * s)}" cy="${f1(y - 42 * s)}" rx="${f1(16 * s)}" ry="${f1(8 * s)}" fill="${col}"/><ellipse cx="${f1(x + 14 * s)}" cy="${f1(y - 44 * s)}" rx="${f1(14 * s)}" ry="${f1(7 * s)}" fill="${col}"/>`;
    return t;
  }
  for (let i = 0; i < 5; i++) t += `<circle cx="${f1(x + K.rr(-14, 14) * s)}" cy="${f1(y - 36 * s + K.rr(-10, 6) * s)}" r="${f1(K.rr(11, 16) * s)}" fill="${col}"/>`;
  return t;
}

function house(x, y, w, h, col, roof = 'flat', trim) {
  let s = `<rect x="${f1(x)}" y="${f1(y - h)}" width="${f1(w)}" height="${f1(h)}" fill="${col}"/>`;
  if (roof === 'flat') s += `<rect x="${f1(x - 2)}" y="${f1(y - h - 5)}" width="${f1(w + 4)}" height="5" fill="${trim || col}"/>`;
  if (roof === 'tile') s += `<path d="M${f1(x - 6)} ${f1(y - h)} L${f1(x + w / 2)} ${f1(y - h - w * 0.35)} L${f1(x + w + 6)} ${f1(y - h)} Z" fill="${trim || col}"/>`;
  if (roof === 'dome') s += `<path d="M${f1(x + w * 0.2)} ${f1(y - h)} Q${f1(x + w / 2)} ${f1(y - h - w * 0.6)} ${f1(x + w * 0.8)} ${f1(y - h)} Z" fill="${trim || col}"/>`;
  return s;
}

export const BACKDROPS = {
  // a hazy coast with a golden skyline of domes and towers
  goldcity(K, map, def) {
    const W = map.w + 2400;
    const [far, mid] = [def.theme.far, def.theme.mid];
    let a = '';
    a += ridge(K, W, 500, 90, shade(far, 0.16), 0.8).svg;
    const r2 = ridge(K, W, 610, 30, far, 1.4);
    a += r2.svg + `<rect x="0" y="640" width="${W}" height="120" fill="${far}"/>`;
    for (let x = 300; x < W; x += K.rr(500, 900)) {
      for (let k = 0; k < 4; k++) a += house(x + k * 56, r2.at(x) + 6, 50, K.rr(30, 60), shade(far, -0.06), K.rnd() < 0.5 ? 'dome' : 'flat', shade('#e2b04a', -0.05));
    }
    let b = '';
    const m1 = ridge(K, W, 664, 14, mid, 2);
    b += m1.svg + `<rect x="0" y="680" width="${W}" height="80" fill="${mid}"/>`;
    for (let x = 60; x < W; x += K.rr(120, 240)) b += tree(K, x, m1.at(x) + 6, K.rr(1.2, 1.8), shade(mid, -0.25), K.rnd() < 0.6 ? 'palm' : 'round');
    for (let x = 200; x < W; x += K.rr(400, 700)) b += house(x, m1.at(x) + 8, 70, 46, '#e0b45a', 'dome', '#f2cc6a');
    return { far: layer(W, 0.5, a), mid: layer(W, 0.6, b) };
  },
  // misty green mountains and dense forest (also used by the caves map)
  jungle(K, map, def) {
    const W = map.w + 2400;
    const [far, mid] = [def.theme.far, def.theme.mid];
    let a = '';
    // tall peaks
    for (let x = -100; x < W; x += K.rr(260, 420)) {
      const h = K.rr(220, 380); const w = K.rr(240, 380);
      a += `<path d="M${f1(x)} 640 L${f1(x + w * 0.45)} ${f1(640 - h)} L${f1(x + w * 0.55)} ${f1(640 - h + 14)} L${f1(x + w)} 640 Z" fill="${shade(far, 0.18)}"/>`;
    }
    const r2 = ridge(K, W, 560, 70, far, 1.3);
    a += r2.svg + `<rect x="0" y="640" width="${W}" height="120" fill="${far}"/>`;
    for (let x = 40; x < W; x += K.rr(40, 90)) a += tree(K, x, r2.at(x) + 10, K.rr(0.9, 1.4), shade(far, -0.12));
    let b = '';
    const m1 = ridge(K, W, 650, 26, mid, 2);
    b += m1.svg + `<rect x="0" y="680" width="${W}" height="80" fill="${mid}"/>`;
    for (let x = 20; x < W; x += K.rr(50, 110)) b += tree(K, x, m1.at(x) + 8, K.rr(1.5, 2.3), shade(mid, K.rr(-0.3, -0.12)), K.rnd() < 0.15 ? 'palm' : 'round');
    return { far: layer(W, 0.5, a), mid: layer(W, 0.6, b) };
  },
  fort(K, map, def) {
    const W = map.w + 2400;
    const [far, mid] = [def.theme.far, def.theme.mid];
    // far: Aravalli ridges with a long fort wall following the crest
    let a = '';
    const r1 = ridge(K, W, 470, 110, shade(far, 0.12), 0.8);
    a += r1.svg;
    const wallPts = [];
    for (let x = 200; x < W * 0.62; x += 16) wallPts.push([x, r1.at(x) - 10]);
    a += `<path d="${L(wallPts)}" fill="none" stroke="${shade(far, -0.06)}" stroke-width="10"/>`;
    for (let x = 260; x < W * 0.62; x += 380) a += `<rect x="${x - 14}" y="${f1(r1.at(x) - 40)}" width="28" height="34" fill="${shade(far, -0.06)}"/><path d="M${x - 16} ${f1(r1.at(x) - 40)} q16 -22 32 0 Z" fill="${shade(far, -0.06)}"/>`;
    const r2 = ridge(K, W, 600, 70, far, 1.3);
    a += r2.svg + `<rect x="0" y="640" width="${W}" height="120" fill="${far}"/>`;
    // mid: scrub plain with khejri trees and small flat-roofed houses
    let b = '';
    const m1 = ridge(K, W, 650, 26, mid, 2);
    b += m1.svg + `<rect x="0" y="680" width="${W}" height="80" fill="${mid}"/>`;
    for (let x = 80; x < W; x += K.rr(140, 340)) b += tree(K, x, m1.at(x) + 6, K.rr(1, 1.5), shade(mid, -0.2), 'khejri');
    for (let x = 400; x < W; x += K.rr(700, 1200)) for (let k = 0; k < 3; k++) b += house(x + k * 46, m1.at(x) + 8, 40, K.rr(22, 34), shade(mid, -0.12), 'flat', shade(mid, -0.18));
    return { far: layer(W, 0.5, a), mid: layer(W, 0.6, b) };
  },
  stepwell(K, map, def) {
    const W = map.w + 2400;
    const [far, mid] = [def.theme.far, def.theme.mid];
    let a = '';
    const r1 = ridge(K, W, 560, 60, shade(far, 0.1), 0.6);
    a += r1.svg;
    // a hazy old town: havelis, flat roofs, a few domed pavilions
    for (let x = 100; x < W; x += K.rr(60, 130)) {
      const h = K.rr(40, 110);
      a += house(x, 650, K.rr(50, 90), h, shade(far, -K.rr(0.02, 0.1)), K.rnd() < 0.18 ? 'dome' : 'flat', shade(far, -0.12));
    }
    a += `<rect x="0" y="640" width="${W}" height="120" fill="${far}"/>`;
    let b = '';
    const m1 = ridge(K, W, 660, 34, mid, 1.6);
    b += m1.svg + `<rect x="0" y="680" width="${W}" height="80" fill="${mid}"/>`;
    for (let x = 60; x < W; x += K.rr(160, 380)) b += tree(K, x, m1.at(x) + 6, K.rr(1, 1.6), shade(mid, -0.22), 'khejri');
    for (let x = 300; x < W; x += K.rr(500, 900)) b += `<path d="M${x} ${f1(m1.at(x) + 4)} q60 -26 120 0" fill="none" stroke="${shade(mid, -0.15)}" stroke-width="10"/>`;
    return { far: layer(W, 0.5, a), mid: layer(W, 0.6, b) };
  },
  village(K, map, def) {
    const W = map.w + 2400;
    const [far, mid] = [def.theme.far, def.theme.mid];
    let a = '';
    a += ridge(K, W, 480, 120, shade(far, 0.14), 0.7).svg;
    const r2 = ridge(K, W, 590, 60, far, 1.2);
    a += r2.svg + `<rect x="0" y="640" width="${W}" height="120" fill="${far}"/>`;
    for (let x = 100; x < W; x += K.rr(120, 260)) a += tree(K, x, r2.at(x) + 8, K.rr(0.8, 1.2), shade(far, -0.1), K.rnd() < 0.25 ? 'palm' : 'round');
    let b = '';
    const m1 = ridge(K, W, 662, 18, mid, 2.2);
    b += m1.svg + `<rect x="0" y="680" width="${W}" height="80" fill="${mid}"/>`;
    // field strips in two greens and mustard yellow
    for (let x = 0; x < W; x += K.rr(160, 320)) b += `<rect x="${f1(x)}" y="${f1(m1.at(x) + 6)}" width="${f1(K.rr(120, 260))}" height="12" fill="${K.pick([shade(mid, 0.1), shade(mid, -0.06), '#d7cf6a'])}" opacity="0.8"/>`;
    for (let x = 80; x < W; x += K.rr(150, 300)) b += tree(K, x, m1.at(x) + 6, K.rr(1.2, 1.8), shade(mid, -0.25), K.rnd() < 0.3 ? 'palm' : 'round');
    for (let x = 500; x < W; x += K.rr(600, 1000)) for (let k = 0; k < 2; k++) b += house(x + k * 60, m1.at(x) + 8, 48, 30, '#c9a483', 'tile', '#a9634a');
    // electric poles with sagging wires
    const poles = [];
    for (let x = 120; x < W; x += 320) poles.push([x, m1.at(x) + 6]);
    for (const [x, y] of poles) b += `<path d="M${x} ${y} L${x} ${y - 110} M${x - 14} ${y - 104} h28" stroke="${shade(mid, -0.35)}" stroke-width="4"/>`;
    for (let i = 1; i < poles.length; i++) b += `<path d="M${poles[i - 1][0]} ${poles[i - 1][1] - 104} Q${(poles[i - 1][0] + poles[i][0]) / 2} ${poles[i][1] - 84} ${poles[i][0]} ${poles[i][1] - 104}" fill="none" stroke="${shade(mid, -0.35)}" stroke-width="1.5"/>`;
    return { far: layer(W, 0.5, a), mid: layer(W, 0.6, b) };
  },
  railyard(K, map, def) {
    const W = map.w + 2400;
    const [far, mid] = [def.theme.far, def.theme.mid];
    // far: a crowded town of concrete houses with water tanks on the roofs
    let a = '';
    for (let x = 0; x < W; x += K.rr(50, 110)) {
      const w = K.rr(46, 100);
      const h = K.rr(60, 200);
      const c = shade(far, -K.rr(0, 0.12));
      a += house(x, 650, w, h, c, 'flat', shade(c, -0.08));
      if (K.rnd() < 0.5) a += `<rect x="${f1(x + w * 0.3)}" y="${f1(650 - h - 22)}" width="18" height="16" fill="${shade(c, -0.25)}"/>`;
      for (let wy = 650 - h + 14; wy < 630; wy += 26) for (let wx = x + 8; wx < x + w - 12; wx += 20) a += `<rect x="${f1(wx)}" y="${f1(wy)}" width="9" height="12" fill="${shade(c, -0.14)}"/>`;
    }
    a += `<rect x="0" y="640" width="${W}" height="120" fill="${far}"/>`;
    // mid: a boundary wall, trees, a line of goods wagons
    let b = '';
    b += `<rect x="0" y="644" width="${W}" height="36" fill="${shade(mid, 0.08)}"/><rect x="0" y="680" width="${W}" height="80" fill="${mid}"/>`;
    for (let x = 0; x < W; x += 60) b += `<rect x="${x}" y="640" width="8" height="40" fill="${shade(mid, -0.05)}"/>`;
    for (let x = 60; x < W; x += K.rr(140, 300)) b += tree(K, x, 650, K.rr(1.2, 1.8), shade(mid, -0.25), K.rnd() < 0.2 ? 'palm' : 'round');
    for (let x = 300; x < W; x += 1600) for (let k = 0; k < 8; k++) b += `<rect x="${x + k * 132}" y="626" width="124" height="52" fill="${shade('#8a6a58', 0.25)}"/><rect x="${x + k * 132}" y="626" width="124" height="6" fill="${shade('#8a6a58', 0.1)}"/>`;
    return { far: layer(W, 0.5, a), mid: layer(W, 0.6, b) };
  },
};
