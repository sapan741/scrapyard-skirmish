// Ramayana-period maps at Mini Militia scale, rasterised into a collision mask.
// Shapes: { pts, carve?, roof?, hanging? }  planks: [x, y, w, h]  spawns/spots: [x, probeY, ...]
import { makeMask, rasterPoly, solidAt, island, groundPoly, mirrorPts, prepareTerrain, bboxOf } from './terrain.js';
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
  const k = raw.yScale || 1;
  const sy = (y) => Math.round(y * k);
  const scalePool = (p) => ({ ...p, y: sy(p.y) });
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
    seaY: def.seaY ? sy(def.seaY) : 0,
    pool: Array.isArray(def.pool) ? def.pool.map(scalePool) : def.pool ? scalePool(def.pool) : null,
    hazards: (def.hazards || []).map(([x, y, w, h, dps]) => ({ x, y: sy(y), w, h: sy(h), dps })),
    pads: (def.pads || []).map(([x, y, w, power]) => ({ x, y: sy(y), w, power })),
    skyTop: def.skyTop || 0,
    structureTop: Math.min(...shapes.filter((s) => !s.carve).map((s) => s.bb[1])),
  };
  prepareTerrain(map);
  return map;
}

function mirrorAll(pts, W) {
  return [{ pts }, { pts: mirrorPts(pts, W) }];
}

function mirrorHanging(pts, W) {
  return [{ pts, hanging: true }, { pts: mirrorPts(pts, W), hanging: true }];
}

function rectBlock(x0, x1, top, bottom) {
  const pts = [[x0, bottom]];
  for (let x = x0; x < x1; x += 40) pts.push([x, top]);
  pts.push([x1, top], [x1, bottom]);
  return { pts };
}

function archCut(x0, x1, y0, y1, w0, w1) {
  return { pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], carve: true, roof: [w0, w1] };
}

function archPair(W, x0, x1, y0, y1, w0, w1) {
  return [archCut(x0, x1, y0, y1, w0, w1), archCut(W - x1, W - x0, y0, y1, W - w1, W - w0)];
}

function hole(x0, x1, y0, y1, seed) {
  const r = rng(seed);
  const j = () => (r() - 0.5) * 8;
  const pts = [];
  for (let x = x0; x < x1; x += 36) pts.push([x, y0 + j()]);
  for (let y = y0; y < y1; y += 36) pts.push([x1 + j() * 0.6, y]);
  for (let x = x1; x > x0; x -= 36) pts.push([x, y1 + j()]);
  for (let y = y1; y > y0; y -= 36) pts.push([x0 + j() * 0.6, y]);
  return pts;
}

// =====================================================================
// 1. Dandaka Dawn: Morning Ramayana forest with hanging rocks & tunnels
// =====================================================================
const DW = 3600;
const DH = 1440;
const dm = DW / 2;

const forestGroundY = (x) => {
  const d = Math.abs(x - dm);
  return 1285 - 38 * Math.cos(d / 240) - 20 * Math.sin(d / 110 + 0.7) - (d > 1520 ? (d - 1520) * 0.55 : 0);
};

// Central forest mountain extends below DH so it blends seamlessly with the valley floor
const dHillLeft = [
  [1120, DH + 20], [1160, 1290], [1220, 1200], [1290, 1080], [1360, 960], [1440, 860],
  [1540, 790], [1660, 760], [1800, 755],
];
const dHill = dHillLeft.concat(dHillLeft.slice(0, -1).map(([x, y]) => [DW - x, y]).reverse());

// Side forested cliff ridges with carved side tunnels
const dCliffLeft = [[0, 660], [220, 660], [420, 680], [580, 730], [630, 860], [620, 1040], [650, 1260], [650, DH + 20], [0, DH + 20]];

