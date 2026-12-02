// Maps are built from natural terrain shapes rasterised into a collision mask.
// Shapes: { pts, carve? }  planks: [x, y, w, h]  spawns/spots: [x, probeY, ...] placed on the first surface below probeY.
import { makeMask, rasterPoly, solidAt, island, groundPoly, pillar, mirrorPts, prepareTerrain, bboxOf } from './terrain.js';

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
  sky: ['#c3e3ff', '#c3e3ff', '#c3e3ff'],
  theme: { jungle: true, vignette: 0.06 },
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
    ...[[180, 1200, 'health'], [820, 1400, 'ammo'], [1660, 1570, 'ammo']].flatMap(([x, y, k]) => [[x, y, k], [W - x, y, k]]),
  ],
});

export const MAPS = [jungle];
