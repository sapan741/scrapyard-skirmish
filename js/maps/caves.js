// Waterfall Caves: a rocky mountain full of caves, with a two-tier waterfall inside it.
// Left: a plateau with a great tree and a stone gateway, a cave below it and a lower cave
// below that, both opening onto a deep chasm (falling in is fatal). A wooden bridge crosses
// the chasm at the top, and rope bridges cross it at both cave levels. Middle: the mountain, with a
// carved gateway at its foot; inside, a great cavern where a waterfall drops into a shallow
// pool, and a second waterfall below that into a lower pool. Right: a plateau with a domed
// pavilion and a watchtower on a rock; underneath, a timbered mine room, a stair down from
// the plateau, a side cave, and a ladder shaft down to a long rock tunnel at the bottom.
import { smoothLoop, ground, rect, dome, band, arch } from './geo.js';

const W = 3200;
const H = 1760;
const B = H + 60;
const G0 = 640; // the left plateau and the foot of the mountain

const shapes = [
  // left landmass, up to the chasm
  { pts: ground([[-40, G0], [300, G0], [700, G0], [766, 644], [772, 800], [774, 1200], [776, B]], B), mat: 'rock' },
  // the mountain and everything east of the chasm
  { pts: ground([[1004, B], [1004, 900], [1004, G0], [1100, G0], [1180, 636], [1240, 560], [1300, 420], [1380, 300], [1480, 190], [1560, 130], [1620, 112], [1690, 140], [1780, 220], [1860, 330], [1940, 450], [2000, 560], [2050, 630], [2120, 642], [2200, 650], [2290, 690], [2380, 734], [2440, 740], [2600, 740], [3240, 740]], B), mat: 'rock' },
  // the rock the east watchtower stands on
  { pts: [[2690, 742], [2790, 696], [2870, 650], [2940, 608], [3240, 600], [3240, 742]], mat: 'rock' },
  { pts: smoothLoop([[300, 1640], [420, 1610], [540, 1650], [500, 1710], [340, 1710]]), mat: 'boulders' },
  { pts: smoothLoop([[2300, 1250], [2440, 1220], [2600, 1260], [2560, 1330], [2360, 1330]]), mat: 'boulders' },

  // ---- surface buildings ----
  // pavilion plinth with steps both sides
  { pts: rect(2460, 690, 2680, 744), mat: 'stone' },
  { pts: [[2400, 742], [2460, 692], [2460, 742]], mat: 'stone' },
  { pts: [[2680, 692], [2740, 742], [2680, 742]], mat: 'stone' },
  // watchtower
  { pts: rect(2940, 420, 3090, 606), mat: 'stone', tag: 'tower' },

  // ---- cut out ----
  // the carved gateway into the mountain, and the passage down into the great cavern
  { pts: arch(1540, 1720, 540, G0, 56), carve: true, bg: 'gate', tag: 'gateway' },
  { pts: band([[1690, 600], [1780, 680], [1850, 780], [1890, 900]], 104), carve: true, bg: 'cave', tunnel: 'stone' },
  // the great cavern: a ledge on the left where the rope bridge comes in, the pool, and a
  // rock shelf on the right that leads into the mine room
  { pts: smoothLoop([[990, 1000], [1060, 950], [1080, 830], [1160, 740], [1300, 720], [1500, 730], [1640, 716], [1800, 740], [1960, 760], [2080, 820], [2150, 870], [2150, 962], [1830, 962], [1820, 1060], [1900, 1110], [1940, 1196], [1920, 1242], [1440, 1242], [1420, 1196], [1300, 1150], [990, 1144]]), carve: true, bg: 'cave', tag: 'cavern' },
  // a shaft from the cavern's left ledge down into the lower cavern
  { pts: rect(1180, 1130, 1252, 1372), carve: true, bg: 'stairwell', tunnel: 'stone' },
  // the lower cavern with the lower pool, open onto the chasm on the left
  { pts: smoothLoop([[990, 1400], [1100, 1350], [1400, 1340], [1700, 1352], [2000, 1340], [2140, 1420], [2150, 1640], [2070, 1642], [2060, 1682], [1380, 1682], [1360, 1624], [1200, 1560], [990, 1544]]), carve: true, bg: 'cave', tag: 'lowerCavern' },
  // west caves: the upper one (under the plateau, with a stair down from the top) and the lower one
  { pts: smoothLoop([[60, 880], [300, 862], [600, 870], [740, 900], [790, 960], [790, 1144], [60, 1144]]), carve: true, bg: 'cave' },
  { pts: rect(560, 636, 640, 900), carve: true, bg: 'stairwell', tunnel: 'stone' },
  { pts: rect(120, 1130, 200, 1250), carve: true, bg: 'cave', tunnel: 'stone' },
  { pts: smoothLoop([[60, 1240], [400, 1230], [700, 1250], [790, 1340], [790, 1520], [400, 1522], [60, 1520]]), carve: true, bg: 'cave' },
  // east: mine room, stair from the plateau, corridor, side cave, ladder shaft and the bottom tunnel
  { pts: rect(2140, 870, 2440, 1144), carve: true, bg: 'cave', tag: 'mine' },
  { pts: rect(2530, 680, 2610, 1020), carve: true, bg: 'stairwell', tunnel: 'stone' },
  { pts: rect(2420, 1010, 2800, 1144), carve: true, bg: 'cave', tunnel: 'stone' },
  { pts: smoothLoop([[2780, 884], [3000, 870], [3134, 904], [3134, 1144], [2780, 1144]]), carve: true, bg: 'cave' },
  { pts: rect(2840, 1120, 2920, 1450), carve: true, bg: 'stairwell', tunnel: 'stone' },
  { pts: smoothLoop([[2100, 1440], [2500, 1430], [2900, 1432], [3134, 1440], [3134, 1640], [2900, 1642], [2500, 1640], [2100, 1640]]), carve: true, bg: 'cave', tunnel: 'rock' },
  // watchtower room and door
  { pts: rect(2956, 460, 3074, 598), carve: true, bg: 'room' },
  { pts: rect(2930, 520, 2962, 598), carve: true, bg: 'room' },

  // ---- added on top ----
  // the stone gateway's lintel (stand on it)
  { pts: rect(440, 470, 690, 498), over: true, mat: 'stone' },
  { pts: dome(510, 620, 470, 46, 12), over: true, mat: 'dome' },
  // a scaffold deck in the mine room
  { pts: rect(2170, 990, 2410, 1002), over: true, mat: 'wood' },
  // pavilion canopy and the watchtower roof
  { pts: dome(2490, 2650, 560, 64, 14), over: true, mat: 'dome' },
  { pts: [[2916, 424], [3015, 346], [3114, 424]], over: true, mat: 'thatch' },
];

