// Solid format: [x, y, w, h, style]  style 0 = steel, 1 = hazard-striped steel, 2 = crate, 3 = sandbags, 4 = storage tank, 5 = pipe.
// Spawns and spots are [x, surfaceY, ...] where surfaceY is the top of the platform they stand on.

function build(def) {
  // skyTop: open air added above the level; every y shifts down by this amount.
  const oy = def.skyTop || 0;
  const solids = def.solids.map(([x, y, w, h, s = 0]) => ({ x, y: y + oy, w, h, s }));
  const spawns = def.spawns.map(([x, y]) => ({ x, y: y + oy }));
  const spots = def.spots.map(([x, y, kind, key]) => ({
    x,
    y: y + oy,
    kind,
    key: key || null,
    respawn: kind === 'weapon' ? 20 : kind === 'health' ? 18 : 15,
  }));
  const hazards = (def.hazards || []).map(([x, y, w, h, dps]) => ({ x, y: y + oy, w, h, dps }));
  const pads = (def.pads || []).map(([x, y, w, power]) => ({ x, y: y + oy, w, power }));
  // the structure starts at the highest non-border solid; above it is open sky
  const inner = solids.filter((r) => r.w < def.w * 0.9 && r.h < (def.h + oy) * 0.9);
  const structureTop = inner.length ? Math.min(...inner.map((r) => r.y)) : 0;
  return { name: def.name, w: def.w, h: def.h + oy, skyTop: oy, structureTop, sky: def.sky, theme: def.theme || {}, solids, spawns, spots, hazards, pads };
}

// Military outpost: two mirrored bases, a central bunker with a sniper nest, and a tunnel underneath.
function mirrored(left, W) {
  const out = left.slice();
  for (const [x, y, w, h, st] of left) out.push([W - x - w, y, w, h, st]);
  return out;
}
function mirrorPts(left, W) {
  return left.concat(left.map(([x, y, ...rest]) => [W - x, y, ...rest]));
}
const OW = 3600;
const outpost = build({
  name: 'Outpost',
  w: OW,
  h: 1500,
  skyTop: 700,
  sky: ['#6fa8d6', '#b9dcef', '#f2e6c8'],
  // bright daytime theme: light backdrop layers, barely tinted back wall
  theme: { far: '#adc0ce', mid: '#91a2ad', detail: '#9eaeb8', wall: 'rgba(40,54,66,0.14)', windows: false, vignette: 0.18 },
  solids: [
    [0, 1440, OW, 60], [0, -700, 30, 2200], [OW - 30, -700, 30, 2200],
    // centre: tunnel roof, crates inside, bunker, tower and sniper nest
    [1300, 1240, 1000, 60], [1700, 1380, 60, 60, 2], [1840, 1380, 60, 60, 2],
    [1580, 1066, 440, 24, 1], [1600, 1090, 24, 90], [1976, 1090, 24, 90],
    [1700, 800, 200, 22], [1740, 560, 120, 22, 1],
    ...mirrored([
      // barracks with walkable roof
      [150, 1180, 500, 24, 1], [150, 1204, 24, 150], [626, 1204, 24, 150],
      // watchtower with sandbags and support pillars
      [740, 920, 200, 22], [760, 942, 14, 360], [906, 942, 14, 360], [740, 890, 40, 30, 3], [900, 890, 40, 30, 3],
      // ground cover and steps up to the tunnel roof
      [880, 1410, 70, 30, 3], [1100, 1350, 120, 90, 2], [1360, 1210, 60, 30, 3],
      // catwalks, bridges and high ledges
      [200, 700, 420, 22], [420, 450, 260, 22, 1], [1050, 1000, 380, 22, 1], [1150, 700, 300, 22], [1300, 380, 240, 22],
    ], OW),
  ],
  spawns: [
    [1550, 1440], [2050, 1440], [1800, 1066],
    ...mirrorPts([[100, 1440], [400, 1440], [1000, 1440], [400, 1180], [410, 700], [840, 920]], OW),
  ],
  spots: [
    [1800, 560, 'weapon', 'sniper'], [1800, 1440, 'weapon', 'rocket'], [1800, 1240, 'health'],
    [300, 1440, 'weapon', 'shotgun'], [3300, 1440, 'weapon', 'smg'],
    [840, 920, 'weapon', 'assault'], [2760, 920, 'weapon', 'assault'],
    [1420, 380, 'weapon', 'rail'], [2180, 380, 'weapon', 'flamer'],
    [1300, 700, 'weapon', 'smg'], [2300, 700, 'weapon', 'shotgun'],
    ...mirrorPts([[550, 450, 'health'], [520, 700, 'ammo'], [1240, 1000, 'ammo']], OW),
  ],
});

export const MAPS = [outpost];
