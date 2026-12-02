// Maps are built from natural terrain shapes rasterised into a collision mask.
// Shapes: { pts, carve? }  planks: [x, y, w, h]  spawns/spots: [x, probeY, ...] placed on the first surface below probeY.
import { makeMask, rasterPoly, solidAt, island, groundPoly, pillar, mirrorPts, prepareTerrain, bboxOf } from './terrain.js';
import { rng } from './art.js';

function surfaceAt(T, x, fromY) {
  let y = Math.max(0, fromY);
  while (y < T.h && !solidAt(T, x, y)) y += 2;
  while (y > 0 && solidAt(T, x, y - 1)) y -= 1;
  return y;
}

// Highest surface under a body of half-width hw, so a spawn never clips into a slope.
function surfaceBelow(T, x, fromY, hw = 13) {
  return Math.min(surfaceAt(T, x - hw, fromY), surfaceAt(T, x, fromY), surfaceAt(T, x + hw, fromY));
}

function build(raw) {
  // squash everything vertically by yScale: shapes, planks, spawns, pickups and the map height
  const k = raw.yScale || 1;
  const sy = (y) => Math.round(y * k);
  const def = {
    ...raw,
    h: sy(raw.h),
    skyTop: raw.skyTop ? sy(raw.skyTop) : 0,
    shapes: raw.shapes.map((s) => ({ ...s, pts: s.pts.map(([x, y]) => [x, sy(y)]) })),
    planks: (raw.planks || []).map(([x, y, w, h]) => [x, sy(y), w, h]),
    spawns: raw.spawns.map(([x, y]) => [x, sy(y)]),
    spots: raw.spots.map(([x, y, ...rest]) => [x, sy(y), ...rest]),
  };
  const T = makeMask(def.w, def.h);
  const shapes = def.shapes.map((s) => ({ ...s, bb: bboxOf(s.pts) }));
  for (const s of shapes) if (!s.carve) rasterPoly(T, s.pts, 1);
  for (const s of shapes) if (s.carve) rasterPoly(T, s.pts, 0);
  const solids = (def.planks || []).map(([x, y, w, h]) => ({ x, y, w, h, s: 6 }));
  for (const p of solids) rasterPoly(T, [[p.x, p.y], [p.x + p.w, p.y], [p.x + p.w, p.y + p.h], [p.x, p.y + p.h]], 1);
  const spawns = def.spawns.map(([x, probe]) => ({ x, y: surfaceBelow(T, x, probe) }));
  const spots = def.spots.map(([x, probe, kind, key]) => ({
    x,
    y: surfaceBelow(T, x, probe),
    kind,
    key: key || null,
    respawn: kind === 'weapon' ? 20 : kind === 'health' ? 18 : 15,
  }));
  const map = {
    name: def.name, w: def.w, h: def.h, sky: def.sky, theme: def.theme || {},
    terrain: T, shapes, solids, spawns, spots, hazards: [], pads: [],
    skyTop: def.skyTop || 0,
    structureTop: Math.min(...shapes.filter((s) => !s.carve).map((s) => s.bb[1])),
  };
  prepareTerrain(map);
  return map;
}

// ---------- Jungle Ridge: mirrored, central mountain with a tunnel ----------
const W = 3600;
const H = 2000;
const mid = W / 2;

// symmetric rolling ground that rises into cliffs at both edges
const groundY = (x) => {
  const d = Math.abs(x - mid);
  return 1790 - 55 * Math.cos(d / 210) - 30 * Math.sin(d / 95 + 0.8) - (d > 1500 ? (d - 1500) * 0.72 : 0);
};

function both(pts) {
  return [{ pts }, { pts: mirrorPts(pts, W) }];
}

// terrain heights scaled from their base line
const scaleH = (pts, base, k) => pts.map(([x, y]) => [x, Math.round(base - (base - y) * k)]);
const HILL = 0.8;
const mountainLeft = scaleH([
  [1230, 1830], [1290, 1720], [1350, 1640], [1410, 1560], [1460, 1470], [1520, 1380],
  [1570, 1300], [1630, 1230], [1690, 1170], [1745, 1135], [1800, 1125],
], 1830, HILL);
const mountain = mountainLeft.concat(mountainLeft.slice(0, -1).map(([x, y]) => [W - x, y]).reverse());
// tunnel through the hill: floor meets the slopes, and each mouth is cut back to a
// solid vertical face so the roof never thins to a sliver
const MOUTH = 1640;
const tunnel = [[1380, 1250], [MOUTH, 1250]];
for (let x = MOUTH; x <= W - MOUTH; x += 30) tunnel.push([x, 1415 - Math.sin(((x - MOUTH) / (W - 2 * MOUTH)) * Math.PI) * 30]);
tunnel.push([W - MOUTH, 1250], [W - 1380, 1250]);
for (let x = W - 1380; x >= 1380; x -= 30) tunnel.push([x, 1655 - Math.abs(x - mid) * 0.04]);

