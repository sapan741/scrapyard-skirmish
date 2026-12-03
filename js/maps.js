// Maps are built from natural terrain shapes rasterised into a collision mask.
// Shapes: { pts, carve? }  planks: [x, y, w, h]  spawns/spots: [x, probeY, ...] placed on the first surface below probeY.
import { makeMask, rasterPoly, solidAt, groundPoly, prepareTerrain, bboxOf } from './terrain.js';
import village from './maps/village.js';
import jungle from './maps/jungle.js';
import stepwell from './maps/stepwell.js';
import goldcity from './maps/goldcity.js';
import caves from './maps/caves.js';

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

const LIVE = new Set(['torch', 'lamp', 'lantern', 'water', 'waterfall', 'flag', 'kite']);

function build(raw) {
  // squash everything vertically by yScale: shapes, planks, spawns, pickups and the map height
  const k = raw.yScale || 1;
  const sy = (y) => Math.round(y * k);
  const def = {
    ...raw,
    h: sy(raw.h),
    skyTop: raw.skyTop ? sy(raw.skyTop) : 0,
    // ghost shapes are painted scenery only, with no collision
    shapes: raw.shapes.filter((s) => !s.ghost).map((s) => ({ ...s, pts: s.pts.map(([x, y]) => [x, sy(y)]) })),
    planks: (raw.planks || []).map(([x, y, w, h]) => [x, sy(y), w, h]),
    spawns: raw.spawns.map(([x, y]) => [x, sy(y)]),
    spots: raw.spots.map(([x, y, ...rest]) => [x, sy(y), ...rest]),
  };
  const T = makeMask(def.w, def.h);
  // pits: columns open below the bottom of the map, so a fall there is a fall out of the world
  T.pits = def.pits || [];
  const shapes = def.shapes.map((s) => ({ ...s, bb: bboxOf(s.pts) }));
  for (const s of shapes) if (!s.carve && !s.over) rasterPoly(T, s.pts, 1);
  for (const s of shapes) if (s.carve && !s.late) rasterPoly(T, s.pts, 0);
  // 'over' shapes stand inside carved spaces (machines in a hall), so they go in last
  for (const s of shapes) if (s.over) rasterPoly(T, s.pts, 1);
  // 'late' cuts go through 'over' shapes too (the corridor through a train)
  for (const s of shapes) if (s.carve && s.late) rasterPoly(T, s.pts, 0);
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
    pits: def.pits || [],
    art: def.art || null,
    water: def.water || null,
    ambience: def.ambience || '',
    pools: def.pools || (def.pool ? [def.pool] : []),
    // animated touches drawn live over the art (see drawLive in render.js)
    live: (def.decor || []).filter((d) => LIVE.has(d.k)).map((d) => ({ ...d })),
    skyTop: def.skyTop || 0,
    structureTop: Math.min(...shapes.filter((s) => !s.carve).map((s) => s.bb[1])),
  };
  prepareTerrain(map);
  return map;
}

// ---------- The four maps, each in its own file under js/maps/ ----------
// Their shapes are shared with tools/maps/map-art.mjs, which paints the art layers.
export const MAPS = [village, jungle, stepwell, goldcity, caves].map((d) => build(d));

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
