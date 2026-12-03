// Golden City: a golden palace city by the sea.
// Left: the open sea (falling in is fatal) with a natural rock arch standing in it and a
// wooden pier off a small beach. A sea cave in the cliff below the city leads into a pillared
// tunnel and the treasury under the palace. Middle: the city gate tower, a house on the
// market street, and the golden palace on its plinth with an arcaded hall, an upper floor
// and golden domes; a stair shaft drops from the hall into the treasury. Right: a main tunnel
// through rock from the treasury to a shaft up into the tall house at the east end.
import { smoothLoop, ground, rect, dome } from './geo.js';

const W = 3200;
const H = 1260;
const B = H + 60;
const G0 = 800; // city ground

const shapes = [
  // beach, the cliff up to the city, and the city ground
  { pts: ground([[556, B], [560, 1060], [580, 980], [640, 966], [780, 964], [792, 930], [798, 860], [804, G0], [1200, G0], [2400, G0], [3240, G0]], B), mat: 'rock' },
  // the sea arch: a rock arch standing in the water, you can stand on top
  { pts: smoothLoop([[140, B], [146, 1000], [150, 820], [170, 700], [220, 650], [300, 636], [380, 650], [430, 700], [446, 820], [450, 1000], [456, B]]), mat: 'rock', tag: 'arch' },
  { pts: smoothLoop([[226, 762], [260, 742], [300, 736], [340, 742], [374, 762], [380, 900], [384, B], [220, B], [222, 900]]), carve: true, bg: 'open', tag: 'archHole' },

  // ---- city gate tower with a gate passage and a guard room above ----
  { pts: rect(870, 520, 1050, G0 + 4), mat: 'sandstone', tag: 'gate' },
  // ---- house on the market street ----
  { pts: rect(1120, 620, 1320, G0 + 4), mat: 'gold', tag: 'house1' },
  // ---- golden palace on its plinth ----
  { pts: rect(1450, 740, 2350, G0 + 4), mat: 'stone' },
  { pts: [[1390, G0 + 2], [1450, 742], [1450, G0 + 2]], mat: 'stone' },
  { pts: [[2350, 742], [2410, G0 + 2], [2350, G0 + 2]], mat: 'stone' },
  { pts: rect(1550, 380, 2250, 744), mat: 'gold', tag: 'palace' },
  // ---- houses on the east side ----
  { pts: rect(2450, 560, 2700, G0 + 4), mat: 'gold', tag: 'house2' },
  { pts: rect(2880, 480, 3240, G0 + 4), mat: 'gold', tag: 'house3' },

  // ---- cut out ----
  { pts: rect(864, 660, 1056, G0), carve: true, bg: 'gate' },
  { pts: rect(890, 560, 1030, 630), carve: true, bg: 'room' },
  { pts: rect(862, 574, 896, 626), carve: true, bg: 'room' },
  { pts: rect(1024, 574, 1058, 626), carve: true, bg: 'room' },
  { pts: rect(1136, 660, 1304, 796), carve: true, bg: 'room' },
  { pts: rect(1110, 700, 1142, 796), carve: true, bg: 'room' },
  { pts: rect(1298, 700, 1330, 796), carve: true, bg: 'room' },
  // palace hall, doors, upper floor and its side windows
  { pts: rect(1570, 610, 2230, 736), carve: true, bg: 'hall' },
  { pts: rect(1540, 640, 1576, 736), carve: true, bg: 'hall' },
  { pts: rect(2224, 640, 2260, 736), carve: true, bg: 'hall' },
  { pts: rect(1620, 470, 2180, 570), carve: true, bg: 'room' },
  { pts: rect(1540, 490, 1626, 560), carve: true, bg: 'room' },
  { pts: rect(2174, 490, 2260, 560), carve: true, bg: 'room' },
  // sea cave and the pillared tunnel to the treasury
  { pts: smoothLoop([[788, 852], [1200, 850], [1564, 852], [1564, 964], [1200, 966], [788, 966]]), carve: true, bg: 'cave', tunnel: 'stone' },
  { pts: rect(1560, 850, 2240, 1010), carve: true, bg: 'cellar', tunnel: 'stone', tag: 'treasury' },
  // a vault below the treasury, down a short shaft
  { pts: rect(1580, 1000, 1640, 1086), carve: true, bg: 'stairwell', tunnel: 'stone' },
  { pts: rect(1580, 1070, 2160, 1190), carve: true, bg: 'cellar', tunnel: 'stone', tag: 'vault' },
  // stair shaft from the palace hall down to the treasury
  { pts: rect(1870, 730, 1930, 856), carve: true, bg: 'stairwell', tunnel: 'stone' },
  // the main tunnel through rock to the east, and the shaft up into the tall house
  { pts: smoothLoop([[2236, 896], [2600, 894], [2990, 896], [2990, 1010], [2600, 1012], [2236, 1010]]), carve: true, bg: 'cave', tunnel: 'rock' },
  { pts: rect(2920, 780, 2980, 900), carve: true, bg: 'stairwell', tunnel: 'stone' },
  // east houses: rooms and doors
  { pts: rect(2466, 600, 2684, 796), carve: true, bg: 'room' },
  { pts: rect(2440, 700, 2472, 796), carve: true, bg: 'room' },
  { pts: rect(2678, 700, 2710, 796), carve: true, bg: 'room' },
  { pts: rect(2900, 600, 3220, 792), carve: true, bg: 'hall' },
  { pts: rect(2870, 700, 2906, 792), carve: true, bg: 'hall' },
  { pts: rect(2920, 510, 3200, 570), carve: true, bg: 'room' },
  { pts: rect(2870, 516, 2926, 564), carve: true, bg: 'room' },

  // ---- added on top: golden domes and canopies ----
  { pts: dome(1600, 1720, 380, 60, 14), over: true, mat: 'goldDome' },
  { pts: dome(1820, 1980, 380, 110, 16), over: true, mat: 'goldDome' },
  { pts: dome(2080, 2200, 380, 60, 14), over: true, mat: 'goldDome' },
  { pts: dome(900, 1020, 520, 50, 12), over: true, mat: 'goldDome' },
  { pts: dome(3000, 3120, 480, 60, 14), over: true, mat: 'goldDome' },
];

