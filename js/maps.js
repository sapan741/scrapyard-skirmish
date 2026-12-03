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
  for (const s of shapes) if (!s.carve && !s.over) rasterPoly(T, s.pts, 1);
  for (const s of shapes) if (s.carve) rasterPoly(T, s.pts, 0);
  // 'over' shapes stand inside carved spaces (machines in a hall), so they go in last
  for (const s of shapes) if (s.over) rasterPoly(T, s.pts, 1);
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
    name: def.name, w: def.w, h: def.h, sky: def.sky, theme: def.theme || {}, style: def.style || null, props: def.props || [],
    terrain: T, shapes, solids, spawns, spots,
    // toxic sludge pools [x, y, w, h, dps] and jump pads [x, y, w, power]
    hazards: (def.hazards || []).map(([x, y, w, h, dps]) => ({ x, y, w, h, dps })),
    pads: (def.pads || []).map(([x, y, w, power]) => ({ x, y, w, power })),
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
  style: 'jungle',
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

// ---------- Scrap Canyon: open sky over a mine ----------
// A wide band of open sky for jetpack fights over a rock mass. The mine below has
// tall tunnels on three levels, all opening into one big central cavern, and wide
// shafts from the sky down the middle and both sides. Mirrored.
const CW = 1400;
const CH = 1000;
const cm = CW / 2;
const CTOP = 360; // top of the rock; the sky above is open air
const crust = (x) => CTOP + 12 * Math.sin(x / 85) + 8 * Math.sin(x / 37 + 1.3) - (x < 90 || x > CW - 90 ? 26 : 0);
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
// a shaft mouth cut clean through the crust to the sky (roof [-1, -1] = no roof anywhere)
const mouth = (x0, x1) => ({ pts: [[x0, 0], [x1, 0], [x1, CTOP + 70], [x0, CTOP + 70]], carve: true, roof: [-1, -1] });

const canyon = build({
  name: 'Scrap Canyon',
  style: 'mine',
  w: CW,
  h: CH,
  skyTop: 60,
  sky: ['#8fbcd9', '#e2cfae', '#f0e0c6'],
  theme: { desert: true, far: '#d2ae8a', mid: '#bf9673', detail: '#a87e5e', windows: false, vignette: 0.08 },
  // mine carts on the bottom tunnel rails and crates [x, kind, probeY]
  props: [[330, 'cart', 860], [CW - 330, 'cart', 860], [300, 'crates', 480], [CW - 300, 'crates', 480]],
  shapes: [
    { pts: groundPoly(0, CW, CH + 10, crust) },
    // three tall tunnel levels
    cut(120, CW - 120, 440, 560, 3),
    cut(40, CW - 40, 620, 740, 5),
    cut(120, CW - 120, 800, 920, 7),
    // the big central cavern joins all three levels
    cut(470, CW - 470, 410, 920, 9),
    // shafts: a wide one from the sky into the cavern, and one down each side
    mouth(cm - 110, cm + 110),
    ...cutPair(120, 220, 300, 920, 15),
    mouth(120, 220), mouth(CW - 220, CW - 120),
    // short shafts between the side tunnels
    ...cutPair(340, 420, 520, 640, 17),
    ...cutPair(260, 340, 700, 820, 19),
  ],
  // ledges in the sky for cover and footing during air fights
  planks: [
    [230, 240, 150, 14], [CW - 380, 240, 150, 14],
    [cm - 90, 150, 180, 14],
    [560, 690, 90, 14], [CW - 650, 690, 90, 14],
  ],
  spawns: [
    [cm - 300, 0], [cm + 300, 0], [cm, 860],
    ...[[90, 0], [300, 480], [520, 660], [80, 660], [300, 860], [560, 860]].flatMap(([x, y]) => [[x, y], [CW - x, y]]),
  ],
  spots: [
    [cm, 120, 'weapon', 'sniper'], [cm, 860, 'weapon', 'rocket'],
    [350, 480, 'weapon', 'shotgun'], [CW - 350, 480, 'weapon', 'smg'],
    [420, 860, 'weapon', 'assault'], [CW - 420, 860, 'weapon', 'flamer'],
    [70, 660, 'health'], [CW - 70, 660, 'health'],
  ],
});

