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

const kishkindha = build({
  name: 'Kishkindha Forest',
  style: 'jungle',
  w: W,
  h: H,
  yScale: 0.5,
  skyTop: 400,
  sky: ['#b4ccd4', '#cadad9', '#dde8e4'],
  theme: { jungle: true, far: '#8ea8a6', mid: '#6e9664', detail: '#54784a', windows: false, vignette: 0.08 },
  props: [
    ['waterfall', 260, 560, 290],
    ['waterfall', W - 260, 560, 290],
  ],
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
    [980, 800, 'weapon', 'assault'], [W - 980, 800, 'weapon', 'chakra'],
    [1300, 500, 'weapon', 'trishul'], [W - 1300, 500, 'weapon', 'flamer'],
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
  style: 'mine',
  w: CW,
  h: CH,
  skyTop: 60,
  sky: ['#8fbcd9', '#e2cfae', '#f0e0c6'],
  theme: { desert: true, far: '#d2ae8a', mid: '#bf9673', detail: '#a87e5e', windows: false, vignette: 0.08 },
  // mine carts on the tunnel rails and crates [x, kind, probeY]
  props: [[300, 'cart', 600], [CW - 300, 'cart', 600], [470, 'crates', 410], [CW - 470, 'crates', 410], [230, 'crates', 210], [CW - 230, 'crates', 210]],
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

// ---------- Temple Ruins: carved sandstone shrines, arches, bells and sunset spires ----------
const TW = 2400;
const TH = 1000;
const tm = TW / 2;
const tblock = (x0, x1, top, bottom = TH + 10) => ({ pts: [[x0, bottom], [x0, top], [x1, top], [x1, bottom]] });
const tpair = (x0, x1, top) => [tblock(x0, x1, top), tblock(TW - x1, TW - x0, top)];
const tarch = (x0, x1, y0, y1, w0, w1) => ({ pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], carve: true, roof: [w0, w1] });
const tarchPair = (x0, x1, y0, y1, w0, w1) => [tarch(x0, x1, y0, y1, w0, w1), tarch(TW - x1, TW - x0, y0, y1, TW - w1, TW - w0)];

const temple = build({
  name: 'Temple Ruins',
  style: 'temple',
  w: TW,
  h: TH,
  skyTop: 240,
  sky: ['#744e78', '#d67852', '#f4bc78'],
  theme: { temple: true, far: '#9c686e', mid: '#784a4c', detail: '#5a3436', windows: false, vignette: 0.08 },
  props: [
    ['shrine', tm, 640],
    ['diya', 1020, 640], ['diya', 1380, 640],
    ['diya', 1030, 860], ['diya', 1370, 860],
    ['diya', 520, 760], ['diya', TW - 520, 760],
    ['broken_pillar', 340, 900], ['broken_pillar', TW - 340, 900],
    ['kalash_urn', 840, 900], ['kalash_urn', TW - 840, 900],
  ],
  shapes: [
    { pts: groundPoly(0, TW, TH + 10, (x) => 960 + 3 * Math.sin(x / 80)), role: 'courtyard' },
    // Outer towers, inner colonnades and central sanctum
    ...tpair(0, 260, 660),
    ...tpair(470, 730, 820),
    tblock(980, 1420, 720),
    // Carved arched rooms inside each pavilion
    ...tarchPair(0, 300, 750, 875, 0, 260),
    ...tarchPair(430, 770, 865, 950, 470, 730),
    tarch(940, 1460, 800, 950, 980, 1420),
  ],
  planks: [
    [310, 770, 110, 14], [TW - 420, 770, 110, 14],
    [790, 735, 130, 14], [TW - 920, 735, 130, 14],
    [520, 660, 160, 14], [TW - 680, 660, 160, 14],
  ],
  spawns: [
    [tm, 640], [tm, 860],
    ...[[140, 600], [140, 800], [600, 760], [600, 890], [360, 900], [860, 900]].flatMap(([x, y]) => [[x, y], [TW - x, y]]),
  ],
  spots: [
    [tm, 860, 'weapon', 'rocket'],
    [600, 600, 'weapon', 'sniper'], [TW - 600, 600, 'weapon', 'trishul'],
    [600, 890, 'weapon', 'shotgun'], [TW - 600, 890, 'weapon', 'smg'],
    [140, 600, 'weapon', 'assault'], [TW - 140, 600, 'weapon', 'chakra'],
    [855, 680, 'weapon', 'flamer'], [TW - 855, 680, 'health'],
    [140, 800, 'health'], [TW - 140, 800, 'health'],
  ],
});

export const MAPS = [kishkindha, temple];

// ---------- Training ground: one flat lane, left to right, one lesson per stop ----------
// Not in the map picker; the training mode loads it directly.
export const TRAIN = { w: 2400, h: 1000, ground: 860, tower: [700, 860, 730], wall: [1560, 1600, 770], gun: 1390 };
export const TRAINING = build({
  name: 'Training Ground',
  style: 'jungle',
  w: TRAIN.w,
  h: TRAIN.h,
  skyTop: 300,
  sky: ['#b4ccd4', '#cadad9', '#dde8e4'],
  theme: { jungle: true, far: '#8ea8a6', mid: '#6e9664', detail: '#54784a', windows: false, vignette: 0.06 },
  shapes: [
    { pts: groundPoly(0, TRAIN.w, TRAIN.h + 10, (x) => TRAIN.ground + 3 * Math.sin(x / 70)) },
    { pts: [[TRAIN.tower[0], TRAIN.ground + 20], [TRAIN.tower[0], TRAIN.tower[2]], [TRAIN.tower[1], TRAIN.tower[2]], [TRAIN.tower[1], TRAIN.ground + 20]], crust: 'grass' },
    { pts: [[TRAIN.wall[0], TRAIN.ground + 20], [TRAIN.wall[0], TRAIN.wall[2]], [TRAIN.wall[1], TRAIN.wall[2]], [TRAIN.wall[1], TRAIN.ground + 20]], crust: 'grass' },
  ],
  planks: [],
  spawns: [[120, 820], [380, 820], [1000, 820], [1300, 820], [1900, 820]],
  spots: [[TRAIN.gun, 830, 'weapon', 'shotgun']],
});
