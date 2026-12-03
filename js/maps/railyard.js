// Rail Yard: a small-town railway station.
// Left: a deep drain gully at the edge (falling in is fatal), the road, and the two-floor
// station building with its clock tower. Then the platform under a tin canopy, and a
// stopped train - three coaches you can run through, stand on or run under, and a diesel
// engine. A long foot overbridge, with two gaps where it is under repair, crosses high
// above the train. Below: a subway from the platform to the yard, with a middle exit
// through an inspection pit under the train. Right: the yard with an overhead water tank
// and a signal cabin on a brick base. Not mirrored.
import { ground, rect, band, smoothLine } from './geo.js';

const W = 3200;
const H = 1200;
const B = H + 60;

const COACH = 380;
const coachX = [1200, 1600, 2000];

const shapes = [
  { pts: ground([[110, 1000], [1200, 1000], [3240, 1000]], B, 80), mat: 'ballast' },
  // road on the left, raised to platform height
  { pts: rect(110, 920, 760, B), mat: 'road' },
  // station building
  { pts: rect(150, 600, 700, 926), mat: 'station', tag: 'station' },
  { pts: rect(360, 470, 470, 606), mat: 'station', tag: 'clocktower' },
  { pts: rect(170, 790, 680, 918), carve: true, bg: 'hall' },
  { pts: rect(140, 806, 176, 918), carve: true, bg: 'hall' },
  { pts: rect(674, 806, 712, 918), carve: true, bg: 'hall' },
  { pts: rect(200, 664, 650, 760), carve: true, bg: 'office' },
  { pts: rect(140, 680, 206, 744), carve: true, bg: 'office' },
  { pts: rect(644, 680, 712, 744), carve: true, bg: 'office' },
  { pts: rect(600, 664, 650, 800), carve: true, bg: 'office' },
  // platform
  { pts: rect(700, 920, 1180, 1004), mat: 'platform', tag: 'platform' },
  // coaches: body on the rails, a corridor through all of them, roof to walk on
  ...coachX.map((x) => ({ pts: rect(x, 846, x + COACH, 950), over: true, mat: 'coach', tag: 'coach' })),
  // floor plates across the gaps between coaches
  ...coachX.map((x) => ({ pts: rect(x + COACH - 6, 938, x + COACH + 26, 950), over: true, mat: 'steel' })),
  // diesel engine: long hood and a cab at the far end
  { pts: [[2400, 950], [2400, 860], [2556, 860], [2556, 818], [2640, 818], [2640, 950]], over: true, mat: 'loco', tag: 'loco' },
  // signal cabin on its brick base, and the water tank on its tower
  { pts: rect(3040, 830, 3180, 1004), mat: 'brick' },
  { pts: rect(3030, 700, 3190, 836), mat: 'cabin', tag: 'cabin' },
  { pts: rect(2850, 540, 3010, 670), over: true, mat: 'concrete', tag: 'watertank' },
  // overbridge stairs (thin, steep) at both ends
  { pts: band(smoothLine([[920, 920], [1176, 650]]), 16), over: true, mat: 'steel' },
  { pts: band(smoothLine([[2700, 650], [2960, 998]]), 16), over: true, mat: 'steel' },
];

// spaces cut out after the solids and the train (they need to cut the 'over' coaches too)
const cuts = [
  // subway: stairs down from the platform and up into the yard, inspection pit in the middle
  { pts: rect(760, 914, 830, 1100), bg: 'subway' },
  { pts: rect(760, 1062, 2862, 1172), bg: 'subway' },
  { pts: rect(2792, 994, 2862, 1100), bg: 'subway' },
  { pts: rect(1624, 996, 1704, 1070), bg: 'subway' },
  // signal cabin room and door
  { pts: rect(3046, 716, 3174, 822), bg: 'office' },
  { pts: rect(3020, 736, 3050, 822), bg: 'office' },
];
// corridor through the train (coach interiors and the gangways between them, and the cab)
const trainCuts = [
  ...coachX.map((x) => ({ pts: rect(x + 14, 860, x + COACH - 14, 938), bg: 'coach' })),
  ...coachX.map((x) => ({ pts: rect(x + COACH - 20, 872, x + COACH + 34, 938), bg: 'gangway' })),
  { pts: rect(1186, 872, 1218, 938), bg: 'gangway' },
  { pts: rect(2564, 834, 2630, 938), bg: 'coach' },
  { pts: rect(2408, 872, 2570, 938), bg: 'coach' },
];