// ---------- Rooftops: city blocks with rooms, bridges and a helipad ----------
// Medium, mirrored. Buildings of different heights with rooms you can fly through,
// floating plank platforms between them, and a helipad high over the centre.
const RW = 2400;
const RH = 1000;
const rm = RW / 2;
// building block: straight walls, a flat roof split into short edges so rooftop props can sit on it
function block(x0, x1, top) {
  const pts = [[x0, RH + 10]];
  for (let x = x0; x < x1; x += 40) pts.push([x, top]);
  pts.push([x1, top], [x1, RH + 10]);
  return { pts, crust: 'metal' };
}
const blockPair = (x0, x1, top) => [block(x0, x1, top), { ...block(RW - x1, RW - x0, top) }];
// a room through a building: a doorway in each wall, dark inside, open air outside the walls
const room = (x0, x1, y0, y1, wall0, wall1) => ({ pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], carve: true, roof: [wall0, wall1] });
const roomPair = (x0, x1, y0, y1, w0, w1) => [room(x0, x1, y0, y1, w0, w1), room(RW - x1, RW - x0, y0, y1, RW - w1, RW - w0)];

// helipad: a flat concrete slab, broken off underneath
function slabPoly(x0, x1, top, depth, seed) {
  const r = rng(seed);
  const pts = [[x0, top], [x1, top], [x1, top + 16]];
  for (let x = x1 - 20; x > x0 + 10; x -= 20) {
    const mid = 1 - Math.abs((x - (x0 + x1) / 2) / ((x1 - x0) / 2));
    pts.push([x, top + 18 + mid * depth * (0.7 + r() * 0.3) + (r() - 0.5) * 10]);
  }
  pts.push([x0, top + 16]);
  return pts;
}

const rooftops = build({
  name: 'Rooftops',
  style: 'city',
  w: RW,
  h: RH,
  skyTop: 300,
  sky: ['#8fa9c7', '#e9c7a6', '#f4dcc2'],
  theme: { city: true, far: '#c2b6b4', mid: '#a5999c', detail: '#8f8488', windows: true, vignette: 0.08 },
  // roof heights stay within a short hop of each other (bots run on limited jet fuel)
  shapes: [
    { pts: groundPoly(0, RW, RH + 10, (x) => 980 + 4 * Math.sin(x / 70)), crust: 'metal' },
    ...blockPair(0, 240, 620),
    ...blockPair(380, 660, 860),
    ...blockPair(780, 940, 740),
    block(1060, 1340, 880),
    { pts: slabPoly(1010, 1390, 640, 70, 151), crust: 'metal' },
    ...roomPair(60, 300, 700, 790, 0, 240),
    ...roomPair(340, 700, 888, 972, 380, 660),
    ...roomPair(740, 980, 790, 880, 780, 940),
    room(1020, 1380, 904, 974, 1060, 1340),
  ],
  // free-standing steps in the middle of the wide gaps; nothing overhangs a wall, so
  // climbing bots never get pinned under a ledge
  planks: [
    [292, 840, 50, 14], [RW - 342, 840, 50, 14],
    [470, 760, 110, 14], [RW - 580, 760, 110, 14],
  ],
  spawns: [
    [rm, 560], [rm, 860], [rm, 940],
    ...[[120, 560], [150, 740], [520, 800], [520, 930], [860, 680], [860, 840], [300, 940], [1000, 940]].flatMap(([x, y]) => [[x, y], [RW - x, y]]),
  ],
  spots: [
    [rm, 560, 'weapon', 'sniper'], [rm, 940, 'weapon', 'rocket'],
    [520, 930, 'weapon', 'shotgun'], [RW - 520, 930, 'weapon', 'smg'],
    [860, 680, 'weapon', 'assault'], [RW - 860, 680, 'weapon', 'flamer'],
    [140, 740, 'health'], [RW - 140, 740, 'health'],
  ],
});

// ---------- Chem Factory: a big hall between two yards with sludge pits ----------
// Medium, mirrored. Inside: a dark hall with catwalks and a press machine for cover.
// Outside: yards with watchtowers, sludge pits and jump pads up to the roof.
const FW = 2600;
const FH = 1100;
const fm = FW / 2;
const yardY = (x) => {
  const d = Math.abs(x - fm);
  const pit = d > 820 && d < 1000 ? 70 : 0; // sludge pit dug into each yard
  return 960 + pit + 4 * Math.sin(x / 60);
};
const fblock = (x0, x1, top, bottom = FH + 10) => ({ pts: [[x0, bottom], [x0, top], [x1, top], [x1, bottom]], crust: 'metal' });
const fpair = (x0, x1, top, bottom) => [fblock(x0, x1, top, bottom), fblock(FW - x1, FW - x0, top, bottom)];
const fcut = (x0, x1, y0, y1, roof) => ({ pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], carve: true, roof });

