// Jungle Kingdom: an old kingdom in the forest.
// Left: a rocky hill with a stone watchtower and a rock-cut cave whose passage runs down to a
// timber-propped tunnel. Middle: a giant tree with two wooden decks and a treehouse, and a
// rope bridge over a deep gorge (falling in is fatal). Under the gorge's rim, a log spans the
// gap between the two lower tunnels. Right: a cliff palace on the plateau with a hall, an upper
// floor and domes on the roof, a stair shaft down to the main rock tunnel, a waterfall into a
// shallow pool crossed by a wooden bridge, a cave behind the falls, and a second watchtower.
import { smoothLoop, ground, rect, dome, band } from './geo.js';

const W = 3000;
const H = 1700;
const B = H + 60;

const shapes = [
  // the hill on the left (rock) and the forest floor up to the gorge (earth)
  { pts: ground([[-40, 800], [120, 796], [300, 798], [400, 814], [470, 860], [530, 936], [590, 994], [640, 1002], [800, 1000], [1000, 1001], [1200, 1002], [1244, 1008], [1250, 1100], [1252, B]], B), mat: 'rock' },
  // the plateau and cliffs on the right of the gorge, the waterfall drop, the pool basin and a rise
  { pts: ground([[1448, B], [1448, 1100], [1452, 900], [1456, 760], [1462, 702], [1600, 700], [2000, 700], [2290, 702], [2300, 760], [2304, 900], [2308, 1060], [2316, 1150], [2500, 1152], [2680, 1150], [2720, 1124], [2790, 1060], [2870, 1004], [3040, 1000]], B), mat: 'rock' },
  { pts: smoothLoop([[700, 1420], [820, 1390], [940, 1420], [920, 1480], [760, 1490]]), mat: 'boulders' },
  { pts: smoothLoop([[2500, 1380], [2640, 1350], [2780, 1390], [2740, 1460], [2560, 1460]]), mat: 'boulders' },

  // ---- left watchtower: stone base with a room, an open top under a thatched roof ----
  { pts: rect(120, 610, 262, 804), mat: 'stone', tag: 'towerL' },
  // ---- treehouse cabin on the upper deck ----
  { pts: rect(1010, 580, 1170, 704), mat: 'wood', tag: 'cabin' },
  // ---- cliff palace ----
  { pts: rect(1600, 430, 2180, 704), mat: 'sandstone', tag: 'palace' },
  // ---- right watchtower ----
  { pts: rect(2840, 800, 2980, 1004), mat: 'stone', tag: 'towerR' },

  // ---- cut out ----
  { pts: rect(136, 648, 246, 796), carve: true, bg: 'room' },
  { pts: rect(108, 700, 142, 796), carve: true, bg: 'room' },
  { pts: rect(240, 700, 274, 796), carve: true, bg: 'room' },
  // rock-cut cave in the hillside and its passage down to the lower tunnel
  { pts: smoothLoop([[330, 852], [470, 846], [524, 880], [534, 964], [330, 966], [322, 910]]), carve: true, bg: 'cave', tunnel: 'stone' },
  { pts: band([[440, 930], [560, 1030], [680, 1140], [790, 1250]], 116), carve: true, bg: 'cave', tunnel: 'stone' },
  // lower left tunnel, open into the gorge wall
  { pts: smoothLoop([[700, 1200], [1000, 1198], [1254, 1200], [1254, 1320], [1000, 1322], [700, 1320], [690, 1260]]), carve: true, bg: 'cave', tunnel: 'stone' },
  // a hollow among the roots, down from the forest floor to the tunnel
  { pts: rect(930, 996, 1010, 1206), carve: true, bg: 'cave', tunnel: 'stone' },
  // cabin room and doors
  { pts: rect(1024, 604, 1156, 698), carve: true, bg: 'room' },
  { pts: rect(998, 630, 1030, 698), carve: true, bg: 'room' },
  { pts: rect(1150, 630, 1182, 698), carve: true, bg: 'room' },
  // palace hall, doors, upper floor and its windows
  { pts: rect(1616, 580, 2164, 694), carve: true, bg: 'hall' },
  { pts: rect(1588, 600, 1622, 694), carve: true, bg: 'hall' },
  { pts: rect(2158, 600, 2192, 694), carve: true, bg: 'hall' },
  { pts: rect(1640, 470, 2140, 550), carve: true, bg: 'room' },
  { pts: rect(1588, 480, 1646, 544), carve: true, bg: 'room' },
  { pts: rect(2134, 480, 2192, 544), carve: true, bg: 'room' },
  // stair shaft from the hall down to the main tunnel
  { pts: rect(1860, 690, 1930, 1206), carve: true, bg: 'stairwell', tunnel: 'stone' },
  // the main tunnel through hard rock, open into the gorge wall, rising to the cave behind the falls
  { pts: smoothLoop([[1446, 1200], [1800, 1198], [2150, 1200], [2150, 1320], [1800, 1322], [1446, 1320]]), carve: true, bg: 'cave', tunnel: 'rock' },
  { pts: smoothLoop([[2090, 1204], [2160, 1120], [2220, 1042], [2336, 1036], [2336, 1152], [2250, 1180], [2200, 1240], [2150, 1320], [2090, 1320]]), carve: true, bg: 'cave', tunnel: 'rock' },
  // right watchtower room and door
  { pts: rect(2856, 836, 2964, 996), carve: true, bg: 'room' },
  { pts: rect(2828, 890, 2862, 996), carve: true, bg: 'room' },

  // ---- added on top ----
  { pts: [[90, 540], [191, 462], [292, 540]], over: true, mat: 'thatch' },
  { pts: rect(770, 830, 1000, 844), over: true, mat: 'wood' },
  { pts: rect(980, 700, 1252, 714), over: true, mat: 'wood' },
  { pts: [[988, 590], [1090, 508], [1192, 590]], over: true, mat: 'thatch' },
  { pts: rect(1000, 420, 1140, 432), over: true, mat: 'wood' },
  { pts: dome(1640, 1760, 430, 56, 14), over: true, mat: 'dome' },
  { pts: dome(1830, 1950, 430, 80, 14), over: true, mat: 'dome' },
  { pts: dome(2020, 2140, 430, 56, 14), over: true, mat: 'dome' },
  { pts: [[2820, 740], [2910, 664], [3000, 740]], over: true, mat: 'thatch' },
  // the giant tree's trunk is scenery behind the soldiers
  { pts: smoothLoop([[1022, 1004], [1036, 900], [1028, 780], [1040, 640], [1034, 520], [1060, 440], [1110, 440], [1126, 540], [1118, 660], [1130, 800], [1124, 920], [1140, 1004]]), mat: 'bark', ghost: 'bg' },
];

