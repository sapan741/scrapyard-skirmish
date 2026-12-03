// Hill Fort: a sandstone fort on a rocky Aravalli-style hill.
// Left: low rocky foothills with a stone crag and an old ruined gateway.
// Middle: the fort on the plateau - a gate bastion, a courtyard, a three-floor palace with
// an arcaded hall, balcony windows and two domed roof pavilions, and a tall corner bastion.
// Below: a secret tunnel from the foothills to an underground chamber, a stair shaft up
// into the courtyard, and a second tunnel that ends in the cliff over the ravine.
// Right: a deep ravine (falling in is fatal) crossed by a broken wooden bridge, and a
// rocky outcrop with a cave and a watchtower. Not mirrored.
import { smoothLoop, ground, rect, arch, dome } from './geo.js';

const W = 2600;
const H = 1400;
const B = H + 60;

// rock hill, with the plateau the fort stands on and the cliff down into the ravine
const hill = ground([
  [-40, 1080], [100, 1075], [230, 1060], [330, 1035], [420, 995], [520, 945], [620, 895], [720, 850],
  [820, 810], [900, 776], [960, 762], [1100, 760], [1500, 760], [1900, 760], [2050, 761], [2140, 763],
  [2172, 768], [2180, 800], [2182, 900], [2186, 1040], [2190, 1220], [2194, B],
], B);
const outcrop = smoothLoop([
  [2322, B], [2324, 1200], [2326, 1060], [2328, 940], [2330, 850], [2338, 808], [2372, 805], [2420, 798], [2470, 788],
  [2550, 782], [2660, 790], [2660, B],
]);
// a natural stone crag on the foothills, wider at the top
const crag = smoothLoop([
  [140, 1080], [150, 900], [132, 790], [160, 700], [205, 662], [252, 688], [264, 770], [244, 870],
  [258, 980], [272, 1080],
]);

const SAND = { mat: 'sandstone' };
const shapes = [
  { pts: hill, mat: 'rock' },
  { pts: outcrop, mat: 'rock' },
  { pts: crag, mat: 'rock' },
  // gate bastion (slightly battered walls) with a guard room and an arched gate passage
  { pts: rect(936, 480, 1076, 775), ...SAND, tag: 'bastion1' },
  // three-floor palace
  { pts: rect(1300, 340, 1705, 775), ...SAND, tag: 'palace' },
  // low inner wall in the courtyard, cover
  { pts: rect(1762, 700, 1850, 775), ...SAND },
  // tall corner bastion over the cliff
  { pts: rect(1900, 420, 2046, 775), ...SAND, tag: 'bastion2' },
  // watchtower on the outcrop
  { pts: rect(2440, 520, 2570, 800), ...SAND, tag: 'tower' },

  // ---- spaces cut into the hill and the buildings ----
  { pts: smoothLoop([[268, 1030], [330, 1018], [450, 1038], [600, 1058], [760, 1074], [900, 1084], [1040, 1090], [1112, 1094], [1112, 1212], [1000, 1206], [880, 1200], [740, 1194], [600, 1184], [460, 1168], [340, 1148], [268, 1128]]), carve: true, bg: 'cave' },
  { pts: smoothLoop([[1100, 982], [1300, 972], [1482, 986], [1500, 1100], [1490, 1232], [1300, 1242], [1100, 1232], [1088, 1100]]), carve: true, bg: 'cave', tag: 'chamber' },
  { pts: rect(1165, 740, 1250, 1000), carve: true, bg: 'stairwell' },
  { pts: smoothLoop([[1488, 1090], [1650, 1100], [1800, 1114], [1950, 1128], [2100, 1138], [2204, 1142], [2204, 1262], [2000, 1256], [1850, 1242], [1700, 1226], [1488, 1216]]), carve: true, bg: 'cave' },
  { pts: smoothLoop([[2310, 870], [2360, 884], [2420, 914], [2520, 932], [2562, 980], [2552, 1052], [2440, 1062], [2310, 1060]]), carve: true, bg: 'cave' },
  // a clean vertical cliff face under the bridge's left end (no ledge to get wedged on)
  { pts: rect(2177, 779, 2200, B), carve: true, bg: 'gate' },
  // gate passage through the bastion, guard room and its door to the courtyard
  { pts: arch(936, 1076, 664, 762, 30), carve: true, bg: 'gate' },
  { pts: rect(960, 530, 1050, 626), carve: true, bg: 'room' },
  { pts: rect(1046, 548, 1090, 626), carve: true, bg: 'room' },
  // a small stone landing outside the guard-room door
  { pts: rect(1074, 626, 1124, 640), over: true, mat: 'sandstone' },
  // palace: arcaded hall (open both ends), first floor with balcony windows, top floor, stair shaft
  { pts: rect(1290, 642, 1715, 762), carve: true, bg: 'hall' },
  { pts: rect(1322, 500, 1684, 610), carve: true, bg: 'room' },
  { pts: rect(1290, 516, 1326, 600), carve: true, bg: 'room' },
  { pts: rect(1680, 516, 1716, 600), carve: true, bg: 'room' },
  { pts: rect(1346, 378, 1660, 470), carve: true, bg: 'room' },
  { pts: rect(1598, 378, 1660, 646), carve: true, bg: 'room' },
  // corner bastion room, door to the courtyard and a gun window over the cliff
  { pts: rect(1926, 470, 2020, 580), carve: true, bg: 'room' },
  { pts: rect(1894, 498, 1932, 580), carve: true, bg: 'room' },
  { pts: rect(2014, 508, 2060, 566), carve: true, bg: 'room' },
  // watchtower room, door and window
  { pts: rect(2460, 562, 2550, 700), carve: true, bg: 'room' },
  { pts: rect(2430, 600, 2466, 700), carve: true, bg: 'room' },
  { pts: rect(2544, 592, 2580, 652), carve: true, bg: 'room' },

  // ---- added on top: domed roof pavilions and the ruined gateway's lintel ----
  { pts: dome(1322, 1420, 276, 44, 12), over: true, mat: 'dome' },
  { pts: dome(1586, 1684, 276, 44, 12), over: true, mat: 'dome' },
  { pts: dome(2454, 2556, 456, 40, 12), over: true, mat: 'dome' },
  { pts: rect(540, 700, 722, 730), over: true, mat: 'sandstone' },
];

