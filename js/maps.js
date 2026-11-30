// Solid format: [x, y, w, h, style]  style 0 = steel, 1 = hazard-striped steel, 2 = crate, 3 = sandbags, 4 = storage tank, 5 = pipe.
// Spawns and spots are [x, surfaceY, ...] where surfaceY is the top of the platform they stand on.

function build(def) {
  const solids = def.solids.map(([x, y, w, h, s = 0]) => ({ x, y, w, h, s }));
  const spawns = def.spawns.map(([x, y]) => ({ x, y }));
  const spots = def.spots.map(([x, y, kind, key]) => ({
    x,
    y,
    kind,
    key: key || null,
    respawn: kind === 'weapon' ? 20 : kind === 'health' ? 18 : 15,
  }));
  const hazards = (def.hazards || []).map(([x, y, w, h, dps]) => ({ x, y, w, h, dps }));
  const pads = (def.pads || []).map(([x, y, w, power]) => ({ x, y, w, power }));
  return { name: def.name, w: def.w, h: def.h, sky: def.sky, solids, spawns, spots, hazards, pads };
}

const scrapyard = build({
  name: 'Scrapyard',
  w: 3200,
  h: 1400,
  sky: ['#2b1d2f', '#7a3b3b', '#e08a4b'],
  solids: [
    [0, 1350, 3200, 50], [0, 0, 3200, 30], [0, 0, 30, 1400], [3170, 0, 30, 1400],
    [300, 1230, 220, 120, 2], [900, 1270, 140, 80, 2], [1500, 1180, 200, 170, 0], [2160, 1270, 140, 80, 2], [2680, 1230, 220, 120, 2],
    [120, 1080, 260, 22], [620, 1060, 240, 22, 1], [1080, 1020, 300, 22], [1820, 1020, 300, 22], [2340, 1060, 240, 22, 1], [2820, 1080, 260, 22],
    [380, 860, 300, 22], [880, 820, 160, 22], [1350, 880, 500, 26, 1], [2160, 820, 160, 22], [2520, 860, 300, 22],
    [700, 780, 24, 80], [2476, 780, 24, 80],
    [150, 640, 260, 22], [760, 600, 300, 22], [1450, 560, 300, 22], [2140, 600, 300, 22], [2790, 640, 260, 22],
    [450, 400, 280, 22, 1], [1150, 330, 240, 22], [1810, 330, 240, 22], [2470, 400, 280, 22, 1], [1570, 200, 60, 22],
  ],
  spawns: [
    [200, 1350], [700, 1350], [1300, 1350], [1900, 1350], [2500, 1350], [3000, 1350],
    [220, 1080], [2920, 1080], [500, 860], [2650, 860], [250, 640], [2900, 640],
    [1580, 560], [1250, 330], [1930, 330], [560, 400], [2600, 400],
  ],
  spots: [
    [1600, 560, 'weapon', 'sniper'], [1600, 1180, 'weapon', 'rocket'], [740, 1060, 'weapon', 'shotgun'], [2460, 1060, 'weapon', 'smg'],
    [960, 820, 'weapon', 'assault'], [2240, 820, 'weapon', 'assault'], [1270, 330, 'weapon', 'rail'], [1890, 330, 'weapon', 'flamer'],
    [590, 400, 'weapon', 'smg'], [2610, 400, 'weapon', 'shotgun'],
    [1230, 1020, 'health'], [1970, 1020, 'ammo'], [530, 860, 'ammo'], [2670, 860, 'ammo'],
    [280, 640, 'health'], [2920, 640, 'health'], [910, 600, 'ammo'], [2290, 600, 'ammo'], [1600, 880, 'health'],
  ],
});