const dandaka = build({
  name: 'Dandaka Dawn',
  style: 'jungle',
  w: DW,
  h: DH,
  skyTop: 280,
  sky: ['#5f84b4', '#f2b885', '#fde2b4'],
  theme: { jungle: true, morning: true, far: '#7f9b9d', mid: '#567f54', detail: '#40623e', windows: false, vignette: 0.06 },
  props: [
    ['waterfall', 640, 730, 530],
    ['waterfall', DW - 640, 730, 530],
  ],
  shapes: [
    { pts: groundPoly(0, DW, DH + 20, forestGroundY) },
    { pts: dHill },
    // Connected two-level forest mountain cavern (single continuous carve polygon, no internal seam)
    {
      pts: [
        [1130, 1030], [1745, 1030], [1745, 965], [1470, 965], [1470, 845], [DW - 1470, 845],
        [DW - 1470, 965], [1855, 965], [1855, 1030], [DW - 1130, 1030],
        [DW - 1130, 1180], [1130, 1180],
      ],
      carve: true,
      roof: [1295, DW - 1295],
    },
    // Open sky mouth at the mountain crest meeting the upper cave ceiling cleanly
    { pts: [[1745, 710], [1855, 710], [1855, 848], [1745, 848]], carve: true, roof: [-1, -1] },
    // Side cliff ridges with carved tunnels and clean sky drop shafts stopping at the tunnel ceiling
    ...mirrorAll(dCliffLeft, DW),
    { pts: hole(110, 680, 1035, 1185, 51), carve: true, roof: [150, 560] },
    { pts: mirrorPts(hole(110, 680, 1035, 1185, 51), DW), carve: true, roof: [DW - 560, DW - 150] },
    { pts: [[240, 620], [340, 620], [340, 1045], [240, 1045]], carve: true, roof: [-1, -1] },
    { pts: [[DW - 340, 620], [DW - 240, 620], [DW - 240, 1045], [DW - 340, 1045]], carve: true, roof: [-1, -1] },
    // Hanging rocks across the morning forest canopy
    ...mirrorHanging(island(480, 820, 440, 175, 11), DW),
    ...mirrorHanging(island(880, 1220, 580, 195, 23), DW),
    ...mirrorHanging(island(740, 1020, 880, 150, 31), DW),
    ...mirrorHanging(island(1220, 1480, 520, 140, 59), DW),
    { pts: island(1580, 2020, 430, 165, 47), hanging: true },
  ],
  planks: [
    [630, 680, 130, 14], [DW - 760, 680, 130, 14],
    [1020, 740, 170, 14], [DW - 1190, 740, 170, 14],
    [1440, 610, 120, 14], [DW - 1560, 610, 120, 14],
    [680, 1070, 170, 14], [DW - 850, 1070, 170, 14],
  ],
  spawns: [
    [dm, 380], [dm - 220, 720], [dm + 220, 720], [dm - 220, 1100], [dm + 220, 1100],
    ...[[120, 620], [450, 620], [650, 390], [1050, 530], [880, 830], [380, 1100], [920, 1210]].flatMap(([x, y]) => [[x, y], [DW - x, y]]),
  ],
  spots: [
    [dm, 380, 'weapon', 'sniper'], [dm, 1100, 'weapon', 'rocket'],
    [dm - 190, 890, 'weapon', 'chakra'], [dm + 190, 890, 'weapon', 'trishul'],
    [1050, 530, 'weapon', 'assault'], [DW - 1050, 530, 'weapon', 'akm'],
    [880, 830, 'weapon', 'shotgun'], [DW - 880, 830, 'weapon', 'smg'],
    [410, 1100, 'weapon', 'flamer'], [DW - 410, 1100, 'health'],
    [650, 390, 'health'], [DW - 650, 390, 'health'],
  ],
});

// =====================================================================
// 2. Surya Baoli: Long downward-narrowing open-air sandstone stepwell (Kua)
// =====================================================================
const BW = 2800;
const BH = 1760;
const bm = BW / 2;

// Left stepped wall descending inward toward the narrow bottom well
const baoliLeftWall = [
  [0, 320], [420, 320], [420, 600],
  [640, 600], [640, 880],
  [840, 880], [840, 1160],
  [1020, 1160], [1020, 1440],
  [1180, 1440], [1180, BH + 20],
  [0, BH + 20],
];