export default {
  name: 'Rail Yard',
  w: W,
  h: H,
  skyTop: 380,
  sky: ['#9cc4de', '#e6dcc4', '#f2e8d4'],
  theme: { vignette: 0.06, far: '#bfc2c2', mid: '#a9b59c' },
  art: { bg: 'assets/maps/railyard-bg.webp', fg: 'assets/maps/railyard-fg.webp', scale: 1.25, far: 'assets/maps/railyard-far.webp', mid: 'assets/maps/railyard-mid.webp' },
  ambience: 'rail',
  shapes: [...shapes, ...cuts.map((c) => ({ ...c, carve: true, late: true })), ...trainCuts.map((c) => ({ ...c, carve: true, late: true }))],
  // canopy over the platform, the overbridge deck and the catwalk under the water tank
  // the overbridge deck has two gaps where it is under repair, so you can fly up through it
  planks: [[700, 760, 260, 14, 'tin'], [1170, 640, 400, 16, 'steel'], [1700, 640, 420, 16, 'steel'], [2250, 640, 476, 16, 'steel'], [2830, 670, 200, 10, 'steel']],
  pits: [[0, 110, 960, 'the drain']],
  spawns: [
    [124, 880], [250, 880], [420, 880], [420, 740], [420, 400], [900, 880], [900, 700], [1300, 900],
    [1700, 900], [2100, 900], [1500, 800], [1900, 560], [2500, 800], [2600, 900], [2900, 900], [3100, 760], [1200, 1150], [2300, 1150],
  ],
  spots: [
    [2930, 480, 'weapon', 'sniper'], [1800, 1150, 'weapon', 'rocket'], [1400, 900, 'weapon', 'shotgun'],
    [2200, 560, 'weapon', 'smg'], [420, 880, 'weapon', 'assault'], [2596, 900, 'weapon', 'flamer'],
    [420, 740, 'health'], [1000, 880, 'health'], [3110, 800, 'health'], [2500, 1150, 'health'],
  ],
  decor: [
    { k: 'abyss', x0: 0, x1: 110, y0: 940, y1: 1200 },
    { k: 'danger', x: 126, probe: 880 },
    { k: 'rails', x0: 1100, x1: 3240, y: 1000 },
    { k: 'bogies', xs: coachX.map((x) => [x, x + COACH]).concat([[2400, 2640]]), y: 950 },
    { k: 'coachDress', xs: coachX, len: COACH, y0: 846, y1: 950 },
    { k: 'locoDress', x0: 2400, x1: 2640 },
    { k: 'canopy', x0: 700, x1: 960, y: 760, floor: 920 },
    { k: 'fob', x0: 1170, x1: 2726, y: 640, gaps: [[1570, 1700], [2120, 2250]] },
    { k: 'stationDress', x0: 150, x1: 700, y0: 600, y1: 926 },
    { k: 'clock', x: 415, y: 530 },
    { k: 'nameBoard', x: 262, y: 652, text: 'NAYAGAON', wall: true },
    { k: 'chaiStall', x: 866, y: 920 },
    { k: 'platformEdge', x0: 700, x1: 1180, y: 920 },
    { k: 'tankTower', x0: 2850, x1: 3010, y: 670, ground: 1000 },
    { k: 'cabinDress', x0: 3030, x1: 3190, y0: 700, y1: 836 },
    { k: 'signal', x: 2760, y: 1000 },
    { k: 'ohe', xs: [1140, 1560, 1980, 2400], y: 1000, wire: 790 },
    { k: 'water', x0: 0, x1: 110, y: 1150, murky: true },
    { k: 'lamp', x: 420, y: 668 }, { k: 'lamp', x: 420, y: 794 },
    { k: 'tubelight', x: 1200, y: 1066 }, { k: 'tubelight', x: 1800, y: 1066 }, { k: 'tubelight', x: 2400, y: 1066 },
    { k: 'tree', x: 3150, probe: 600, s: 0.8, kind: 'neem', layer: 'bg' },
  ],
};