export default {
  name: 'Jungle Kingdom',
  w: W,
  h: H,
  skyTop: 160,
  sky: ['#4f9bd6', '#a9d6ea', '#dff0e0'],
  theme: { vignette: 0.08, far: '#86ad98', mid: '#4f8a52' },
  art: { bg: 'assets/maps/jungle-bg.webp', fg: 'assets/maps/jungle-fg.webp', scale: 1.25, far: 'assets/maps/jungle-far.webp', mid: 'assets/maps/jungle-mid.webp' },
  ambience: 'jungle',
  shapes,
  // rope bridge over the gorge, the log across it lower down, and the wooden bridge over the pool
  planks: [[1250, 700, 200, 10, 'wood'], [1252, 1320, 196, 14, 'wood'], [2400, 1060, 220, 12, 'wood']],
  pits: [[1252, 1448, 1004, 'the gorge']],
  pool: [2330, 2690, 1112, 1150],
  spawns: [
    [60, 700], [190, 700], [190, 560], [330, 700], [450, 900], [700, 900], [880, 780], [1090, 640], [1200, 650],
    [1170, 960], [880, 1260], [1650, 1260], [1700, 640], [2000, 500], [1520, 650], [2240, 650], [2260, 1100],
    [2550, 1100], [2900, 900], [2780, 1000],
  ],
  spots: [
    [1070, 380, 'weapon', 'sniper'], [1800, 1300, 'weapon', 'rocket'], [470, 950, 'weapon', 'shotgun'],
    [2910, 990, 'weapon', 'smg'], [1750, 690, 'weapon', 'assault'], [1100, 1300, 'weapon', 'flamer'],
    [190, 790, 'health'], [1090, 690, 'health'], [2560, 1140, 'health'], [2050, 540, 'health'],
  ],
  decor: [
    { k: 'banyanCanopy', x0: 760, x1: 1340, y0: 290, y1: 610 },
    { k: 'posts', xs: [104, 278], y0: 536, y1: 610 },
    { k: 'posts', xs: [2828, 2992], y0: 736, y1: 800 },
    { k: 'posts', xs: [790, 990], y0: 844, y1: 1000 },
    { k: 'posts', xs: [1240], y0: 714, y1: 1004 },
    { k: 'ruinPillars', x0: 408, x1: 524, top: 846 },
    { k: 'ladder', x: 780, y0: 840, y1: 1000 },
    { k: 'ladder', x: 1196, y0: 712, y1: 1000 },
    { k: 'bridgeRopes', x0: 1250, x1: 1450, y: 700 },
    { k: 'bridgeRopes', x0: 2400, x1: 2620, y: 1060 },
    { k: 'posts', xs: [2408, 2612], y0: 1072, y1: 1150 },
    { k: 'abyss', x0: 1252, x1: 1448, y0: 1000, y1: 1700 },
    { k: 'danger', x: 1215, probe: 950 },
    { k: 'danger', x: 1500, probe: 650 },
    { k: 'waterfall', x0: 2296, x1: 2372, y0: 694, y1: 1150 },
    { k: 'water', x0: 2330, x1: 2690, y: 1112, h: 38 },
    { k: 'timbers', x0: 720, x1: 1240, y0: 1200, y1: 1320, inside: true },
    { k: 'timbers', x0: 1470, x1: 2110, y0: 1200, y1: 1320, inside: true },
    { k: 'jharokha', x0: 1588, x1: 1646, y0: 480, y1: 544, side: -1 },
    { k: 'jharokha', x0: 2134, x1: 2192, y0: 480, y1: 544, side: 1 },
    { k: 'arcade', x0: 1600, x1: 2180, top: 580, y: 694, n: 6 },
    { k: 'flag', x: 1890, y: 350, h: 70 },
    { k: 'flag', x: 191, y: 462, h: 50 },
    { k: 'tree', x: 40, probe: 700, s: 1.1, kind: 'neem' },
    { k: 'tree', x: 640, probe: 900, s: 1.5, kind: 'mango' },
    { k: 'palm', x: 2240, probe: 600 },
    { k: 'palm', x: 1530, probe: 600 },
    { k: 'tree', x: 2760, probe: 1000, s: 1.3, kind: 'mango' },
    { k: 'shrubs', x0: 0, x1: 3000 },
    { k: 'torch', x: 470, y: 900 }, { k: 'torch', x: 850, y: 1250 }, { k: 'torch', x: 1150, y: 1250 },
    { k: 'torch', x: 1600, y: 1250 }, { k: 'torch', x: 2010, y: 1250 }, { k: 'torch', x: 2260, y: 1090 },
    { k: 'lamp', x: 1090, y: 606 }, { k: 'lamp', x: 1750, y: 582 }, { k: 'lamp', x: 2050, y: 582 },
    { k: 'lamp', x: 1890, y: 472 }, { k: 'lamp', x: 190, y: 650 }, { k: 'lamp', x: 2910, y: 838 },
  ],
};