const factory = build({
  name: 'Chem Factory',
  style: 'factory',
  w: FW,
  h: FH,
  skyTop: 260,
  sky: ['#c9b9a6', '#dccdb9', '#eae0d1'],
  theme: { industrial: true, far: '#b9ab9b', mid: '#a59787', detail: '#91857a', windows: true, vignette: 0.1 },
  // yard clutter [x, kind] (mirrored) and roof vents on the hall
  props: [[250, 'drums'], [530, 'crate'], [FW - 250, 'drums'], [FW - 530, 'crate'], [40, 'cylinders'], [FW - 40, 'cylinders'],
    [770, 'vent'], [1060, 'ac'], [1170, 'vent'], [FW - 770, 'vent'], [FW - 1060, 'ac'], [FW - 1170, 'vent']],
  shapes: [
    { pts: groundPoly(0, FW, FH + 10, yardY), crust: 'metal', role: 'yard' },
    // the hall: one block, hollowed out, with a doorway at each end and a skylight in the roof
    { ...fblock(700, 1900, 520), role: 'hall' },
    fcut(760, 1840, 580, 900, [700, 1900]),
    fcut(660, 800, 800, 900, [700, 1900]),
    fcut(1800, 1940, 800, 900, [700, 1900]),
    fcut(1250, 1350, 500, 600, [-1, -1]),
    // big windows in both end walls: sight lines (and a way in) between the yards and the hall
    fcut(660, 800, 630, 720, [700, 1900]),
    fcut(1800, 1940, 630, 720, [700, 1900]),
    // press machine in the middle of the hall floor
    { ...fblock(1230, 1370, 820, 905), over: true, role: 'machine' },
    // smokestacks on the roof and watchtowers in the yards
    ...fpair(880, 940, 330, 530).map((s) => ({ ...s, role: 'stack' })),
    ...fpair(130, 210, 770).map((s) => ({ ...s, role: 'tower' })),
  ],
  planks: [
    [800, 760, 280, 14], [FW - 1080, 760, 280, 14],
    [1150, 670, 300, 14],
    [430, 840, 120, 14], [FW - 550, 840, 120, 14],
  ],
  hazards: [
    [FW / 2 - 1000 + 6, 990, 168, 50, 70], [FW / 2 + 820 + 6, 990, 168, 50, 70],
  ],
  pads: [
    [590, 960, 60, 1150], [FW - 650, 960, 60, 1150],
  ],
  spawns: [
    [fm, 480], [fm - 300, 860], [fm + 300, 860], [fm, 620],
    ...[[80, 900], [470, 800], [170, 720], [1000, 480], [930, 720]].flatMap(([x, y]) => [[x, y], [FW - x, y]]),
  ],
  spots: [
    [fm - 160, 480, 'weapon', 'sniper'], [fm, 780, 'weapon', 'rocket'],
    [900, 860, 'weapon', 'shotgun'], [FW - 900, 860, 'weapon', 'smg'],
    [170, 720, 'weapon', 'assault'], [FW - 170, 720, 'weapon', 'flamer'],
    [60, 900, 'health'], [FW - 60, 900, 'health'],
  ],
});

export const MAPS = [jungle, canyon, rooftops, factory];

// ---------- Training ground: one flat lane, left to right, one lesson per stop ----------
// Not in the map picker; the training mode loads it directly.
export const TRAIN = { w: 2400, h: 1000, ground: 860, tower: [700, 860, 730], wall: [1560, 1600, 770], gun: 1390 };
export const TRAINING = build({
  name: 'Training Ground',
  style: 'jungle',
  w: TRAIN.w,
  h: TRAIN.h,
  skyTop: 300,
  sky: ['#bfd3d8', '#d3e1e2', '#e3ecea'],
  theme: { jungle: true, far: '#a9b8bd', mid: '#97b380', detail: '#7f9c6c', windows: false, vignette: 0.06 },
  shapes: [
    { pts: groundPoly(0, TRAIN.w, TRAIN.h + 10, (x) => TRAIN.ground + 3 * Math.sin(x / 70)) },
    { pts: [[TRAIN.tower[0], TRAIN.ground + 20], [TRAIN.tower[0], TRAIN.tower[2]], [TRAIN.tower[1], TRAIN.tower[2]], [TRAIN.tower[1], TRAIN.ground + 20]], crust: 'metal' },
    { pts: [[TRAIN.wall[0], TRAIN.ground + 20], [TRAIN.wall[0], TRAIN.wall[2]], [TRAIN.wall[1], TRAIN.wall[2]], [TRAIN.wall[1], TRAIN.ground + 20]], crust: 'metal' },
  ],
  planks: [],
  spawns: [[120, 820], [380, 820], [1000, 820], [1300, 820], [1900, 820]],
  spots: [[TRAIN.gun, 830, 'weapon', 'shotgun']],
});