export default {
  name: 'Golden City',
  w: W,
  h: H,
  skyTop: 160,
  sky: ['#3f8fd8', '#a4d2ef', '#f4ead2'],
  theme: { vignette: 0.06, far: '#c8b98c', mid: '#b59a5e' },
  art: { bg: 'assets/maps/goldcity-bg.webp', fg: 'assets/maps/goldcity-fg.webp', scale: 1.25, far: 'assets/maps/goldcity-far.webp', mid: 'assets/maps/goldcity-mid.webp' },
  ambience: 'city',
  shapes,
  // the pier
  planks: [[300, 948, 290, 12, 'wood']],
  pits: [[0, 556, 1000, 'the sea']],
  water: [0, 556, 1000],
  spawns: [
    [280, 600], [450, 900], [680, 900], [960, 700], [960, 590], [960, 470], [1080, 700], [1220, 700], [1220, 560],
    [1400, 700], [1500, 700], [1700, 650], [2000, 520], [1770, 340], [1000, 900], [1400, 900], [1700, 950],
    [2500, 950], [1900, 1120], [2580, 700], [3060, 700], [2380, 700], [3060, 540],
  ],
  spots: [
    [1900, 200, 'weapon', 'sniper'], [2000, 1180, 'weapon', 'rocket'], [1100, 960, 'weapon', 'shotgun'],
    [3100, 790, 'weapon', 'smg'], [960, 795, 'weapon', 'assault'], [2700, 1005, 'weapon', 'flamer'],
    [300, 630, 'health'], [2580, 790, 'health'], [1700, 560, 'health'], [700, 960, 'health'],
  ],
  decor: [
    { k: 'sea', x0: 0, x1: 800, y0: 880, y1: 1004 },
    { k: 'water', x0: 0, x1: 556, y: 1000, h: 260 },
    { k: 'treasure', x0: 1700, x1: 2140, y: 1190 },
    { k: 'columns', x0: 1600, x1: 2150, y0: 1070, y1: 1190, inside: true },
    { k: 'torch', x: 1800, y: 1110 },
    { k: 'boat', x: 470, y: 1000 },
    { k: 'posts', xs: [314, 400, 490, 576], y0: 960, y1: 1060 },
    { k: 'danger', x: 610, probe: 900, text: 'DEEP SEA' },
    { k: 'merlons', x0: 870, x1: 1050, y: 520, skip: [890, 1030] },
    { k: 'gateDoors', x0: 872, x1: 1048, y0: 660, y1: G0, inside: true },
    { k: 'roofParapet', x0: 1120, x1: 1320, y: 620 },
    { k: 'roofParapet', x0: 2450, x1: 2700, y: 560 },
    { k: 'merlons', x0: 2880, x1: 3240, y: 480, skip: [2990, 3130] },
    { k: 'arcade', x0: 1550, x1: 2250, top: 610, y: 736, n: 7 },
    { k: 'arcade', x0: 2880, x1: 3240, top: 600, y: 792, n: 4 },
    { k: 'jharokha', x0: 1540, x1: 1626, y0: 490, y1: 560, side: -1 },
    { k: 'jharokha', x0: 2174, x1: 2260, y0: 490, y1: 560, side: 1 },
    { k: 'jharokha', x0: 2870, x1: 2926, y0: 516, y1: 564, side: -1 },
    { k: 'stairSteps', segs: [[[1390, 800], [1450, 742]], [[2350, 742], [2410, 800]]] },
    { k: 'columns', x0: 820, x1: 1540, y0: 852, y1: 964, inside: true },
    { k: 'columns', x0: 1580, x1: 2230, y0: 850, y1: 1010, inside: true },
    { k: 'treasure', x0: 1620, x1: 1840, y: 1010 },
    { k: 'treasure', x0: 1960, x1: 2200, y: 1010 },
    { k: 'flag', x: 1900, y: 270, h: 70 },
    { k: 'flag', x: 960, y: 470, h: 50 },
    { k: 'flag', x: 3060, y: 420, h: 50 },
    { k: 'palm', x: 700, probe: 900 },
    { k: 'palm', x: 1360, probe: 700 },
    { k: 'palm', x: 2780, probe: 700 },
    { k: 'shrubs', x0: 560, x1: 3200 },
    { k: 'torch', x: 900, y: 900 }, { k: 'torch', x: 1300, y: 900 }, { k: 'torch', x: 1700, y: 920 }, { k: 'torch', x: 2120, y: 920 },
    { k: 'torch', x: 2400, y: 950 }, { k: 'torch', x: 2800, y: 950 },
    { k: 'lamp', x: 960, y: 562 }, { k: 'lamp', x: 1220, y: 662 }, { k: 'lamp', x: 1750, y: 612 }, { k: 'lamp', x: 2050, y: 612 },
    { k: 'lamp', x: 1900, y: 472 }, { k: 'lamp', x: 2575, y: 602 }, { k: 'lamp', x: 3060, y: 602 },
  ],
};
