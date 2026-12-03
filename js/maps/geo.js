// Shape helpers for the hand-made maps. Every map file builds its collision from these
// and tools/maps/map-art.mjs paints the same shapes, so what looks solid is solid.
// Natural ground is drawn with smooth curves; buildings keep straight edges.

// Closed Catmull-Rom curve through control points, sampled every `step` px.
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
      out.push([r1(f(p0[0], p1[0], p2[0], p3[0])), r1(f(p0[1], p1[1], p2[1], p3[1]))]);
    }
  }
  return out;
}

// Open curve through points (for a ground line), sampled every `step` px.
export function smoothLine(ctrl, step = 8) {
  const ext = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]];
  const out = [];
  for (let i = 1; i < ext.length - 2; i++) {
    const [p0, p1, p2, p3] = [ext[i - 1], ext[i], ext[i + 1], ext[i + 2]];
    const k = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([r1(f(p0[0], p1[0], p2[0], p3[0])), r1(f(p0[1], p1[1], p2[1], p3[1]))]);
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
}

const r1 = (v) => Math.round(v * 10) / 10;

// Ground: a smooth surface line closed down past the bottom of the map.
export function ground(line, bottom, step = 8) {
  const pts = smoothLine(line, step);
  return [[pts[0][0], bottom], ...pts, [pts[pts.length - 1][0], bottom]];
}

export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// A doorway or gallery opening: straight sides with a round arch on top.
// The arch rises `rise` px above yTop at the centre.
export function arch(x0, x1, yTop, yBot, rise = (x1 - x0) * 0.35) {
  const pts = [[x0, yBot], [x0, yTop]];
  const cx = (x0 + x1) / 2;
  const hw = (x1 - x0) / 2;
  for (let i = 1; i < 16; i++) {
    const a = Math.PI - (i / 16) * Math.PI;
    pts.push([r1(cx + Math.cos(a) * hw), r1(yTop - Math.sin(a) * rise)]);
  }
  pts.push([x1, yTop], [x1, yBot]);
  return pts;
}

// A dome sitting on a flat base (chhatri canopy, haystack): base from x0 to x1 at baseY.
export function dome(x0, x1, baseY, h, thick = 0) {
  const pts = [];
  const cx = (x0 + x1) / 2;
  const hw = (x1 - x0) / 2;
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI - (i / 20) * Math.PI;
    // a slightly pointed onion profile
    const s = Math.sin(a);
    pts.push([r1(cx + Math.cos(a) * hw), r1(baseY - Math.pow(s, 0.85) * h)]);
  }
  if (thick) pts.push([x1, baseY + thick], [x0, baseY + thick]);
  return pts;
}

// A thick curved band along a path (tree limbs, ropes): offset both sides by half width.
export function band(path, width, taper = 0) {
  const n = path.length;
  const left = [];
  const right = [];
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const w = (width / 2) * (1 - (taper * i) / (n - 1));
    left.push([r1(path[i][0] - (dy / l) * w), r1(path[i][1] + (dx / l) * w)]);
    right.push([r1(path[i][0] + (dy / l) * w), r1(path[i][1] - (dx / l) * w)]);
  }
  return [...left, ...right.reverse()];
}

export function bbox(pts) {
  let a = Infinity;
  let b = Infinity;
  let c = -Infinity;
  let d = -Infinity;
  for (const [x, y] of pts) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; }
  return [a, b, c, d];
}