const baoli = build({
  name: 'Surya Baoli',
  style: 'baoli',
  w: BW,
  h: BH,
  skyTop: 180,
  sky: ['#5c96cc', '#aed5ea', '#e8f1f6'],
  theme: { baoli: true, far: '#b9936c', mid: '#9c724d', detail: '#7a5434', windows: false, vignette: 0.06 },
  pool: [
    { x: 1180, y: 1612, w: 140, h: 36 },
    { x: 1480, y: 1612, w: 140, h: 36 },
  ],
  props: [
    ['chhatri', 165, 290], ['chhatri', BW - 165, 290],
    ['step_pillar', 310, 290], ['step_pillar', BW - 310, 290],
    ['diya', 400, 290], ['diya', BW - 400, 290],
    ['diya', 620, 570], ['diya', BW - 620, 570],
    ['diya', 820, 850], ['diya', BW - 820, 850],
    ['diya', 1000, 1130], ['diya', BW - 1000, 1130],
    ['diya', 1160, 1410], ['diya', BW - 1160, 1410],
    ['kalash_urn', 530, 570], ['kalash_urn', BW - 530, 570],
    ['kalash_urn', 1345, 1550], ['kalash_urn', 1455, 1550],
  ],
  shapes: [
    { pts: groundPoly(0, BW, BH + 20, () => 1640), role: 'courtyard' },
    // Narrow central stone altar/plinth rising above the shallow well water
    rectBlock(1320, 1480, 1580, BH + 20),
    ...mirrorAll(baoliLeftWall, BW),
    // Carved sandstone galleries inside the stepped walls
    ...archPair(BW, 120, 460, 390, 535, 120, 420),
    ...archPair(BW, 350, 680, 670, 815, 350, 640),
    ...archPair(BW, 560, 880, 950, 1095, 560, 840),
  ],
  // Open-air stone bridges spanning across the narrowing well shaft (short vertical hops)
  planks: [
    [590, 450, 210, 16], [BW - 800, 450, 210, 16],
    [1230, 430, 340, 16],
    [800, 730, 200, 16], [BW - 1000, 730, 200, 16],
    [1270, 710, 260, 16],
    [980, 1010, 180, 16], [BW - 1160, 1010, 180, 16],
    [1290, 990, 220, 16],
    [1210, 1290, 380, 16],
    [1280, 1480, 240, 16],
  ],
  spawns: [
    [bm, 390], [bm, 670], [bm, 950], [bm, 1240], [bm, 1430], [bm - 45, 1530],
    ...[[200, 280], [280, 480], [520, 560], [500, 760], [740, 840], [710, 1040], [930, 1120], [1100, 1400]].flatMap(([x, y]) => [[x, y], [BW - x, y]]),
  ],
  spots: [
    [bm, 390, 'weapon', 'sniper'], [bm, 950, 'weapon', 'rocket'], [bm, 1530, 'weapon', 'chakra'],
    [280, 480, 'weapon', 'assault'], [BW - 280, 480, 'weapon', 'trishul'],
    [520, 560, 'weapon', 'shotgun'], [BW - 520, 560, 'weapon', 'smg'],
    [710, 1040, 'weapon', 'akm'], [BW - 710, 1040, 'weapon', 'flamer'],
    [930, 1120, 'health'], [BW - 930, 1120, 'health'],
    [bm, 670, 'health'],
  ],
});

// =====================================================================
// 3. Setu Sagar: Ocean, Rameshwaram cliffs, islands & Setu sea stones
// =====================================================================
const OW = 3800;
const OH = 1360;
const om = OW / 2;
const SEA_Y = 1200;

const headlandY = (x) => {
  if (x <= 560) return 850 + 22 * Math.sin(x / 85) + (x > 460 ? (x - 460) * 2.4 : 0);
  if (x >= OW - 560) return headlandY(OW - x);
  return OH + 40;
};

const centerIslandY = (x) => {
  const d = Math.abs(x - om);
  if (d > 430) return OH + 40;
  return 760 + 18 * Math.cos(d / 90) + (d > 280 ? (d - 280) * 2.9 : 0);
};