export default {
  name: 'Hill Fort',
  w: W,
  h: H,
  skyTop: 260,
  sky: ['#9cc3dc', '#efd6aa', '#f6e3c3'],
  theme: { vignette: 0.08, far: '#c9aa98', mid: '#c7a77c' },
  art: { bg: 'assets/maps/fort-bg.webp', fg: 'assets/maps/fort-fg.webp', scale: 1.25, far: 'assets/maps/fort-far.webp', mid: 'assets/maps/fort-mid.webp' },
  ambience: 'fort',
  shapes,
  // the broken bridge over the ravine: two halves with a gap to jump
  planks: [[2150, 765, 80, 12, 'wood'], [2300, 794, 108, 12, 'wood']],
  pits: [[2194, 2322, 880, 'the ravine']],
  spawns: [
    [60, 900], [205, 560], [450, 900], [630, 600], [1000, 380], [1190, 700], [1500, 680], [1500, 480],
    [1500, 360], [1370, 180], [1965, 340], [1300, 1000], [700, 1070], [2505, 650], [2584, 700], [2440, 940],
  ],
  spots: [
    [1635, 180, 'weapon', 'sniper'], [1300, 1000, 'weapon', 'rocket'], [820, 1080, 'weapon', 'shotgun'],
    [2505, 600, 'weapon', 'smg'], [1150, 700, 'weapon', 'assault'], [630, 620, 'weapon', 'flamer'],
    [1005, 560, 'health'], [1850, 1170, 'health'], [100, 900, 'health'], [1440, 480, 'health'],
  ],
  // drawn in the art only (no collision): layer fg is in front of soldiers, bg behind
  decor: [
    { k: 'abyss', x0: 2176, x1: 2340, y0: 880, y1: 1400 },
    { k: 'danger', x: 2110, probe: 700 },
    { k: 'danger', x: 2372, probe: 700 },
    { k: 'merlons', x0: 944, x1: 1070, y: 480 },
    { k: 'merlons', x0: 1906, x1: 2040, y: 420 },
    { k: 'merlons', x0: 1430, x1: 1576, y: 340 },
    { k: 'merlons', x0: 1300, x1: 1316, y: 340 },
    { k: 'merlons', x0: 1690, x1: 1705, y: 340 },
    { k: 'merlons', x0: 2440, x1: 2570, y: 520, skip: [2450, 2560] },
    { k: 'pavilion', x0: 1322, x1: 1420, top: 288, y: 340 },
    { k: 'pavilion', x0: 1586, x1: 1684, top: 288, y: 340 },
    { k: 'pavilion', x0: 2454, x1: 2556, top: 468, y: 520 },
    { k: 'arcade', x0: 1300, x1: 1705, top: 642, y: 762, n: 5 },
    { k: 'jharokha', x0: 1290, x1: 1326, y0: 516, y1: 600, side: -1 },
    { k: 'jharokha', x0: 1680, x1: 1716, y0: 516, y1: 600, side: 1 },
    { k: 'jharokha', x0: 2014, x1: 2060, y0: 508, y1: 566, side: 1 },
    { k: 'gateDoors', x0: 936, x1: 1076, y0: 664, y1: 762 },
    { k: 'ruinPillars', x0: 548, x1: 714, top: 730 },
    { k: 'cannon', x: 1990, y: 420, dir: 1 },
    { k: 'cannon', x: 1010, y: 480, dir: -1 },
    { k: 'flag', x: 1925, y: 420, h: 110 },
    { k: 'flag', x: 2556, y: 456, h: 70 },
    { k: 'bridgeRopes', x0: 2150, x1: 2230, y: 765 },
    { k: 'bridgeRopes', x0: 2300, x1: 2408, y: 794 },
    { k: 'torch', x: 600, y: 1100 },
    { k: 'torch', x: 1010, y: 1130 },
    { k: 'torch', x: 1300, y: 1040 },
    { k: 'torch', x: 1760, y: 1160 },
    { k: 'torch', x: 2440, y: 980 },
    { k: 'lamp', x: 1500, y: 646 },
    { k: 'lamp', x: 1450, y: 504 },
    { k: 'tree', x: 380, probe: 900, s: 1 },
    { k: 'tree', x: 2610, probe: 700, s: 0.8 },
    { k: 'shrubs', x0: 0, x1: 900 },
    { k: 'shrubs', x0: 2330, x1: 2600 },
  ],
};