const catwalks = build({
  name: 'Catwalks',
  w: 2400,
  h: 1800,
  sky: ['#0f1b2d', '#1f3d5a', '#5a8fa8'],
  solids: [
    [0, 1750, 2400, 50], [0, 0, 2400, 30], [0, 0, 30, 1800], [2370, 0, 30, 1800],
    [30, 1550, 700, 24], [1670, 1550, 700, 24], [1050, 1640, 300, 110, 2],
    [400, 1340, 600, 24, 1], [1400, 1340, 600, 24, 1],
    [30, 1130, 500, 24], [900, 1130, 600, 24], [1870, 1130, 500, 24],
    [300, 920, 500, 24, 1], [1600, 920, 500, 24, 1], [1150, 860, 100, 24],
    [30, 710, 450, 24], [850, 710, 700, 24], [1920, 710, 450, 24],
    [380, 500, 400, 24], [1620, 500, 400, 24],
    [900, 300, 600, 24, 1], [100, 300, 250, 24], [2050, 300, 250, 24],
    [1188, 1060, 24, 70], [1188, 640, 24, 70], [520, 850, 24, 70], [1856, 850, 24, 70],
  ],
  spawns: [
    [150, 1750], [800, 1750], [1600, 1750], [2250, 1750], [200, 1550], [2200, 1550],
    [600, 1340], [1800, 1340], [200, 1130], [1000, 1130], [2100, 1130], [450, 920], [1950, 920],
    [1000, 710], [200, 710], [2200, 710], [550, 500], [1800, 500], [1300, 300],
  ],
  spots: [
    [1200, 1640, 'weapon', 'rocket'], [1250, 300, 'weapon', 'sniper'], [960, 1130, 'weapon', 'assault'], [1440, 1130, 'weapon', 'shotgun'],
    [550, 1340, 'weapon', 'smg'], [1850, 1340, 'weapon', 'flamer'], [1100, 710, 'weapon', 'rail'], [1450, 710, 'weapon', 'assault'],
    [180, 300, 'weapon', 'shotgun'], [2180, 300, 'weapon', 'smg'],
    [300, 1550, 'health'], [2100, 1550, 'health'], [1200, 860, 'health'],
    [650, 920, 'ammo'], [1750, 920, 'ammo'], [250, 710, 'ammo'], [2150, 710, 'ammo'],
    [500, 500, 'health'], [1900, 500, 'health'],
  ],
});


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
  sky: ['#16202c', '#4f6270', '#d9a066'],
  solids: [
    [0, 1440, OW, 60], [0, 0, OW, 30], [0, 0, 30, 1500], [OW - 30, 0, 30, 1500],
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

// Refinery: fuel tanks, a hollow central silo, pipe platforms, a toxic pit and jump pads.
const RW = 3400;
const refinery = build({
  name: 'Refinery',
  w: RW,
  h: 1600,
  sky: ['#0b1620', '#1d3a44', '#5f8a7a'],
  solids: [
    [0, 1540, RW, 60], [0, 0, RW, 30], [0, 0, 30, 1600], [RW - 30, 0, 30, 1600],
    // toxic pit rims and the bridge over it
    [1260, 1470, 40, 70], [2100, 1470, 40, 70], [1350, 1300, 700, 20, 1],
    // central silo: hollow, entered at the bottom, rocket on the half floor, sniper on the roof
    [1600, 620, 30, 430, 4], [1770, 620, 30, 430, 4], [1600, 1140, 200, 18], [1630, 880, 90, 18], [1580, 600, 240, 22, 1],
    ...mirrored([
      [250, 1100, 360, 440, 4], // storage tank
      [620, 1200, 260, 20, 1], // catwalk
      [1000, 1480, 60, 60, 2], // crate
      [650, 900, 500, 26, 5], [100, 650, 420, 26, 5], [1000, 450, 400, 26, 5], // pipes
    ], RW),
  ],
  hazards: [[1300, 1490, 800, 50, 35]],
  pads: [[770, 1540, 60, 1150], [RW - 830, 1540, 60, 1150]],
  spawns: [
    [1700, 1140], [1450, 1300], [1950, 1300],
    ...mirrorPts([[150, 1540], [700, 1540], [1150, 1540], [330, 1100], [800, 900], [200, 650]], RW),
  ],
  spots: [
    [1700, 600, 'weapon', 'sniper'], [1670, 880, 'weapon', 'rocket'], [1700, 1300, 'health'],
    [430, 1100, 'weapon', 'shotgun'], [RW - 430, 1100, 'weapon', 'smg'],
    [1000, 900, 'weapon', 'assault'], [RW - 1000, 900, 'weapon', 'assault'],
    [1200, 450, 'weapon', 'rail'], [RW - 1200, 450, 'weapon', 'flamer'],
    ...mirrorPts([[450, 650, 'ammo'], [750, 1200, 'ammo'], [1100, 450, 'health']], RW),
  ],
});

export const MAPS = [scrapyard, catwalks, outpost, refinery];
