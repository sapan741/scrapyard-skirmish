// Stepwell: a grand stepwell in the middle of a village, as in the concept picture.
// Surface, left to right: a domed pavilion on a plinth, a stone house with a roof terrace
// (and the shaft down to the tunnels beside it), a thatched hut, the village well, the
// stepwell's domed entrance pavilion, a cart, the second shaft, and a haveli on a raised
// plinth. The stepwell itself: stone terraces with stair ramps stepping down both sides to
// a shallow pool you can wade in (it slows you). Under the ground: stone-lined tunnels -
// one from the left shaft along to the pool, one from the pool to the right shaft, a long
// rock tunnel lower down joining both sides, a side room and a chamber at the bottom.
import { smoothLoop, ground, rect, dome } from './geo.js';

const W = 3200;
const H = 1700;
const B = H + 60;
const G0 = 600; // ground level

// the stepwell opening: terraces with stair ramps down both sides to the pool
const WELL = [
  [1180, 560], [1180, G0], [1270, 700], [1310, 700], [1390, 800], [1420, 800], [1420, 1040],
  [2020, 1040], [2020, 800], [2050, 800], [2130, 700], [2170, 700], [2260, G0], [2260, 560],
];

const shapes = [
  { pts: ground([[-40, G0], [1600, G0], [3240, G0]], B, 80), mat: 'earth' },
  // grey boulders bedded in the soil (look only; the ground is solid anyway)
  { pts: smoothLoop([[40, 930], [140, 900], [250, 920], [270, 990], [180, 1030], [60, 1010]]), mat: 'boulders' },
  { pts: smoothLoop([[20, 1380], [120, 1350], [220, 1380], [200, 1450], [90, 1470]]), mat: 'boulders' },
  { pts: smoothLoop([[1060, 1150], [1160, 1120], [1260, 1150], [1250, 1200], [1100, 1210]]), mat: 'boulders' },
  { pts: smoothLoop([[2880, 1240], [3000, 1210], [3140, 1240], [3160, 1320], [3020, 1340], [2900, 1310]]), mat: 'boulders' },
  { pts: smoothLoop([[2800, 1560], [2930, 1540], [3060, 1580], [3020, 1650], [2860, 1650]]), mat: 'boulders' },
  // the stepwell's masonry, bedded in the soil around the opening
  { pts: rect(1130, G0, 2310, 1090), mat: 'stone' },

  // ---- surface ----
  // domed pavilion on a plinth, with a ramp of steps
  { pts: rect(40, 520, 230, G0 + 4), mat: 'stone' },
  { pts: [[230, 520], [300, G0 + 2], [230, G0 + 2]], mat: 'stone' },
  // stone house with a roof terrace and a door at each end
  { pts: rect(380, 420, 600, G0 + 4), mat: 'plaster', tag: 'house' },
  // thatched hut
  { pts: rect(820, 520, 960, G0 + 4), mat: 'mud' },
  // the village well's low rim walls
  { pts: rect(1020, 562, 1036, G0 + 2), mat: 'stone' },
  { pts: rect(1094, 562, 1110, G0 + 2), mat: 'stone' },
  // haveli on a raised plinth, with a ramp of steps up to it
  { pts: rect(2690, 500, 3240, G0 + 4), mat: 'stone' },
  { pts: [[2600, G0 + 2], [2690, 510], [2690, G0 + 2]], mat: 'stone' },
  { pts: rect(2760, 240, 3160, 505), mat: 'plaster', tag: 'haveli' },

  // ---- cut out: the well, rooms, shafts and tunnels ----
  { pts: WELL, carve: true, bg: 'wellFacade', tag: 'well' },
  { pts: rect(398, 480, 582, 592), carve: true, bg: 'room' },
  { pts: rect(370, 500, 404, 592), carve: true, bg: 'room' },
  { pts: rect(576, 500, 610, 592), carve: true, bg: 'room' },
  { pts: rect(2780, 380, 3140, 497), carve: true, bg: 'hall' },
  { pts: rect(2750, 400, 2786, 497), carve: true, bg: 'hall' },
  { pts: rect(2800, 272, 3100, 350), carve: true, bg: 'room' },
  { pts: rect(2750, 282, 2806, 346), carve: true, bg: 'room' },
  { pts: rect(3060, 272, 3110, 400), carve: true, bg: 'room' },
  // left shaft and the tunnel from it to the pool
  { pts: rect(640, 560, 750, 944), carve: true, bg: 'stairwell', tunnel: 'stone' },
  { pts: smoothLoop([[150, 834], [400, 822], [700, 820], [950, 822], [1080, 856], [1190, 900], [1300, 904], [1432, 904], [1432, 1040], [1300, 1040], [1180, 1036], [1060, 992], [950, 952], [700, 950], [400, 950], [150, 948], [138, 892]]), carve: true, bg: 'cave', tunnel: 'stone' },
  // shaft from that tunnel down to the long lower tunnel
  { pts: rect(780, 940, 870, 1230), carve: true, bg: 'stairwell', tunnel: 'stone' },
  // the long lower tunnel through hard rock
  { pts: smoothLoop([[770, 1212], [1200, 1210], [1700, 1212], [2200, 1210], [2500, 1212], [2500, 1340], [2200, 1342], [1700, 1340], [1200, 1342], [770, 1340], [756, 1276]]), carve: true, bg: 'cave', tunnel: 'rock' },
  // from the pool to the right shaft
  { pts: smoothLoop([[2008, 904], [2200, 904], [2400, 904], [2494, 904], [2494, 1040], [2400, 1040], [2200, 1040], [2008, 1040]]), carve: true, bg: 'cave', tunnel: 'stone' },
  // right shaft, its side room and the chamber at the bottom
  { pts: rect(2480, 560, 2590, 1640), carve: true, bg: 'stairwell', tunnel: 'stone' },
  { pts: smoothLoop([[2576, 1062], [2800, 1060], [2990, 1066], [3030, 1124], [2990, 1186], [2800, 1192], [2576, 1190]]), carve: true, bg: 'cave', tunnel: 'stone' },
  { pts: rect(2480, 1480, 2770, 1640), carve: true, bg: 'cellar', tunnel: 'stone' },

  // ---- added on top: domed canopies (stand on them) ----
  { pts: dome(56, 214, 410, 60, 14), over: true, mat: 'dome' },
  { pts: dome(1360, 1460, 400, 50, 12), over: true, mat: 'dome' },
  { pts: dome(1630, 1810, 336, 74, 14), over: true, mat: 'dome' },
  { pts: dome(1980, 2080, 400, 50, 12), over: true, mat: 'dome' },
  { pts: dome(2900, 3010, 180, 50, 14), over: true, mat: 'dome' },
  // the hut's thatched roof
  { pts: [[800, 528], [890, 432], [980, 528]], over: true, mat: 'thatch' },
  // cart bed (wheels are drawn only)
  { pts: rect(2290, 562, 2414, 576), over: true, mat: 'wood' },
];

