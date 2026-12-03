// Stepwell: a huge old stepwell cut deep into dry ground.
// Left: terraces with stair ramps zig-zag down the well wall, and a covered stair
// entrance under a small domed pavilion that leads to a long passage coming out on a
// landing just above the water. Right: a five-floor stone gallery tower facing the well,
// with an inner stair shaft, reached from the ground through a service shaft.
// At the bottom: deep water - falling in is fatal. Ground level: a pavilion, a neem tree
// and a rest house. Not mirrored.
import { smoothLoop, ground, rect, dome } from './geo.js';

const W = 2400;
const H = 1500;
const B = H + 60;

// ground with the well cut out of it; the left wall steps down in terraces and ramps
const well = [
  [560, 410], [560, 420], [650, 560], [722, 560], [802, 700], [866, 700], [936, 840], [990, 840],
  [990, 1250], [1004, 1250], [1004, B + 40], [1400, B + 40], [1400, 410],
];

const STONE = { mat: 'stone' };
// cut-stone facing along the stepped wall (inside the ground, so it changes only the look)
const TIERS = [[560, 420], [650, 560], [722, 560], [802, 700], [866, 700], [936, 840], [990, 840], [990, 1252]];
const facing = [...TIERS, ...TIERS.slice().reverse().map(([x, y]) => [x - 56, y + (y === 420 ? 0 : 20)])];
const shapes = [
  { pts: ground([[-40, 420], [600, 420], [1400, 420], [2440, 420]], B, 40), mat: 'earth' },
  { pts: facing, ...STONE },
  { pts: well, carve: true, bg: 'well', tag: 'well' },
  // the gallery tower: floors open towards the well, back wall on the right
  { pts: rect(1400, 420, 1842, B), ...STONE, tag: 'galleries' },
  { pts: rect(1392, 440, 1780, 590), carve: true, bg: 'gallery' },
  { pts: rect(1392, 630, 1780, 780), carve: true, bg: 'gallery' },
  { pts: rect(1392, 820, 1780, 970), carve: true, bg: 'gallery' },
  { pts: rect(1392, 1010, 1780, 1160), carve: true, bg: 'gallery' },
  { pts: rect(1392, 1200, 1780, 1350), carve: true, bg: 'gallery' },
  { pts: rect(1718, 440, 1780, 1350), carve: true, bg: 'stairwell' },
  // service shaft from the ground down to the fourth floor
  { pts: rect(1900, 380, 1978, 1100), carve: true, bg: 'stairwell' },
  { pts: rect(1776, 1010, 1978, 1160), carve: true, bg: 'cave' },
  // covered stair entrance on the left and the long passage to the landing over the water
  { pts: rect(170, 380, 258, 1150), carve: true, bg: 'stairwell' },
  { pts: smoothLoop([[170, 1130], [400, 1120], [650, 1124], [860, 1132], [1000, 1134], [1000, 1250], [860, 1252], [650, 1250], [400, 1252], [170, 1250]]), carve: true, bg: 'cave' },
  // low parapets at the well edge
  { pts: rect(500, 386, 560, 420), ...STONE },
  { pts: rect(1400, 386, 1448, 420), ...STONE },
  // the rest house on the right: through hall, upper room with a balcony window
  { pts: rect(2060, 150, 2362, 425), mat: 'plaster', tag: 'resthouse' },
  { pts: rect(2050, 300, 2372, 418), carve: true, bg: 'hall' },
  { pts: rect(2090, 186, 2332, 276), carve: true, bg: 'room' },
  { pts: rect(2050, 196, 2096, 264), carve: true, bg: 'room' },
  { pts: rect(2270, 186, 2332, 306), carve: true, bg: 'room' },
  // domed pavilions: over the stair entrance and on the rest house roof
  { pts: dome(140, 290, 318, 46, 12), over: true, mat: 'dome' },
  { pts: dome(2162, 2262, 92, 38, 12), over: true, mat: 'dome' },
  // a stone pulpit ledge sticking out of the left wall high over the water
  { pts: [[990, 980], [1062, 980], [1052, 1000], [990, 1004]], over: true, ...STONE },
];

export default {
  name: 'Stepwell',
  w: W,
  h: H,
  skyTop: 150,
  sky: ['#a9c9db', '#f1d9b0', '#f6e6c8'],
  theme: { vignette: 0.1, far: '#d4bc9f', mid: '#d2b487' },
  art: { bg: 'assets/maps/stepwell-bg.webp', fg: 'assets/maps/stepwell-fg.webp', scale: 1.25, far: 'assets/maps/stepwell-far.webp', mid: 'assets/maps/stepwell-mid.webp' },
  ambience: 'stepwell',
  shapes,
  planks: [],
  pits: [[1004, 1400, 1360, 'the stepwell']],
  water: [1004, 1400, 1372],
  spawns: [
    [60, 300], [380, 300], [640, 500], [760, 640], [900, 780], [1600, 400], [1600, 560], [1600, 750],
    [1600, 940], [1600, 1130], [1600, 1320], [2000, 300], [2200, 380], [2200, 260], [2320, 300], [600, 1200], [950, 1200],
  ],
  spots: [
    [2212, 40, 'weapon', 'sniper'], [1590, 1320, 'weapon', 'rocket'], [700, 520, 'weapon', 'shotgun'],
    [1560, 940, 'weapon', 'smg'], [300, 300, 'weapon', 'assault'], [500, 1200, 'weapon', 'flamer'],
    [1640, 560, 'health'], [1840, 1130, 'health'], [2150, 380, 'health'], [880, 780, 'health'],
  ],
  decor: [
    { k: 'danger', x: 952, probe: 1200, text: 'DEEP WATER' },
    { k: 'danger', x: 486, probe: 300, text: 'DEEP WELL' },
    { k: 'pavilion', x0: 140, x1: 290, top: 330, y: 420 },
    { k: 'pavilion', x0: 2162, x1: 2262, top: 104, y: 150 },
    { k: 'galleryFront', x0: 1400, x1: 1448, floors: [[440, 590], [630, 780], [820, 970], [1010, 1160], [1200, 1350]] },
    { k: 'jharokha', x0: 2050, x1: 2096, y0: 196, y1: 264, side: -1 },
    { k: 'arcade', x0: 2060, x1: 2362, top: 300, y: 418, n: 4 },
    { k: 'merlons', x0: 2060, x1: 2362, y: 150, skip: [2150, 2275] },
    { k: 'water', x0: 1004, x1: 1400, y: 1372 },
    { k: 'pulley', x: 1360, y: 420 },
    { k: 'neem', x: 380, probe: 300, s: 1 },
    { k: 'tree', x: 1700, probe: 300, s: 0.85 },
    { k: 'torch', x: 420, y: 1160 },
    { k: 'torch', x: 820, y: 1166 },
    { k: 'torch', x: 1880, y: 1040 },
    { k: 'lamp', x: 1560, y: 444 }, { k: 'lamp', x: 1560, y: 634 }, { k: 'lamp', x: 1560, y: 824 },
    { k: 'lamp', x: 1560, y: 1014 }, { k: 'lamp', x: 1560, y: 1204 },
    { k: 'pots', x: 2120, probe: 300 },
    { k: 'shrubs', x0: 0, x1: 500 },
    { k: 'shrubs', x0: 1850, x1: 2400 },
  ],
};