const seaMoundPts = (cx, topY, halfW, wob = 12) => {
  const pts = [[cx - halfW - 60, OH + 30], [cx - halfW, topY + 60]];
  for (let x = cx - halfW + 28; x <= cx + halfW - 28; x += 28) {
    pts.push([x, topY + wob * Math.sin((x - cx) / 48)]);
  }
  pts.push([cx + halfW, topY + 60], [cx + halfW + 60, OH + 30]);
  return pts;
};

const ocean = build({
  name: 'Setu Sagar',
  style: 'ocean',
  w: OW,
  h: OH,
  skyTop: 240,
  sky: ['#4a8cc2', '#89c7e6', '#dbf1fa'],
  theme: { ocean: true, far: '#7ea8ba', mid: '#598d84', detail: '#426e66', windows: false, vignette: 0.05 },
  seaY: SEA_Y,
  props: [
    ['sea_pillar', 320, 800], ['sea_pillar', OW - 320, 800],
    ['sea_pillar', om, 720],
    ['coral', 940, 900], ['coral', OW - 940, 900],
    ['coral', 1395, 1020], ['coral', OW - 1395, 1020],
  ],
  shapes: [
    // Left and right coastal headlands with sea caves
    { pts: groundPoly(0, 620, OH + 30, headlandY) },
    { pts: groundPoly(OW - 620, OW, OH + 30, headlandY) },
    ...archPair(OW, 150, 620, 1010, 1145, 190, 505),
    // Near-shore coral islets
    ...mirrorAll(seaMoundPts(1060, 940, 210, 14), OW),
    // Sturdy Setu coral-stone sea stacks rising directly out of the ocean
    ...mirrorAll(seaMoundPts(740, 1085, 85, 8), OW),
    ...mirrorAll(seaMoundPts(1395, 1065, 90, 8), OW),
    // Grand central rocky island with smooth beach shelves outside the sea-grotto (cut clears past base so zero spikes remain)
    { pts: groundPoly(1460, 2340, OH + 30, centerIslandY) },
    archCut(1430, 2370, 960, 1115, 1660, 2140),
    // Upper floating sky-islands
    ...mirrorAll(island(460, 740, 660, 120, 41), OW),
    ...mirrorAll(island(950, 1240, 590, 115, 53), OW),
    { pts: island(1720, 2080, 510, 115, 67) },
  ],
  planks: [
    [600, 880, 220, 14], [OW - 820, 880, 220, 14],
    [1280, 850, 230, 14], [OW - 1510, 850, 230, 14],
    [1490, 640, 190, 14], [OW - 1680, 640, 190, 14],
    [670, 995, 130, 14], [OW - 800, 995, 130, 14],
    [1335, 975, 130, 14], [OW - 1465, 975, 130, 14],
  ],
  hazards: [
    [590, 1265, 250, 100, 28],
    [1265, 1265, 250, 100, 28],
    [OW - 1515, 1265, 250, 100, 28],
    [OW - 840, 1265, 250, 100, 28],
  ],
  spawns: [
    [om - 90, 460], [om, 710], [om - 140, 1040], [om + 140, 1040],
    ...[[180, 800], [380, 1050], [600, 610], [740, 1030], [1060, 890], [1090, 540], [1395, 1010]].flatMap(([x, y]) => [[x, y], [OW - x, y]]),
  ],
  spots: [
    [om, 460, 'weapon', 'sniper'], [om, 1040, 'weapon', 'rocket'],
    [1090, 540, 'weapon', 'trishul'], [OW - 1090, 540, 'weapon', 'chakra'],
    [1060, 890, 'weapon', 'assault'], [OW - 1060, 890, 'weapon', 'akm'],
    [380, 1050, 'weapon', 'shotgun'], [OW - 380, 1050, 'weapon', 'smg'],
    [600, 610, 'weapon', 'flamer'], [OW - 600, 610, 'health'],
    [180, 800, 'health'], [OW - 180, 800, 'health'],
  ],
});

// =====================================================================
// 4. Sone ki Lanka: Golden fortress towers, ramparts, halls & bridges
// =====================================================================
const LW = 3600;
const LH = 1440;
const lm = LW / 2;