const jungle = build({
  name: 'Jungle Ridge',
  w: W,
  h: H,
  yScale: 0.5,
  skyTop: 400,
  sky: ['#bfd0d6', '#d3dfe0', '#e0e8ea'],
  theme: { jungle: true, far: '#a9b8bd', mid: '#97b380', detail: '#7f9c6c', windows: false, vignette: 0.08 },
  shapes: [
    { pts: groundPoly(0, W, H + 10, groundY) },
    { pts: mountain },
    { pts: tunnel, carve: true, roof: [MOUTH, W - MOUTH] },
    ...both(scaleH([[0, 1100], [150, 1090], [250, 1120], [290, 1240], [270, 1400], [300, 1560], [280, 1700], [0, 1760]], 1760, HILL)),
    ...both(island(380, 900, 1180, 190, 11)),
    ...both(island(820, 1220, 860, 160, 23)),
    ...both(pillar(660, 1536, 1800, 90, 31)),
    ...both(island(1180, 1440, 560, 110, 47)),
    { pts: island(1640, 1960, 680, 140, 59) },
  ],
  planks: [
    [915, 1196, 250, 14], [W - 1165, 1196, 250, 14],
  ],
  spawns: [
    [mid, 1000], [1560, 1570], [W - 1560, 1570],
    ...[[150, 1200], [460, 1400], [960, 1400], [640, 1100], [1020, 800], [1300, 500]].flatMap(([x, y]) => [[x, y], [W - x, y]]),
  ],
  spots: [
    [mid, 600, 'weapon', 'sniper'], [mid, 1570, 'weapon', 'rocket'], [mid - 120, 1000, 'health'],
    [560, 1100, 'weapon', 'shotgun'], [W - 560, 1100, 'weapon', 'smg'],
    [980, 800, 'weapon', 'assault'], [W - 980, 800, 'weapon', 'assault'],
    [1300, 500, 'weapon', 'shotgun'], [W - 1300, 500, 'weapon', 'flamer'],
    ...[[180, 1200, 'health']].flatMap(([x, y, k]) => [[x, y, k], [W - x, y, k]]),
  ],
});

// ---------- Scrap Canyon: compact tunnel warren ----------
// One rock mass under a thin strip of sky, cut through by three levels of tunnels joined
// by shafts. Small and mirrored, so fights are close and there is always cover.
const CW = 1200;
const CH = 780;
const cm = CW / 2;
const crust = (x) => 150 + 12 * Math.sin(x / 85) + 8 * Math.sin(x / 37 + 1.3) - (x < 90 || x > CW - 90 ? 30 : 0);
// soft-edged rectangle for carving tunnels and shafts
function hole(x0, x1, y0, y1, seed) {
  const r = rng(seed);
  const j = () => (r() - 0.5) * 10;
  const pts = [];
  for (let x = x0; x < x1; x += 40) pts.push([x, y0 + j()]);
  for (let y = y0; y < y1; y += 40) pts.push([x1 + j() * 0.6, y]);
  for (let x = x1; x > x0; x -= 40) pts.push([x, y1 + j()]);
  for (let y = y1; y > y0; y -= 40) pts.push([x0 + j() * 0.6, y]);
  return pts;
}
const cut = (x0, x1, y0, y1, seed) => ({ pts: hole(x0, x1, y0, y1, seed), carve: true });
const cutPair = (x0, x1, y0, y1, seed) => [cut(x0, x1, y0, y1, seed), { pts: mirrorPts(hole(x0, x1, y0, y1, seed), CW), carve: true }];

const canyon = build({
  name: 'Scrap Canyon',
  w: CW,
  h: CH,
  skyTop: 60,
  sky: ['#bfd0d6', '#d3dfe0', '#e0e8ea'],
  theme: { jungle: true, far: '#a9b8bd', mid: '#97b380', detail: '#7f9c6c', windows: false, vignette: 0.08 },
  shapes: [
    { pts: groundPoly(0, CW, CH + 10, crust) },
    // three tunnel levels
    cut(120, CW - 120, 230, 316, 3),
    cut(40, CW - 40, 426, 512, 5),
    cut(120, CW - 120, 622, 708, 7),
    // central chamber on the middle level, reached from the sky through a drop shaft
    cut(460, 740, 392, 540, 9),
    cut(560, 640, 40, 400, 11),
    // shafts: open-topped at the sides, inner ones between the levels; the mouths through
    // the crust are cut clean to the sky (roof [-1, -1] = no roof anywhere)
    ...cutPair(118, 200, 40, 708, 15),
    ...[[118, 200], [CW - 200, CW - 118], [560, 640]].map(([a, b]) => ({ pts: [[a, 0], [b, 0], [b, 196], [a, 196]], carve: true, roof: [-1, -1] })),
    ...cutPair(340, 410, 300, 440, 17),
    ...cutPair(268, 338, 500, 636, 19),
  ],
  planks: [],
  spawns: [
    [cm - 250, 0], [cm + 250, 0], [cm, 450],
    ...[[250, 250], [480, 250], [80, 450], [250, 450], [400, 450], [250, 650], [480, 650]].flatMap(([x, y]) => [[x, y], [CW - x, y]]),
  ],
  spots: [
    [cm - 140, 0, 'weapon', 'sniper'], [cm, 650, 'weapon', 'rocket'],
    [300, 250, 'weapon', 'shotgun'], [CW - 300, 250, 'weapon', 'smg'],
    [420, 650, 'weapon', 'assault'], [CW - 420, 650, 'weapon', 'flamer'],
    [70, 450, 'health'], [CW - 70, 450, 'health'],
  ],
});

export const MAPS = [jungle, canyon];
