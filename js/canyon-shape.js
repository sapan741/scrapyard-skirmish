// Scrap Canyon geometry, shared by the game (collision) and tools/maps/canyon-art.mjs
// (the painted art), so what looks solid is exactly what is solid.
// Every shape is a closed loop of control points turned into a smooth curve.
// The layout is deliberately not mirrored: the left side is a high cliff with a long
// sloping tunnel, the right side is lower with a cave that opens onto the surface.

export const CW = 1400;
export const CH = 1000;

// Closed Catmull-Rom curve through the control points, sampled every `step` px.
export function smoothLoop(ctrl, step = 8) {
  const n = ctrl.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p0 = ctrl[(i - 1 + n) % n];
    const p1 = ctrl[i];
    const p2 = ctrl[(i + 1) % n];
    const p3 = ctrl[(i + 2) % n];
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const k = Math.max(2, Math.ceil(len / step));
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([Math.round(f(p0[0], p1[0], p2[0], p3[0]) * 10) / 10, Math.round(f(p0[1], p1[1], p2[1], p3[1]) * 10) / 10]);
    }
  }
  return out;
}

// The rock body: everything below the surface line.
export const BODY = [
  [-40, 296], [80, 286], [190, 294], [300, 316], [400, 344], [480, 360], [560, 370],
  [700, 378], [840, 384], [940, 378], [1040, 364], [1140, 356], [1240, 338], [1330, 318],
  [1440, 306], [1440, 1040], [-40, 1040],
];

// Open space cut into the rock.
export const HOLES = {
  // the big cavern in the middle, with a crater mouth up to the sky
  cavern: [
    [600, 300], [690, 292], [790, 302], [810, 360], [834, 420], [902, 470], [932, 560], [938, 660],
    [918, 760], [932, 840], [902, 906], [800, 926], [690, 930], [580, 920], [506, 890], [490, 800],
    [520, 720], [500, 620], [514, 520], [556, 452], [584, 380],
  ],
  // left: a long tunnel sloping down from the shaft into the cavern
  leftTunnel: [
    [168, 432], [290, 440], [400, 462], [520, 494], [572, 500], [572, 618], [470, 590], [380, 574],
    [280, 560], [168, 552],
  ],
  // left: a winding shaft from the cliff top to the bottom tunnel
  leftShaft: [
    [132, 250], [228, 254], [242, 330], [230, 430], [244, 560], [232, 700], [246, 800], [228, 900],
    [140, 902], [126, 800], [138, 680], [124, 560], [136, 430], [124, 330],
  ],
  // left: the bottom tunnel
  leftLow: [[132, 780], [262, 786], [384, 796], [530, 806], [530, 914], [400, 904], [268, 904], [132, 900]],
  // right: a cave that slopes up and opens onto the surface, joined to the cavern
  rightCave: [
    [900, 452], [1000, 432], [1090, 420], [1170, 398], [1232, 336], [1302, 290], [1338, 356],
    [1272, 442], [1200, 502], [1100, 522], [1000, 516], [900, 516],
  ],
  // right: a middle tunnel at its own height (not mirrored from the left)
  rightMid: [
    [898, 592], [1040, 600], [1160, 590], [1280, 578], [1336, 584], [1336, 694], [1270, 692],
    [1150, 710], [1030, 712], [898, 704],
  ],
  // right: a short shaft from the middle tunnel to the bottom one
  rightShaft: [[1172, 680], [1268, 680], [1280, 760], [1268, 842], [1180, 846], [1166, 760]],
  // a deep pit in the cavern floor that drops out of the bottom of the map
  pit: [[640, 870], [700, 880], [752, 872], [760, 960], [770, 1080], [632, 1080], [628, 960]],
  // right: the bottom tunnel
  rightLow: [[916, 800], [1050, 792], [1180, 800], [1300, 818], [1300, 926], [1180, 916], [1050, 914], [916, 912]],
};

// Columns that are open below the bottom of the map (the pit): [x0, x1, top of the drop].
export const PITS = [[634, 766, 900]];

// Solid rock islands: floating in the sky for air fights, and one ledge in the cavern.
export const ISLANDS = {
  skyLeft: [[168, 214], [240, 196], [330, 204], [348, 228], [292, 252], [210, 254], [164, 240]],
  skyMid: [[618, 150], [700, 132], [790, 146], [802, 172], [722, 192], [640, 188]],
  skyRight: [[1008, 240], [1100, 224], [1182, 238], [1172, 264], [1090, 280], [1018, 272]],
  cavernLedge: [[636, 662], [700, 648], [772, 660], [784, 690], [712, 708], [644, 698]],
};

// Sampled polygons, ready for the collision mask and the art.
export const SHAPES = {
  body: smoothLoop(BODY),
  holes: Object.fromEntries(Object.entries(HOLES).map(([k, v]) => [k, smoothLoop(v)])),
  islands: Object.fromEntries(Object.entries(ISLANDS).map(([k, v]) => [k, smoothLoop(v)])),
};