export default {
  name: 'Stepwell',
  w: W,
  h: H,
  skyTop: 160,
  sky: ['#5ea7df', '#bfe1f1', '#e8f3ea'],
  theme: { vignette: 0.06, far: '#a7c6b9', mid: '#9fc184' },
  art: { bg: 'assets/maps/stepwell-bg.webp', fg: 'assets/maps/stepwell-fg.webp', scale: 1.25, far: 'assets/maps/stepwell-far.webp', mid: 'assets/maps/stepwell-mid.webp' },
  ambience: 'stepwell',
  backdrop: 'green',
  shapes,
  // a wooden beam to rest on inside the right shaft
  planks: [[2480, 880, 48, 12, 'wood']],
  pits: [],
  // shallow pool at the bottom of the well: [x0, x1, water top, floor]
  pool: [1420, 2020, 1008, 1040],
  spawns: [
    [100, 450], [490, 560], [490, 380], [990, 450], [1150, 450], [2340, 450], [2860, 450], [2950, 300],
    [400, 900], [1300, 980], [1720, 980], [820, 1300], [1600, 1300], [2200, 1300], [2800, 1150], [2620, 1600], [2250, 1000],
  ],
  spots: [
    [1720, 220, 'weapon', 'sniper'], [2640, 1620, 'weapon', 'rocket'], [400, 940, 'weapon', 'shotgun'],
    [2900, 1180, 'weapon', 'smg'], [1720, 1000, 'weapon', 'assault'], [1500, 1330, 'weapon', 'flamer'],
    [490, 580, 'health'], [2950, 490, 'health'], [1250, 1030, 'health'], [2300, 1330, 'health'],
  ],
  decor: [
    { k: 'pavilion', x0: 56, x1: 214, top: 424, y: 520 },
    { k: 'stepwellPavilion', x0: 1240, x1: 2200, y: G0, top: 440 },
    { k: 'pavilion', x0: 1360, x1: 1460, top: 412, y: 470 },
    { k: 'pavilion', x0: 1630, x1: 1810, top: 350, y: 440 },
    { k: 'pavilion', x0: 1980, x1: 2080, top: 412, y: 470 },
    { k: 'pavilion', x0: 2900, x1: 3010, top: 194, y: 240 },
    { k: 'stairSteps', segs: [[[230, 522], [300, 600]], [[1180, 600], [1270, 700]], [[1310, 700], [1390, 800]], [[2260, 600], [2170, 700]], [[2130, 700], [2050, 800]], [[2600, 600], [2690, 510]]] },
    { k: 'roofParapet', x0: 380, x1: 600, y: 420 },
    { k: 'flag', x: 570, y: 420, h: 96 },
    { k: 'flag', x: 2955, y: 130, h: 70 },
    { k: 'merlons', x0: 2760, x1: 3160, y: 240, skip: [2890, 3020] },
    { k: 'jharokha', x0: 2750, x1: 2806, y0: 282, y1: 346, side: -1 },
    { k: 'arcade', x0: 2760, x1: 3160, top: 380, y: 497, n: 5 },
    { k: 'pergola', x0: 290, x1: 380, y: G0 },
    { k: 'hutDoor', x: 890, y: G0 },
    { k: 'wellFrame', x0: 1020, x1: 1110, y: 562 },
    { k: 'cartWheels', x0: 2290, x1: 2414, y: 576 },
    { k: 'barrel', x: 2730, y: 500 }, { k: 'barrel', x: 3180, y: 240 },
    { k: 'pots', x: 640, probe: 400 },
    { k: 'water', x0: 1420, x1: 2020, y: 1008, h: 32 },
    { k: 'tree', x: 330, probe: 450, s: 1.35, kind: 'mango' },
    { k: 'tree', x: 1170, probe: 450, s: 0.9, kind: 'neem' },
    { k: 'palm', x: 2640, probe: 450 },
    { k: 'tree', x: 3190, probe: 300, s: 1.1, kind: 'mango' },
    { k: 'shrubs', x0: 0, x1: 3200 },
    { k: 'torch', x: 300, y: 880 }, { k: 'torch', x: 1000, y: 920 }, { k: 'torch', x: 1300, y: 960 },
    { k: 'torch', x: 1150, y: 1270 }, { k: 'torch', x: 1900, y: 1270 }, { k: 'torch', x: 2300, y: 960 },
    { k: 'torch', x: 2860, y: 1120 }, { k: 'torch', x: 2620, y: 1540 },
    { k: 'lamp', x: 1480, y: 612 }, { k: 'lamp', x: 1960, y: 612 }, { k: 'lamp', x: 1600, y: 812 }, { k: 'lamp', x: 1840, y: 812 },
    { k: 'lamp', x: 490, y: 482 }, { k: 'lamp', x: 2960, y: 382 },
  ],
};
