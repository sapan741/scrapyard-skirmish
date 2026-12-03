// Village: an open village on gentle land under a wide sky.
// Left: a mud house with a flat roof, a lime-washed two-floor house with a water tank on
// the roof, and a round hut with a thatched roof. Middle: haystacks and a giant banyan
// tree on a stone platform, with thick branches to stand on, and the village well beside
// it (falling in is fatal); the trunk stands behind you, its branches are solid. Right: a bullock cart, the overhead water tank on its tower,
// and a two-floor haveli on a low hill with a cellar and a tunnel out to the fields; the
// hill ends in a sheer drop at the right edge (falling off is fatal).
// Not mirrored.
import { smoothLoop, smoothLine, ground, rect, dome, band } from './geo.js';

const W = 3000;
const H = 1300;
const B = H + 60;

const land = ground([
  [-40, 1080], [200, 1084], [400, 1078], [600, 1070], [800, 1062], [1000, 1055], [1200, 1042],
  [1350, 1034], [1500, 1030], [1650, 1034], [1800, 1044], [1950, 1046], [2100, 1022], [2250, 962],
  [2380, 916], [2500, 902], [2700, 900], [2900, 906], [2928, 916], [2940, 990], [2946, 1100], [2950, B],
], B, 10);

const MUD = { mat: 'mud' };
const BARK = { mat: 'bark', over: true };
const shapes = [
  { pts: land, mat: 'earth' },
  // mud house: one room, a door at each end, flat roof
  { pts: rect(220, 920, 500, 1086), ...MUD, tag: 'mudhouse' },
  { pts: rect(245, 962, 475, 1078), carve: true, bg: 'mudroom' },
  { pts: rect(212, 984, 250, 1078), carve: true, bg: 'mudroom' },
  { pts: rect(470, 984, 508, 1074), carve: true, bg: 'mudroom' },
  // two-floor lime-washed house with a window upstairs
  { pts: rect(600, 800, 800, 1072), mat: 'limewash', tag: 'pucca' },
  { pts: rect(620, 958, 780, 1066), carve: true, bg: 'limeroom' },
  { pts: rect(592, 974, 626, 1066), carve: true, bg: 'limeroom' },
  { pts: rect(620, 846, 780, 930), carve: true, bg: 'limeroom' },
  { pts: rect(774, 862, 808, 924), carve: true, bg: 'limeroom' },
  { pts: rect(730, 846, 780, 960), carve: true, bg: 'limeroom' },
  // black water tank on its roof (cover)
  { pts: rect(690, 758, 744, 800), over: true, mat: 'tank' },
  // round hut with a thatched cone roof
  { pts: rect(884, 992, 1000, 1062), ...MUD },
  { pts: [[858, 1000], [942, 896], [1026, 1000]], over: true, mat: 'thatch' },
  // haystacks
  { pts: dome(1050, 1148, 1062, 82), mat: 'hay', over: true },
  { pts: dome(1140, 1214, 1060, 58), mat: 'hay', over: true },
  // banyan: stone platform, trunk and branches you can stand on
  { pts: rect(1360, 990, 1662, 1040), mat: 'plinth' },
  // the trunk is scenery behind the soldiers (ghost: drawn, no collision); the branches are solid
  { pts: smoothLoop([[1458, 1000], [1468, 900], [1452, 800], [1466, 716], [1500, 676], [1542, 686], [1566, 756], [1554, 858], [1572, 1000]]), mat: 'bark', ghost: 'bg' },
  { pts: band(smoothLine([[1490, 812], [1420, 786], [1330, 776], [1236, 790]], 10), 28, 0.45), ...BARK },
  { pts: band(smoothLine([[1546, 772], [1640, 738], [1730, 726], [1812, 744]], 10), 28, 0.45), ...BARK },
  { pts: band(smoothLine([[1492, 704], [1436, 646], [1366, 612]], 10), 22, 0.45), ...BARK },
  { pts: band(smoothLine([[1532, 694], [1594, 626], [1668, 596]], 10), 22, 0.45), ...BARK },
  // the village well: low rim walls and the shaft
  { pts: rect(1700, 1004, 1722, 1046), mat: 'plinth' },
  { pts: rect(1798, 1004, 1820, 1046), mat: 'plinth' },
  { pts: rect(1722, 1030, 1798, B + 40), carve: true, bg: 'wellshaft', tunnel: 'stone' },
  // bullock cart bed (wheels are drawn only, you can crawl under)
  { pts: rect(1880, 994, 2012, 1010), over: true, mat: 'wood' },
  // overhead water tank on its tower, with a catwalk
  { pts: rect(2140, 560, 2300, 680), over: true, mat: 'concrete', tag: 'watertank' },
  // haveli on the hill: through hall, upper floor with balcony windows, inner stair, roof pavilion
  { pts: rect(2450, 560, 2900, 906), mat: 'haveli', tag: 'haveli' },
  { pts: rect(2470, 780, 2880, 898), carve: true, bg: 'hall' },
  { pts: rect(2440, 796, 2476, 898), carve: true, bg: 'hall' },
  { pts: rect(2874, 796, 2910, 898), carve: true, bg: 'hall' },
  { pts: rect(2480, 640, 2870, 742), carve: true, bg: 'room' },
  { pts: rect(2440, 656, 2486, 726), carve: true, bg: 'room' },
  { pts: rect(2864, 656, 2910, 726), carve: true, bg: 'room' },
  { pts: rect(2810, 640, 2860, 790), carve: true, bg: 'room' },
  // cellar under the haveli, a hatch into it, and the tunnel out to the fields
  { pts: rect(2480, 956, 2860, 1080), carve: true, bg: 'cellar', tunnel: 'stone' },
  { pts: rect(2700, 890, 2758, 962), carve: true, bg: 'cellar', tunnel: 'stone' },
  // main rock tunnel: runs deep under the slope (thick roof) and climbs into the cellar
  { pts: smoothLoop([[2046, 1000], [2100, 1028], [2170, 1080], [2260, 1106], [2360, 1100], [2440, 1060], [2496, 966], [2496, 1080], [2444, 1140], [2360, 1206], [2260, 1214], [2170, 1196], [2100, 1150], [2046, 1118]]), carve: true, bg: 'cave', tunnel: 'rock' },
  { pts: dome(2600, 2700, 500, 40, 12), over: true, mat: 'dome' },
  // stone portal over the tunnel mouth
  { pts: [[2026, 1000], [2026, 972], [2046, 956], [2130, 956], [2178, 994], [2182, 1074], [2150, 1062], [2110, 1036], [2070, 1012], [2046, 1000]], over: true, mat: 'portal' },
];