const lanka = build({
  name: 'Sone ki Lanka',
  style: 'lanka',
  w: LW,
  h: LH,
  skyTop: 240,
  sky: ['#3c244a', '#9c4545', '#eab162'],
  theme: { lanka: true, far: '#6d3e54', mid: '#562d3c', detail: '#3f1e29', windows: false, vignette: 0.08 },
  props: [
    ['kalash_spire', lm - 225, 510], ['kalash_spire', lm + 225, 510],
    ['kalash_spire', 240, 630], ['kalash_spire', LW - 240, 630],
    ['brazier', lm - 390, 690], ['brazier', lm + 390, 690],
    ['brazier', 740, 870], ['brazier', LW - 740, 870],
    ['brazier', 100, 630], ['brazier', LW - 100, 630],
    ['brazier', lm - 72, 690], ['brazier', lm + 72, 690],
    ['banner', 510, 1220], ['banner', LW - 510, 1220],
    ['banner', 1240, 1220], ['banner', LW - 1240, 1220],
  ],
  shapes: [
    { pts: groundPoly(0, LW, LH + 20, (x) => 1280 + 3 * Math.sin(x / 90)), role: 'courtyard' },
    // Outer golden bastion towers
    rectBlock(0, 340, 680, LH + 20),
    rectBlock(LW - 340, LW, 680, LH + 20),
    ...archPair(LW, 0, 380, 845, 1005, 0, 340),
    ...archPair(LW, 0, 380, 1095, 1255, 0, 340),
    // Mid courtyard pillared gatehouses
    rectBlock(620, 1080, 920, LH + 20),
    rectBlock(LW - 1080, LW - 620, 920, LH + 20),
    ...archPair(LW, 580, 1120, 1020, 1245, 620, 1080),
    // Central Golden Citadel: twin royal palace towers over one unified two-tier palace interior
    rectBlock(1380, 2220, 740, LH + 20),
    rectBlock(1440, 1710, 560, 760),
    rectBlock(1890, 2160, 560, 760),
    {
      pts: [
        [1340, 780], [2260, 780], [2260, 955], [1850, 955], [1850, 1030],
        [2260, 1030], [2260, 1245], [1340, 1245], [1340, 1030],
        [1750, 1030], [1750, 955], [1340, 955],
      ],
      carve: true,
      roof: [1380, 2220],
    },
    // Open sky stairwell down to upper palace gallery
    archCut(1750, 1850, 720, 784, -1, -1),
  ],
  planks: [
    [370, 810, 210, 16], [LW - 580, 810, 210, 16],
    [450, 1080, 140, 16], [LW - 590, 1080, 140, 16],
    [1120, 840, 220, 16], [LW - 1340, 840, 220, 16],
    [1180, 650, 180, 16], [LW - 1360, 650, 180, 16],
    [760, 720, 180, 16], [LW - 940, 720, 180, 16],
  ],
  spawns: [
    [lm - 180, 510], [lm + 180, 510], [lm - 240, 890], [lm + 240, 890], [lm - 130, 1180], [lm + 130, 1180],
    ...[[160, 630], [180, 940], [180, 1180], [490, 1220], [850, 870], [850, 1180], [1250, 1220]].flatMap(([x, y]) => [[x, y], [LW - x, y]]),
  ],
  spots: [
    [lm, 690, 'weapon', 'sniper'], [lm, 1180, 'weapon', 'rocket'],
    [lm - 220, 890, 'weapon', 'chakra'], [lm + 220, 890, 'weapon', 'trishul'],
    [850, 870, 'weapon', 'assault'], [LW - 850, 870, 'weapon', 'akm'],
    [850, 1180, 'weapon', 'shotgun'], [LW - 850, 1180, 'weapon', 'smg'],
    [160, 630, 'weapon', 'flamer'], [LW - 160, 630, 'health'],
    [490, 1220, 'health'], [LW - 490, 1220, 'health'],
  ],
});

export const MAPS = [dandaka, baoli, ocean, lanka];

// ---------- Training ground: one flat lane, left to right, one lesson per stop ----------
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