export default {
  name: 'Waterfall Caves',
  w: W,
  h: H,
  skyTop: 160,
  sky: ['#4a96d8', '#a6d3ec', '#e2efe6'],
  theme: { vignette: 0.1, far: '#8fb0a6', mid: '#5c8f62' },
  art: { bg: 'assets/maps/caves-bg.webp', fg: 'assets/maps/caves-fg.webp', scale: 1.25, far: 'assets/maps/caves-far.webp', mid: 'assets/maps/caves-mid.webp' },
  ambience: 'caves',
  backdrop: 'jungle',
  shapes,
  // the wooden bridge over the chasm at the top and the rope bridge lower down
  planks: [[766, G0, 240, 12, 'wood'], [770, 1144, 236, 10, 'wood'], [770, 1520, 236, 14, 'wood']],
  pits: [[776, 1004, G0, 'the chasm']],
  pools: [[1440, 1920, 1198, 1242], [1380, 2060, 1632, 1682]],
  spawns: [
    [60, 560], [300, 560], [560, 420], [700, 560], [300, 1000], [600, 1000], [300, 1400], [600, 1400],
    [1060, 560], [1200, 1060], [1630, 580], [1600, 1150], [1980, 900], [1700, 1500], [1200, 1500],
    [2300, 940], [2300, 1080], [2580, 640], [2780, 680], [3010, 540], [3000, 1000], [2600, 1560], [3050, 1560],
  ],
  spots: [
    [1620, 60, 'weapon', 'sniper'], [2700, 1630, 'weapon', 'rocket'], [400, 1130, 'weapon', 'shotgun'],
    [2950, 1130, 'weapon', 'smg'], [1630, 630, 'weapon', 'assault'], [1700, 1670, 'weapon', 'flamer'],
    [3010, 590, 'health'], [600, 1510, 'health'], [2280, 980, 'health'], [1100, 1134, 'health'],
  ],
  decor: [
    { k: 'abyss', x0: 776, x1: 1004, y0: 900, y1: 1760 },
    { k: 'danger', x: 730, probe: 600 },
    { k: 'danger', x: 1050, probe: 600 },
    { k: 'bridgeRopes', x0: 766, x1: 1006, y: G0 },
    { k: 'bridgeRopes', x0: 770, x1: 1006, y: 1144 },
    { k: 'posts', xs: [790, 986], y0: 652, y1: 760 },
    { k: 'posts', xs: [800, 976], y0: 1534, y1: 1600 },
    { k: 'bridgeRopes', x0: 770, x1: 1006, y: 1520 },
    { k: 'tree', x: 190, probe: 560, s: 1.9, kind: 'mango' },
    { k: 'stoneGateway', x0: 446, x1: 684, y: G0, top: 498 },
    { k: 'flag', x: 565, y: 424, h: 54 },
    { k: 'barrel', x: 744, y: G0 }, { k: 'barrel', x: 1030, y: G0 }, { k: 'barrel', x: 750, y: 1144 }, { k: 'barrel', x: 1026, y: 1144 },
    { k: 'carvedGate', x0: 1460, x1: 1800, y: G0, top: 360, ax0: 1540, ax1: 1720, atop: 540 },
    { k: 'stairSteps', segs: [[[1480, 640], [1540, 600]], [[1720, 600], [1780, 640]]] },
    { k: 'stoneLantern', x: 1140, y: 638 }, { k: 'stoneLantern', x: 2110, y: 640 },
    { k: 'tree', x: 1270, probe: 400, s: 1.0, kind: 'neem' },
    { k: 'tree', x: 1990, probe: 400, s: 1.0, kind: 'neem' },
    { k: 'tree', x: 2330, probe: 700, s: 1.2, kind: 'mango' },
    { k: 'tree', x: 3150, probe: 560, s: 1.0, kind: 'neem' },
    { k: 'shrubs', x0: 0, x1: 3200 },
    { k: 'pavilion', x0: 2490, x1: 2650, top: 574, y: 690 },
    { k: 'stairSteps', segs: [[[2400, 742], [2460, 692]], [[2680, 692], [2740, 742]]] },
    { k: 'flag', x: 2570, y: 496, h: 50 },
    { k: 'flag', x: 3015, y: 346, h: 54 },
    { k: 'barrel', x: 2750, y: 740 },
    // waterfalls and pools
    { k: 'waterfall', x0: 1600, x1: 1670, y0: 720, y1: 1206, inside: true },
    { k: 'water', x0: 1440, x1: 1920, y: 1198, h: 44 },
    { k: 'waterfall', x0: 1640, x1: 1700, y0: 1346, y1: 1640, inside: true },
    { k: 'water', x0: 1380, x1: 2060, y: 1632, h: 50 },
    // caves
    { k: 'stalactites', x0: 1080, x1: 2140, y: 900, floor: true, inside: true },
    { k: 'stalactites', x0: 1000, x1: 2140, y: 1450, floor: true, inside: true },
    { k: 'stalactites', x0: 70, x1: 780, y: 1000, floor: true, inside: true },
    { k: 'stalactites', x0: 70, x1: 780, y: 1380, floor: true, inside: true },
    { k: 'stalactites', x0: 2790, x1: 3130, y: 1000, floor: true, inside: true },
    { k: 'stalactites', x0: 2110, x1: 3130, y: 1520 },
    { k: 'niche', x: 300, y: 1144, inside: true },
    { k: 'timbers', x0: 2140, x1: 2440, y0: 870, y1: 1144, inside: true },
    { k: 'posts', xs: [2180, 2290, 2400], y0: 1000, y1: 1144 },
    { k: 'crates', y: 1144, at: [[2200, 34], [2236, 26], [2350, 30]] },
    { k: 'crates', y: 1520, at: [[100, 30], [134, 24]] },
    { k: 'crates', y: 1640, at: [[3060, 32]] },
    { k: 'ladder', x: 2868, y0: 1130, y1: 1440, inside: true },
    { k: 'timbers', x0: 2840, x1: 3130, y0: 1440, y1: 1640, inside: true },
    { k: 'torch', x: 1500, y: 560 }, { k: 'torch', x: 1760, y: 560 },
    { k: 'torch', x: 230, y: 1080 }, { k: 'torch', x: 370, y: 1080 }, { k: 'torch', x: 500, y: 1450 },
    { k: 'torch', x: 1250, y: 1080 }, { k: 'torch', x: 2000, y: 900 }, { k: 'torch', x: 2260, y: 1080 },
    { k: 'torch', x: 3000, y: 1080 }, { k: 'torch', x: 1250, y: 1500 }, { k: 'torch', x: 2300, y: 1580 },
    { k: 'torch', x: 2700, y: 1580 }, { k: 'torch', x: 3080, y: 1580 },
    { k: 'lamp', x: 3015, y: 462 },
  ],
};