export default {
  name: 'Village',
  w: W,
  h: H,
  skyTop: 300,
  sky: ['#8fc0e0', '#d8e6d6', '#eef0dc'],
  theme: { vignette: 0.06, far: '#a8c2b3', mid: '#9cbd7c' },
  art: { bg: 'assets/maps/village-bg.webp', fg: 'assets/maps/village-fg.webp', scale: 1.25, far: 'assets/maps/village-far.webp', mid: 'assets/maps/village-mid.webp' },
  ambience: 'village',
  shapes,
  planks: [[2118, 680, 204, 10, 'steel']],
  pits: [[1722, 1798, 1040, 'the well'], [2952, 3000, 960, 'the gorge']],
  spawns: [
    [60, 950], [360, 900], [360, 1000], [700, 700], [700, 990], [940, 850], [1100, 950], [1280, 700],
    [1500, 900], [1760, 650], [1950, 900], [2220, 450], [2380, 800], [2650, 400], [2650, 800], [2650, 680], [2650, 1000], [2915, 800],
  ],
  spots: [
    [2220, 450, 'weapon', 'sniper'], [2680, 1000, 'weapon', 'rocket'], [1100, 950, 'weapon', 'shotgun'],
    [700, 980, 'weapon', 'smg'], [1500, 940, 'weapon', 'assault'], [2650, 680, 'weapon', 'flamer'],
    [360, 1000, 'health'], [1300, 700, 'health'], [2650, 820, 'health'], [1946, 900, 'health'],
  ],
  decor: [
    { k: 'abyss', x0: 2930, x1: 3000, y0: 980, y1: 1300 },
    { k: 'abyss', x0: 1722, x1: 1798, y0: 1040, y1: 1300 },
    { k: 'danger', x: 2918, probe: 850 },
    { k: 'banyanCanopy', x0: 1180, x1: 1880, y0: 470, y1: 790 },
    { k: 'roots', x0: 1240, x1: 1810, branches: [[1236, 1490, 790, 800], [1546, 1812, 742, 740]] },
    { k: 'ladder', x: 506, y0: 920, y1: 1080 },
    { k: 'ladder', x: 742, y0: 856, y1: 1066, inside: true },
    { k: 'charpai', x: 380, y: 920 },
    { k: 'pots', x: 270, probe: 1000 },
    { k: 'handpump', x: 560, probe: 1000 },
    { k: 'roofParapet', x0: 600, x1: 800, y: 800 },
    { k: 'bicycle', x: 840, probe: 1000 },
    { k: 'hutDoor', x: 942, y: 1062 },
    { k: 'wellFrame', x0: 1700, x1: 1820, y: 1004 },
    { k: 'cartWheels', x0: 1880, x1: 2012, y: 1010 },
    { k: 'tankTower', x0: 2140, x1: 2300, y: 680 },
    { k: 'pavilion', x0: 2600, x1: 2700, top: 512, y: 560 },
    { k: 'jharokha', x0: 2440, x1: 2486, y0: 656, y1: 726, side: -1 },
    { k: 'jharokha', x0: 2864, x1: 2910, y0: 656, y1: 726, side: 1 },
    { k: 'arcade', x0: 2450, x1: 2900, top: 780, y: 898, n: 5 },
    { k: 'merlons', x0: 2450, x1: 2900, y: 560, skip: [2590, 2710] },
    { k: 'crops', x0: 0, x1: 210, kind: 'mustard' },
    { k: 'crops', x0: 1230, x1: 1350, kind: 'wheat' },
    { k: 'crops', x0: 1960, x1: 2090, kind: 'wheat' },
    { k: 'fence', x0: 0, x1: 210 },
    { k: 'tree', x: 120, probe: 900, s: 1.1, kind: 'mango' },
    
    { k: 'palm', x: 1030, probe: 900 },
    { k: 'kite', x: 900, y: 420, c: '#e8433a' },
    { k: 'kite', x: 2000, y: 300, c: '#f2c230' },
    { k: 'lamp', x: 2600, y: 644 }, { k: 'lamp', x: 2760, y: 784 },
    { k: 'lantern', x: 2560, y: 960 }, { k: 'lantern', x: 2300, y: 1010 },
    { k: 'shrubs', x0: 0, x1: 3000 },
  ],
};
