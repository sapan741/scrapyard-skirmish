// Procedural art: textures, glow sprites and pre-rendered backdrops.
// Everything is generated once and cached, so per-frame drawing stays cheap.

let canvasFactory = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
export function setCanvasFactory(f) { canvasFactory = f; }

function makeCanvas(w, h) {
  const c = canvasFactory(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  return { c, g: c.getContext('2d') };
}

// Deterministic RNG so maps always look the same.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- glow / soft sprites ----------
const spriteCache = new Map();

export function glowSprite(rgb) {
  const key = 'glow' + rgb;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const { c, g } = makeCanvas(64, 64);
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${rgb},1)`);
  gr.addColorStop(0.25, `rgba(${rgb},0.55)`);
  gr.addColorStop(0.6, `rgba(${rgb},0.12)`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  spriteCache.set(key, c);
  return c;
}

export function softSprite(rgb, key) {
  const k = 'soft' + key;
  if (spriteCache.has(k)) return spriteCache.get(k);
  const { c, g } = makeCanvas(64, 64);
  const r = rng(key.length * 97 + 13);
  for (let i = 0; i < 7; i++) {
    const x = 32 + (r() - 0.5) * 18;
    const y = 32 + (r() - 0.5) * 18;
    const rad = 14 + r() * 14;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${rgb},0.35)`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  }
  spriteCache.set(k, c);
  return c;
}

export function scorchSprite() {
  if (spriteCache.has('scorch')) return spriteCache.get('scorch');
  const { c, g } = makeCanvas(64, 64);
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(8,6,6,0.6)');
  gr.addColorStop(0.45, 'rgba(20,14,12,0.3)');
  gr.addColorStop(1, 'rgba(20,14,12,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  spriteCache.set('scorch', c);
  return c;
}

// ---------- tiling textures ----------
const patCache = new Map();

function noise(g, w, h, count, r, light, dark) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = r() < 0.5 ? light : dark;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1);
  }
}

function rivet(g, x, y, rad = 2.2) {
  g.fillStyle = 'rgba(0,0,0,0.45)';
  g.beginPath();
  g.arc(x + 0.6, y + 0.8, rad, 0, Math.PI * 2);
  g.fill();
  const gr = g.createRadialGradient(x - 0.8, y - 0.8, 0, x, y, rad);
  gr.addColorStop(0, '#c3ccd6');
  gr.addColorStop(1, '#5a636e');
  g.fillStyle = gr;
  g.beginPath();
  g.arc(x, y, rad, 0, Math.PI * 2);
  g.fill();
}

export function metalPattern(ctx) {
  if (patCache.has('metal')) return patCache.get('metal');
  const S = 128;
  const { c, g } = makeCanvas(S, S);
  const r = rng(11);
  const base = g.createLinearGradient(0, 0, S, S);
  base.addColorStop(0, '#6c7885');
  base.addColorStop(1, '#535e6a');
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);
  // panel variation
  for (const [px, py, pw, ph] of [[0, 0, 64, 64], [64, 0, 64, 64], [0, 64, 64, 64], [64, 64, 64, 64]]) {
    g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.02 + r() * 0.05})`;
    g.fillRect(px, py, pw, ph);
  }
  noise(g, S, S, 900, r, 'rgba(255,255,255,0.05)', 'rgba(0,0,0,0.12)');
  // brushed streaks
  g.strokeStyle = 'rgba(255,255,255,0.04)';
  for (let i = 0; i < 40; i++) {
    const y = r() * S;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(r() * S, y);
    g.lineTo(r() * S, y + (r() - 0.5) * 2);
    g.stroke();
  }
  // seams
  for (const v of [0, 64]) {
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.fillRect(v, 0, 1.5, S);
    g.fillRect(0, v, S, 1.5);
    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.fillRect(v + 1.5, 0, 1, S);
    g.fillRect(0, v + 1.5, S, 1);
  }
  for (const x of [6, 58, 70, 122]) for (const y of [6, 58, 70, 122]) rivet(g, x, y, 1.8);
  // rust blotches
  for (let i = 0; i < 6; i++) {
    const x = r() * S;
    const y = r() * S;
    const rad = 4 + r() * 10;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, 'rgba(140,72,34,0.35)');
    gr.addColorStop(1, 'rgba(140,72,34,0)');
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const p = ctx.createPattern(c, 'repeat');
  patCache.set('metal', p);
  return p;
}

export function cratePattern(ctx) {
  if (patCache.has('crate')) return patCache.get('crate');
  const S = 64;
  const { c, g } = makeCanvas(S, S);
  const r = rng(23);
  g.fillStyle = '#6a4c2f';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4; i++) {
    const x = i * 16;
    g.fillStyle = `rgba(${r() < 0.5 ? '255,220,170' : '30,15,5'},${0.04 + r() * 0.08})`;
    g.fillRect(x, 0, 16, S);
    g.strokeStyle = 'rgba(40,24,10,0.35)';
    g.lineWidth = 1;
    for (let k = 0; k < 4; k++) {
      const gx = x + 2 + r() * 12;
      g.beginPath();
      g.moveTo(gx, 0);
      g.bezierCurveTo(gx + 2, S * 0.3, gx - 2, S * 0.6, gx + 1, S);
      g.stroke();
    }
    g.fillStyle = 'rgba(20,10,4,0.55)';
    g.fillRect(x, 0, 1.5, S);
    g.fillStyle = 'rgba(255,220,170,0.12)';
    g.fillRect(x + 1.5, 0, 1, S);
  }
  noise(g, S, S, 300, r, 'rgba(255,230,190,0.06)', 'rgba(0,0,0,0.12)');
  const p = ctx.createPattern(c, 'repeat');
  patCache.set('crate', p);
  return p;
}

export function sandbagPattern(ctx) {
  if (patCache.has('sand')) return patCache.get('sand');
  const { c, g } = makeCanvas(40, 20);
  g.fillStyle = '#5a4d32';
  g.fillRect(0, 0, 40, 20);
  const bag = (x, y) => {
    const gr = g.createLinearGradient(0, y, 0, y + 10);
    gr.addColorStop(0, '#b3a271');
    gr.addColorStop(1, '#7d6e46');
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(x + 10, y + 5, 9.5, 4.6, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(40,30,15,0.5)';
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = 'rgba(60,45,20,0.45)';
    g.fillRect(x + 9, y + 1, 1, 8);
  };
  bag(0, 0); bag(20, 0); bag(-10, 10); bag(10, 10); bag(30, 10);
  const p = ctx.createPattern(c, 'repeat');
  patCache.set('sand', p);
  return p;
}

export function hazardPattern(ctx) {
  if (patCache.has('hazard')) return patCache.get('hazard');
  const { c, g } = makeCanvas(24, 8);
  g.fillStyle = '#1c1c1c';
  g.fillRect(0, 0, 24, 8);
  g.fillStyle = '#e8b830';
  for (let x = -12; x < 36; x += 12) {
    g.beginPath();
    g.moveTo(x, 8);
    g.lineTo(x + 6, 8);
    g.lineTo(x + 14, 0);
    g.lineTo(x + 8, 0);
    g.closePath();
    g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.15)';
  g.fillRect(0, 0, 24, 1);
  const p = ctx.createPattern(c, 'repeat');
  patCache.set('hazard', p);
  return p;
}

export function trussPattern(ctx) {
  if (patCache.has('truss')) return patCache.get('truss');
  const W = 260;
  const H = 300;
  const { c, g } = makeCanvas(W, H);
  const col = (a) => `rgba(150,165,180,${a})`;
  // vertical girder
  const gv = g.createLinearGradient(0, 0, 16, 0);
  gv.addColorStop(0, col(0.05));
  gv.addColorStop(0.5, col(0.13));
  gv.addColorStop(1, col(0.04));
  g.fillStyle = gv;
  g.fillRect(0, 0, 16, H);
  // horizontal beam
  const gh = g.createLinearGradient(0, 0, 0, 10);
  gh.addColorStop(0, col(0.12));
  gh.addColorStop(1, col(0.03));
  g.fillStyle = gh;
  g.fillRect(0, 0, W, 10);
  // cross bracing
  g.strokeStyle = col(0.06);
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(16, 10);
  g.lineTo(W, H);
  g.moveTo(W, 10);
  g.lineTo(16, H);
  g.stroke();
  // bolts
  g.fillStyle = col(0.18);
  for (let y = 18; y < H; y += 40) g.fillRect(6, y, 4, 4);
  const p = ctx.createPattern(c, 'repeat');
  patCache.set('truss', p);
  return p;
}

// ---------- backdrops ----------
// Half-resolution canvases, drawn scaled up: soft enough for distance, light on memory.
export const RES = 1;
// The misty scrapyard backdrop is soft by design, so it renders at half resolution.
const HAZE_RES = 0.5;

function heapOutline(r, x0, x1, base, amp, step) {
  // Layered sine waves give rolling heaps instead of saw-tooth spikes.
  const p1 = r() * 6;
  const p2 = r() * 6;
  const p3 = r() * 6;
  const pts = [];
  for (let x = x0; x <= x1; x += step * 0.3) {
    const h = amp * (0.55 + 0.25 * Math.sin(x * 0.004 + p1) + 0.14 * Math.sin(x * 0.011 + p2) + 0.06 * Math.sin(x * 0.037 + p3));
    pts.push([x, base - h + (r() - 0.5) * 5]);
  }
  return pts;
}

function drawCar(g, x, y, s, ang, color) {
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  g.scale(s, s);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(-40, 0);
  g.lineTo(-38, -14);
  g.lineTo(-20, -16);
  g.lineTo(-10, -30);
  g.lineTo(18, -30);
  g.lineTo(28, -16);
  g.lineTo(40, -14);
  g.lineTo(42, 0);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.05)';
  g.fillRect(-8, -27, 24, 9);
  g.fillStyle = color;
  g.beginPath();
  g.arc(-24, 0, 9, 0, Math.PI * 2);
  g.arc(26, 0, 9, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function drawTire(g, x, y, rad, color) {
  g.strokeStyle = color;
  g.lineWidth = rad * 0.55;
  g.beginPath();
  g.arc(x, y, rad, 0, Math.PI * 2);
  g.stroke();
}

function drawCrane(g, x, base, h, color, r) {
  g.fillStyle = color;
  g.fillRect(x, base - h, 10, h);
  g.strokeStyle = color;
  g.lineWidth = 2;
  for (let y = base - h; y < base; y += 18) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 10, y + 18);
    g.stroke();
  }
  const jib = 120 + r() * 140;
  const dir = r() < 0.5 ? -1 : 1;
  g.fillRect(x - (dir < 0 ? jib : 0), base - h, jib + 10, 7);
  g.fillRect(x - 6, base - h - 16, 22, 16);
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(x + 5 + dir * jib * 0.8, base - h + 7);
  g.lineTo(x + 5 + dir * jib * 0.8, base - h + 70 + r() * 80);
  g.stroke();
  g.fillRect(x + dir * jib * 0.8 - 5, base - h + 70, 20, 10);
}

function drawShed(g, x, base, w, h, color, rim) {
  // corrugated shed with a pitched roof and a dark doorway
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, base);
  g.lineTo(x, base - h);
  g.lineTo(x + w * 0.5, base - h - w * 0.18);
  g.lineTo(x + w, base - h);
  g.lineTo(x + w, base);
  g.closePath();
  g.fill();
  g.fillStyle = rim;
  for (let k = x + 6; k < x + w - 4; k += 8) g.fillRect(k, base - h + 4, 2, h - 4);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(x + w * 0.35, base - h * 0.62, w * 0.3, h * 0.62);
}

function drawGear(g, x, y, rad, color, teeth = 10) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 ? rad : rad * 1.18;
    const a2 = a + Math.PI / (teeth * 2);
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    g.lineTo(x + Math.cos(a2) * rr, y + Math.sin(a2) * rr);
  }
  g.closePath();
  g.arc(x, y, rad * 0.38, 0, Math.PI * 2, true);
  g.fill('evenodd');
}

function drawContainer(g, x, y, w, h, ang, color, rim) {
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  g.fillStyle = color;
  g.fillRect(-w / 2, -h, w, h);
  g.fillStyle = rim;
  for (let k = -w / 2 + 5; k < w / 2 - 3; k += 7) g.fillRect(k, -h + 3, 2, h - 6);
  g.fillRect(-w / 2, -h, w, 2);
  g.restore();
}

function palmSilhouette(g, x, base, h, col, r) {
  const lean = (r() - 0.5) * 60;
  g.strokeStyle = col;
  g.lineWidth = 9;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x, base);
  g.quadraticCurveTo(x + lean * 0.2, base - h / 2, x + lean, base - h);
  g.stroke();
  g.fillStyle = col;
  // weathered: fewer, drooping fronds
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k - 2) * 0.7;
    const L = 55 + r() * 20;
    const tx = x + lean;
    const ty = base - h;
    g.beginPath();
    g.moveTo(tx, ty);
    g.quadraticCurveTo(tx + Math.cos(a) * L * 0.5, ty + Math.sin(a) * L * 0.5 - 10, tx + Math.cos(a) * L, ty + Math.sin(a) * L * 0.4 + L * 0.45);
    g.quadraticCurveTo(tx + Math.cos(a) * L * 0.5, ty + Math.sin(a) * L * 0.5 + 6, tx, ty);
    g.fill();
  }
}

const backdropCache = new Map();


export function backdrop(map) {
  if (backdropCache.has(map.name)) return backdropCache.get(map.name);
  const x0 = -1200;
  const x1 = map.w + 1200;
  const W = x1 - x0;
  const H = 760;
  const layers = [];
  const r = rng(map.name.length * 131 + 7);
  const [skyTop, skyMid, skyLow] = map.sky;
  const T = map.theme || {};

  if (T.jungle) {
    // Far: misty mountain ridges and lush Kishkindha forest hills.
    {
      const { c, g } = makeCanvas(W * HAZE_RES, H * HAZE_RES);
      g.scale(HAZE_RES, HAZE_RES);
      const base = H - 110;
      const p1 = r() * 6;
      const p2 = r() * 6;
      const col = T.far;
      // Distant peaks
      g.fillStyle = hexA(col, 0.72);
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W; x += 40) {
        const pk = base - 210 - Math.abs(Math.sin(x * 0.0018 + p1)) * 180 - Math.sin(x * 0.005 + p2) * 45;
        g.lineTo(x, pk);
      }
      g.lineTo(W, H);
      g.closePath();
      g.fill();
      // Rolling forested ridges
      const hill = (x) => base - 130 - 75 * Math.sin(x * 0.0024 + p1) - 35 * Math.sin(x * 0.0063 + p2);
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W; x += 20) g.lineTo(x, hill(x));
      g.lineTo(W, H);
      g.closePath();
      g.fill();
      const fog = g.createLinearGradient(0, base - 420, 0, H);
      fog.addColorStop(0, hexA(skyLow, 0));
      fog.addColorStop(0.25, hexA(skyLow, 0.08));
      fog.addColorStop(1, hexA(skyLow, 0.36));
      g.fillStyle = fog;
      g.fillRect(0, 0, W, H);
      layers.push({ canvas: c, f: 0.22, baseRow: 120, hz: 0.5, fill: col, H, res: HAZE_RES });
    }
    // Mid: lush tree canopy silhouettes and palms along misty hills.
    {
      const { c, g } = makeCanvas(W * HAZE_RES, H * HAZE_RES);
      g.scale(HAZE_RES, HAZE_RES);
      const base = H - 80;
      const col = T.mid;
      const pts = heapOutline(r, 0, W, base, 145, 90);
      for (let i = 0; i < W / 420; i++) palmSilhouette(g, r() * W, base - 65, 170 + r() * 110, col, r);
      // Broadleaf forest trees
      g.fillStyle = col;
      for (let i = 0; i < W / 160; i++) {
        const [px, py] = pts[(r() * pts.length) | 0];
        const th = 50 + r() * 55;
        g.fillRect(px - 5, py - th, 10, th + 20);
        for (const [ox, oy, rad] of [[0, -th - 8, 28], [-20, -th + 6, 22], [20, -th + 8, 22]]) {
          g.beginPath();
          g.arc(px + ox, py + oy, rad * (0.8 + r() * 0.4), 0, Math.PI * 2);
          g.fill();
        }
      }
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, H);
      for (const [px, py] of pts) g.lineTo(px, py);
      g.lineTo(W, H);
      g.closePath();
      g.fill();
      const haze = g.createLinearGradient(0, base - 240, 0, H);
      haze.addColorStop(0, hexA(skyLow, 0));
      haze.addColorStop(0.25, hexA(skyLow, 0.06));
      haze.addColorStop(1, hexA(skyLow, 0.22));
      g.fillStyle = haze;
      g.fillRect(0, 0, W, H);
      layers.push({ canvas: c, f: 0.48, baseRow: 80, hz: 0.7, fill: col, H, res: HAZE_RES });
    }
  } else if (T.baoli) {
    // Stepwell horizon: distant sandstone chhatri domes and open sky ridges.
    const chhatri = (g, x, base, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x - w * 0.48, base - h * 0.35, w * 0.96, h * 0.35 + 120);
      g.fillRect(x - w * 0.38, base - h * 0.72, 6, h * 0.38);
      g.fillRect(x + w * 0.38 - 6, base - h * 0.72, 6, h * 0.38);
      g.beginPath();
      g.arc(x, base - h * 0.72, w * 0.44, Math.PI, 0);
      g.fill();
      g.beginPath();
      g.arc(x, base - h * 0.72 - w * 0.44 - 5, 4, 0, Math.PI * 2);
      g.fill();
    };
    {
      const { c, g } = makeCanvas(W * HAZE_RES, H * HAZE_RES);
      g.scale(HAZE_RES, HAZE_RES);
      const base = H - 120;
      const col = T.far;
      const hill = (x) => base - 85 - 45 * Math.sin(x * 0.0022 + 0.8) - 22 * Math.sin(x * 0.006);
      for (let x = 140; x < W; x += 360 + r() * 240) chhatri(g, x, hill(x) + 12, 64 + r() * 34, 90 + r() * 60, col);
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W; x += 24) g.lineTo(x, hill(x));
      g.lineTo(W, H);
      g.closePath();
      g.fill();
      const fog = g.createLinearGradient(0, base - 260, 0, H);
      fog.addColorStop(0, hexA(skyLow, 0));
      fog.addColorStop(0.25, hexA(skyLow, 0.14));
      fog.addColorStop(1, hexA(skyLow, 0.44));
      g.fillStyle = fog;
      g.fillRect(0, 0, W, H);
      layers.push({ canvas: c, f: 0.22, baseRow: 120, hz: 0.56, fill: col, H, res: HAZE_RES });
    }
    {
      const { c, g } = makeCanvas(W * HAZE_RES, H * HAZE_RES);
      g.scale(HAZE_RES, HAZE_RES);
      const base = H - 80;
      const col = T.mid;
      const pts = heapOutline(r, 0, W, base, 70, 90);
      for (let x = 200; x < W; x += 340 + r() * 220) chhatri(g, x, base - 35, 72 + r() * 36, 95 + r() * 55, col);
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, H);
      for (const [px, py] of pts) g.lineTo(px, py);
      g.lineTo(W, H);
      g.closePath();
      g.fill();
      layers.push({ canvas: c, f: 0.48, baseRow: 80, hz: 0.74, fill: col, H, res: HAZE_RES });
    }
  } else if (T.ocean) {
    // Distant tropical islands and swaying coastal palms across the sea horizon.
    {
      const { c, g } = makeCanvas(W * HAZE_RES, H * HAZE_RES);
      g.scale(HAZE_RES, HAZE_RES);
      const base = H - 105;
      const col = T.far;
      g.fillStyle = col;
      for (let x = 100; x < W; x += 480 + r() * 360) {
        const iw = 220 + r() * 220;
        const ih = 55 + r() * 75;
        g.beginPath();
        g.moveTo(x, base);
        g.quadraticCurveTo(x + iw * 0.5, base - ih * 1.4, x + iw, base);
        g.closePath();
        g.fill();
      }
      g.fillRect(0, base, W, 200);
      const fog = g.createLinearGradient(0, base - 220, 0, H);
      fog.addColorStop(0, hexA(skyLow, 0));
      fog.addColorStop(0.25, hexA(skyLow, 0.1));
      fog.addColorStop(1, hexA(skyLow, 0.35));
      g.fillStyle = fog;
      g.fillRect(0, 0, W, H);
      layers.push({ canvas: c, f: 0.2, baseRow: 110, hz: 0.58, fill: col, H, res: HAZE_RES });
    }
    {
      const { c, g } = makeCanvas(W * HAZE_RES, H * HAZE_RES);
      g.scale(HAZE_RES, HAZE_RES);
      const base = H - 70;
      const col = T.mid;
      g.fillStyle = col;
      for (let x = 180; x < W; x += 520 + r() * 320) {
        const iw = 160 + r() * 140;
        const ih = 40 + r() * 48;
        g.beginPath();
        g.moveTo(x, base);
        g.quadraticCurveTo(x + iw * 0.5, base - ih * 1.5, x + iw, base);
        g.closePath();
        g.fill();
        palmSilhouette(g, x + iw * 0.45, base - ih * 0.6, 120 + r() * 60, col, r);
      }
      g.fillStyle = col;
      g.fillRect(0, base, W, 200);
      layers.push({ canvas: c, f: 0.42, baseRow: 70, hz: 0.74, fill: col, H, res: HAZE_RES });
    }
  } else if (T.lanka) {
    // Golden Lanka skyline: distant palace domes, ramparts, and kalash spires at twilight.
    const palace = (g, x, base, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x - w * 0.5, base - h * 0.6, w, h * 0.6 + 140);
      g.fillRect(x - w * 0.34, base - h * 0.85, w * 0.68, h * 0.3);
      g.beginPath();
      g.arc(x, base - h * 0.85, w * 0.26, Math.PI, 0);
      g.fill();
      g.fillRect(x - 2, base - h * 0.85 - w * 0.26 - 16, 4, 18);
      for (const sx of [-w * 0.44, w * 0.44]) {
        g.fillRect(x + sx - 5, base - h * 0.78, 10, h * 0.25);
        g.beginPath();
        g.moveTo(x + sx - 7, base - h * 0.78);
        g.lineTo(x + sx, base - h * 0.94);
        g.lineTo(x + sx + 7, base - h * 0.78);
        g.closePath();
        g.fill();
      }
    };
    {
      const { c, g } = makeCanvas(W * HAZE_RES, H * HAZE_RES);
      g.scale(HAZE_RES, HAZE_RES);
      const base = H - 120;
      const col = T.far;
      for (let x = 120; x < W; x += 260 + r() * 160) palace(g, x, base, 90 + r() * 70, 160 + r() * 120, col);
      g.fillStyle = col;
      g.fillRect(0, base, W, 200);
      const fog = g.createLinearGradient(0, base - 320, 0, H);
      fog.addColorStop(0, hexA(skyLow, 0));
      fog.addColorStop(0.25, hexA(skyLow, 0.14));
      fog.addColorStop(1, hexA(skyLow, 0.42));
      g.fillStyle = fog;
      g.fillRect(0, 0, W, H);
      layers.push({ canvas: c, f: 0.22, baseRow: 120, hz: 0.56, fill: col, H, res: HAZE_RES });
    }
    {
      const { c, g } = makeCanvas(W * HAZE_RES, H * HAZE_RES);
      g.scale(HAZE_RES, HAZE_RES);
      const base = H - 80;
      const col = T.mid;
      for (let x = 90; x < W; x += 300 + r() * 180) palace(g, x, base, 110 + r() * 60, 125 + r() * 85, col);
      g.fillStyle = col;
      g.fillRect(0, base, W, 200);
      const haze = g.createLinearGradient(0, base - 220, 0, H);
      haze.addColorStop(0, hexA(skyLow, 0));
      haze.addColorStop(0.25, hexA(skyLow, 0.1));
      haze.addColorStop(1, hexA(skyLow, 0.28));
      g.fillStyle = haze;
      g.fillRect(0, 0, W, H);
      layers.push({ canvas: c, f: 0.48, baseRow: 80, hz: 0.74, fill: col, H, res: HAZE_RES });
    }
  } else if (T.temple) {
    // Sunset hills with stepped temple spires (shikhara) silhouettes.
    const shikhara = (g, x, base, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x - w * 0.5, base - h * 0.45, w, h * 0.45 + 120);
      const tiers = 5;
      for (let i = 0; i < tiers; i++) {
        const tw = w * (1 - i * 0.16);
        const ty = base - h * 0.45 - (i + 1) * ((h * 0.5) / tiers);
        g.fillRect(x - tw / 2, ty, tw, (h * 0.5) / tiers + 2);
      }
      g.beginPath();
      g.arc(x, base - h - 6, 6, 0, Math.PI * 2);
      g.fill();
      g.fillRect(x - 1.5, base - h - 20, 3, 14);
    };
    {
      const { c, g } = makeCanvas(W * RES, H * RES);
      g.scale(RES, RES);
      const base = H - 120;
      const col = T.far;
      const hill = (x) => base - 100 - 65 * Math.sin(x * 0.0025 + 1) - 30 * Math.sin(x * 0.007);
      for (let x = 180; x < W; x += 320 + r() * 260) {
        shikhara(g, x, hill(x) + 16, 65 + r() * 45, 130 + r() * 110, col);
      }
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W; x += 24) g.lineTo(x, hill(x));
      g.lineTo(W, H);
      g.closePath();
      g.fill();
      const fog = g.createLinearGradient(0, base - 360, 0, H);
      fog.addColorStop(0, hexA(skyLow, 0.14));
      fog.addColorStop(1, hexA(skyLow, 0.44));
      g.fillStyle = fog;
      g.fillRect(0, 0, W, H);
      layers.push({ canvas: c, f: 0.22, baseRow: 120, hz: 0.56, fill: col, H });
    }
    {
      const { c, g } = makeCanvas(W * RES, H * RES);
      g.scale(RES, RES);
      const base = H - 80;
      const col = T.mid;
      const pts = heapOutline(r, 0, W, base, 90, 90);
      for (let x = 120; x < W; x += 320 + r() * 220) {
        const py = base - 45;
        if (r() < 0.65) shikhara(g, x, py, 75 + r() * 40, 120 + r() * 70, col);
        else {
          const th = 50 + r() * 40;
          g.fillStyle = col;
          g.fillRect(x - 4, py - th, 8, th + 50);
          for (const [ox, oy, rad] of [[0, -th - 6, 26], [-18, -th + 6, 20], [18, -th + 8, 20]]) {
            g.beginPath();
            g.arc(x + ox, py + oy, rad, 0, Math.PI * 2);
            g.fill();
          }
        }
      }
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, H);
      for (const [px, py] of pts) g.lineTo(px, py);
      g.lineTo(W, H);
      g.closePath();
      g.fill();
      const haze = g.createLinearGradient(0, base - 220, 0, H);
      haze.addColorStop(0, hexA(skyLow, 0.12));
      haze.addColorStop(1, hexA(skyLow, 0.3));
      g.fillStyle = haze;
      g.fillRect(0, 0, W, H);
      layers.push({ canvas: c, f: 0.48, baseRow: 80, hz: 0.74, fill: col, H });
    }
  } else if (T.city) {
    // City at sunset: a far skyline of towers with lit windows, then closer blocks
    // with water tanks, antennas and blank billboards.
    const towers = (g, base, col, minW, maxW, minH, maxH, win, winLit, props) => {
      let x = 0;
      while (x < W) {
        const w = minW + r() * (maxW - minW);
        const h = minH + r() * (maxH - minH);
        g.fillStyle = col;
        g.fillRect(x, base - h, w, h + 300);
        // stepped tops and spires on some towers
        if (r() < 0.3) g.fillRect(x + w * 0.2, base - h - 26, w * 0.6, 26);
        if (r() < 0.18) g.fillRect(x + w / 2 - 2, base - h - 26 - 60, 4, 60);
        if (props && r() < 0.35) {
          // water tank on legs
          const tx = x + 10 + r() * (w - 40);
          g.fillRect(tx, base - h - 34, 22, 22);
          g.fillRect(tx + 2, base - h - 12, 3, 12);
          g.fillRect(tx + 17, base - h - 12, 3, 12);
          g.beginPath();
          g.moveTo(tx - 2, base - h - 34);
          g.lineTo(tx + 11, base - h - 44);
          g.lineTo(tx + 24, base - h - 34);
          g.fill();
        }
        if (props && r() < 0.2 && w > 90) {
          // blank billboard on the roof
          g.fillRect(x + 14, base - h - 8, 3, 8);
          g.fillRect(x + w - 30, base - h - 8, 3, 8);
          g.fillStyle = ['#c98b62', '#7aa6a0', '#d8c37a'][(r() * 3) | 0];
          g.globalAlpha = 0.55;
          g.fillRect(x + 8, base - h - 44, w - 30, 36);
          g.globalAlpha = 1;
        }
        // sky rim on the sunlit side
        g.fillStyle = hexA(skyLow, 0.3);
        g.fillRect(x, base - h, w, 2);
        g.fillRect(x, base - h, 2, h);
        // window grid
        const [ww, wh, sx, sy] = win;
        for (let yy = base - h + 10; yy < base - 6; yy += sy) {
          for (let xx = x + 6; xx < x + w - ww - 4; xx += sx) {
            const k = r();
            if (k < winLit) g.fillStyle = 'rgba(255,210,140,0.5)';
            else if (k < winLit + 0.3) g.fillStyle = hexA(skyLow, 0.12);
            else continue;
            g.fillRect(xx, yy, ww, wh);
          }
        }
        x += w + r() * 14;
      }
    };
    {
      const { c, g } = makeCanvas(W * RES, H * RES);
      g.scale(RES, RES);
      const base = H - 120;
      towers(g, base, T.far, 50, 130, 160, 460, [3, 4, 8, 10], 0.12, false);
      const fog = g.createLinearGradient(0, base - 460, 0, H);
      fog.addColorStop(0, hexA(skyLow, 0.25));
      fog.addColorStop(1, hexA(skyLow, 0.5));
      g.fillStyle = fog;
      g.fillRect(0, 0, W, H);
      layers.push({ canvas: c, f: 0.22, baseRow: 120, hz: 0.56, fill: T.far, H });
    }
    {
      const { c, g } = makeCanvas(W * RES, H * RES);
      g.scale(RES, RES);
      const base = H - 80;
      towers(g, base, T.mid, 90, 200, 120, 300, [6, 8, 16, 20], 0.14, true);
      // haze keeps the backdrop soft so the playable buildings stand out
      const haze = g.createLinearGradient(0, base - 300, 0, H);
      haze.addColorStop(0, hexA(skyLow, 0.18));
      haze.addColorStop(1, hexA(skyLow, 0.38));
      g.fillStyle = haze;
      g.fillRect(0, 0, W, H);
      layers.push({ canvas: c, f: 0.48, baseRow: 80, hz: 0.74, fill: T.mid, H });
    }
  } else if (T.desert) {
    // Desert canyon: far flat-topped mesas with strata, then nearer cliffs and rock
    // spires with cacti, a wooden water tower and a windmill pump.
    const mesas = (g, base, col, minH, maxH, minW, maxW, lines) => {
      let x = -60;
      while (x < W) {
        const w = minW + r() * (maxW - minW);
        const h = minH + r() * (maxH - minH);
        const tw = w * (0.55 + r() * 0.25);
        const off = (w - tw) * (0.3 + r() * 0.4);
        g.fillStyle = col;
        g.beginPath();
        g.moveTo(x, base + 10);
        g.lineTo(x + off * 0.6, base - h * 0.55);
        g.lineTo(x + off, base - h);
        g.lineTo(x + off + tw, base - h);
        g.lineTo(x + off + tw + (w - tw - off) * 0.4, base - h * 0.6);
        g.lineTo(x + w, base + 10);
        g.closePath();
        g.fill();
        g.save();
        g.clip();
        g.fillStyle = hexA(skyLow, 0.12);
        for (let y = base - h + 12; y < base; y += lines) g.fillRect(x, y, w, 3);
        g.fillStyle = 'rgba(0,0,0,0.08)';
        g.fillRect(x + off + tw * 0.65, base - h, w, h + 20);
        g.restore();
        g.fillStyle = hexA(skyLow, 0.35);
        g.fillRect(x + off, base - h, tw, 2);
        x += w * (0.7 + r() * 0.5);
      }
    };
    {
      const { c, g } = makeCanvas(W * RES, H * RES);
      g.scale(RES, RES);
      const base = H - 120;
      g.fillStyle = T.far;
      g.fillRect(0, base, W, 300);
      mesas(g, base, T.far, 120, 260, 260, 520, 22);
      const fog = g.createLinearGradient(0, base - 300, 0, H);
      fog.addColorStop(0, hexA(skyLow, 0.2));
      fog.addColorStop(1, hexA(skyLow, 0.5));
      g.fillStyle = fog;
      g.fillRect(0, 0, W, H);
      layers.push({ canvas: c, f: 0.22, baseRow: 120, hz: 0.56, fill: T.far, H });
    }
    {
      const { c, g } = makeCanvas(W * RES, H * RES);
      g.scale(RES, RES);
      const base = H - 80;
      const col = T.mid;
      g.fillStyle = col;
      g.fillRect(0, base, W, 300);
      mesas(g, base, col, 60, 170, 160, 340, 16);
      // cacti, a water tower and a windmill pump along the ground line
      g.fillStyle = col;
      for (let x = 40; x < W; x += 160 + r() * 260) {
        const k = r();
        if (k < 0.6) {
          const h = 40 + r() * 40;
          g.fillRect(x, base - h, 10, h);
          g.fillRect(x - 12, base - h * 0.6, 12, 6);
          g.fillRect(x - 12, base - h * 0.85, 6, h * 0.3);
          g.fillRect(x + 10, base - h * 0.45, 12, 6);
          g.fillRect(x + 16, base - h * 0.75, 6, h * 0.35);
        } else if (k < 0.8) {
          g.fillRect(x, base - 90, 4, 90);
          g.fillRect(x + 36, base - 90, 4, 90);
          g.fillRect(x - 4, base - 120, 48, 34);
          g.beginPath();
          g.moveTo(x - 6, base - 120);
          g.lineTo(x + 20, base - 138);
          g.lineTo(x + 46, base - 120);
          g.fill();
        } else {
          g.fillRect(x, base - 110, 5, 110);
          for (let a = 0; a < 8; a++) {
            g.save();
            g.translate(x + 2, base - 112);
            g.rotate((a / 8) * Math.PI * 2);
            g.fillRect(0, -2, 26, 4);
            g.restore();
          }
        }
      }
      const haze = g.createLinearGradient(0, base - 200, 0, H);
      haze.addColorStop(0, hexA(skyLow, 0.12));
      haze.addColorStop(1, hexA(skyLow, 0.3));
      g.fillStyle = haze;
      g.fillRect(0, 0, W, H);
      layers.push({ canvas: c, f: 0.48, baseRow: 80, hz: 0.74, fill: col, H });
    }
  } else if (T.industrial) {
    // Chemical plant: far refinery (tanks, cooling towers, chimneys with smoke), then
    // nearer warehouses with sawtooth roofs, pipe racks and a fence.
    {
      const { c, g } = makeCanvas(W * RES, H * RES);
      g.scale(RES, RES);
      const base = H - 120;
      const col = T.far;
      g.fillStyle = col;
      g.fillRect(0, base - 40, W, 400);
      const smoke = [];
      for (let x = 30; x < W; x += 140 + r() * 180) {
        const k = r();
        if (k < 0.35) {
          // storage tanks
          const tw = 70 + r() * 60;
          const th = 60 + r() * 50;
          g.fillRect(x, base - th, tw, th);
          g.beginPath();
          g.ellipse(x + tw / 2, base - th, tw / 2, 12, 0, Math.PI, 0);
          g.fill();
          g.fillStyle = hexA(skyLow, 0.22);
          g.fillRect(x, base - th, 3, th);
          g.fillStyle = col;
        } else if (k < 0.55) {
          // cooling tower
          const tw = 110 + r() * 50;
          const th = 150 + r() * 80;
          g.beginPath();
          g.moveTo(x, base);
          g.quadraticCurveTo(x + tw * 0.28, base - th * 0.55, x + tw * 0.16, base - th);
          g.lineTo(x + tw * 0.84, base - th);
          g.quadraticCurveTo(x + tw * 0.72, base - th * 0.55, x + tw, base);
          g.closePath();
          g.fill();
          smoke.push([x + tw / 2, base - th, 1.6]);
        } else if (k < 0.8) {
          // chimney with bands
          const ch = 200 + r() * 140;
          g.fillRect(x, base - ch, 14, ch);
          g.fillStyle = hexA(skyLow, 0.28);
          g.fillRect(x, base - ch + 10, 14, 8);
          g.fillRect(x, base - ch + 30, 14, 8);
          g.fillStyle = col;
          smoke.push([x + 7, base - ch, 0.8]);
        } else {
          // pipe rack
          const rw = 120 + r() * 100;
          for (let px = x; px <= x + rw; px += 40) g.fillRect(px, base - 70, 5, 70);
          g.fillRect(x, base - 70, rw + 5, 6);
          g.fillRect(x, base - 52, rw + 5, 4);
        }
      }
      for (let i = 0; i < W / 1100; i++) drawCrane(g, r() * W, base, 240 + r() * 120, col, r);
      // smoke plumes drifting right
      for (const [sx, sy, sc] of smoke) {
        for (let k = 0; k < 6; k++) {
          g.fillStyle = hexA('#ffffff', 0.13 - k * 0.018);
          g.beginPath();
          g.arc(sx + k * 26 * sc, sy - 14 - k * 22 * sc, (12 + k * 9) * sc, 0, Math.PI * 2);
          g.fill();
        }
      }
      const fog = g.createLinearGradient(0, base - 360, 0, H);
      fog.addColorStop(0, hexA(skyLow, 0.18));
      fog.addColorStop(1, hexA(skyLow, 0.5));
      g.fillStyle = fog;
      g.fillRect(0, 0, W, H);
      layers.push({ canvas: c, f: 0.22, baseRow: 120, hz: 0.56, fill: col, H });
    }
    {
      const { c, g } = makeCanvas(W * RES, H * RES);
      g.scale(RES, RES);
      const base = H - 80;
      const col = T.mid;
      g.fillStyle = col;
      g.fillRect(0, base - 20, W, 300);
      let x = 0;
      while (x < W) {
        const w = 180 + r() * 220;
        const h = 70 + r() * 70;
        g.fillStyle = col;
        g.fillRect(x, base - h, w, h);
        // sawtooth roof
        const teeth = Math.max(2, Math.round(w / 50));
        const tw = w / teeth;
        for (let t = 0; t < teeth; t++) {
          g.beginPath();
          g.moveTo(x + t * tw, base - h);
          g.lineTo(x + t * tw, base - h - 22);
          g.lineTo(x + (t + 1) * tw, base - h);
          g.closePath();
          g.fill();
          g.fillStyle = hexA(skyLow, 0.18);
          g.fillRect(x + t * tw, base - h - 22, 2, 22);
          g.fillStyle = col;
        }
        // a row of dim windows
        g.fillStyle = hexA(skyLow, 0.14);
        for (let wx = x + 10; wx < x + w - 20; wx += 24) g.fillRect(wx, base - h + 14, 14, 10);
        if (r() < 0.4) {
          g.fillStyle = col;
          g.fillRect(x + w * 0.7, base - h - 70, 10, 70);
        }
        x += w + 40 + r() * 120;
      }
      // fence along the front
      g.fillStyle = col;
      g.fillRect(0, base - 34, W, 3);
      for (let fx = 0; fx < W; fx += 14) g.fillRect(fx, base - 34, 2, 34);
      const haze = g.createLinearGradient(0, base - 220, 0, H);
      haze.addColorStop(0, hexA(skyLow, 0.14));
      haze.addColorStop(1, hexA(skyLow, 0.32));
      g.fillStyle = haze;
      g.fillRect(0, 0, W, H);
      layers.push({ canvas: c, f: 0.48, baseRow: 80, hz: 0.74, fill: col, H });
    }
  } else
  // Far: industrial skyline with cranes and lit windows.
  {
    const { c, g } = makeCanvas(W * RES, H * RES);
    g.scale(RES, RES);
    const base = H - 120;
    const col = T.far || '#2a2232';
    g.fillStyle = col;
    let x = 0;
    while (x < W) {
      const w = 60 + r() * 160;
      const h = 80 + r() * 300;
      g.fillRect(x, base - h, w, h + 200);
      if (r() < 0.45) g.fillRect(x + w * (0.2 + r() * 0.6), base - h - 40 - r() * 90, 8 + r() * 8, 140);
      // sky-facing rim light and side shading give the blocks some volume
      g.fillStyle = hexA(skyLow, 0.22);
      g.fillRect(x, base - h, w, 2);
      g.fillRect(x + w - 3, base - h, 3, h);
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(x, base - h + 2, 4, h);
      if (r() < 0.5) {
        g.fillStyle = 'rgba(255,255,255,0.03)';
        for (let yy = base - h + 14; yy < base; yy += 22) g.fillRect(x, yy, w, 1);
      }
      g.fillStyle = col;
      g.fillStyle = 'rgba(255,190,110,0.32)';
      for (let k = 0; k < (w * h) / 900; k++) {
        if (T.windows === false || r() < 0.85) continue;
        g.fillRect(x + 6 + r() * (w - 12), base - h + 8 + r() * (h - 16), 2, 3);
      }
      g.fillStyle = col;
      x += w + r() * 30;
    }
    for (let i = 0; i < W / 900; i++) drawCrane(g, r() * W, base, 260 + r() * 160, col, r);
    // atmospheric haze toward the horizon
    const fog = g.createLinearGradient(0, base - 360, 0, H);
    fog.addColorStop(0, 'rgba(0,0,0,0)');
    fog.addColorStop(1, hexA(skyLow, 0.55));
    g.fillStyle = fog;
    g.fillRect(0, 0, W, H);
    layers.push({ canvas: c, f: 0.22, baseRow: 120, hz: 0.56, fill: col, H });
  }

  // Mid: scrap heaps with cars, tires, barrels and girders, rim-lit from the sky.
  if (!T.jungle && !T.temple && !T.baoli && !T.ocean && !T.lanka && !T.city && !T.industrial && !T.desert) {
    const { c, g } = makeCanvas(W * RES, H * RES);
    g.scale(RES, RES);
    const base = H - 80;
    const col = T.mid || '#1d1a21';
    const detail = T.detail || '#26222b';
    const pts = heapOutline(r, 0, W, base, 230, 90);
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, H);
    for (const [px, py] of pts) g.lineTo(px, py);
    g.lineTo(W, H);
    g.closePath();
    g.fill();
    g.save();
    g.clip();
    for (let i = 0; i < W / 70; i++) {
      const px = r() * W;
      const py = base - r() * 200;
      const k = r();
      if (k < 0.35) drawCar(g, px, py, 0.8 + r() * 0.8, (r() - 0.5) * 0.9, detail);
      else if (k < 0.6) drawTire(g, px, py, 8 + r() * 12, detail);
      else if (k < 0.8) {
        g.fillStyle = detail;
        g.save();
        g.translate(px, py);
        g.rotate((r() - 0.5) * 1.2);
        g.fillRect(-10, -16, 20, 32);
        g.fillStyle = 'rgba(255,255,255,0.04)';
        g.fillRect(-10, -8, 20, 2);
        g.fillRect(-10, 6, 20, 2);
        g.restore();
      } else {
        g.save();
        g.translate(px, py);
        g.rotate((r() - 0.5) * 2);
        g.fillStyle = detail;
        g.fillRect(-60, -4, 120, 8);
        g.restore();
      }
    }
    g.restore();
    // girders poking out of the skyline
    g.fillStyle = col;
    for (let i = 0; i < W / 500; i++) {
      const [px, py] = pts[(r() * pts.length) | 0];
      g.save();
      g.translate(px, py + 10);
      g.rotate(-0.4 - r() * 0.9);
      g.fillRect(0, -3, 50 + r() * 70, 6);
      g.restore();
    }
    // rim light along the heap tops
    g.strokeStyle = hexA(skyLow, 0.35);
    g.lineWidth = 3;
    g.beginPath();
    pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
    g.stroke();
    const haze = g.createLinearGradient(0, base - 260, 0, H);
    haze.addColorStop(0, hexA(skyLow, 0));
    haze.addColorStop(0.35, hexA(skyLow, 0.12));
    haze.addColorStop(1, hexA(skyLow, 0.04));
    g.fillStyle = haze;
    g.fillRect(0, 0, W, H);
    layers.push({ canvas: c, f: 0.48, baseRow: 80, hz: 0.74, fill: col, H });
  }

  // Clouds.
  const { c: cc, g: cg } = makeCanvas(1024 * RES, 260 * RES);
  cg.scale(RES, RES);
  for (let i = 0; i < 14; i++) {
    const x = r() * 1024;
    const y = 60 + r() * 140;
    const w = 120 + r() * 220;
    const gr = cg.createRadialGradient(x, y, 0, x, y, w / 2);
    gr.addColorStop(0, hexA(skyLow, 0.22));
    gr.addColorStop(1, hexA(skyLow, 0));
    cg.fillStyle = gr;
    cg.save();
    cg.translate(x, y);
    cg.scale(1, 0.28);
    cg.translate(-x, -y);
    cg.beginPath();
    cg.arc(x, y, w / 2, 0, Math.PI * 2);
    cg.fill();
    cg.restore();
  }

  const out = { layers, x0, clouds: cc, sky: [skyTop, skyMid, skyLow], flat: false };
  backdropCache.set(map.name, out);
  return out;
}

export function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

// Per-solid decoration (stains, drips) generated once per map.
const decoCache = new Map();
export function solidDeco(map) {
  if (decoCache.has(map.name)) return decoCache.get(map.name);
  const r = rng(map.name.length * 17 + 3);
  const out = map.solids.map((s) => {
    const stains = [];
    const n = Math.min(12, Math.floor(s.w / 90));
    for (let i = 0; i < n; i++) stains.push({ x: s.x + r() * s.w, len: 6 + r() * Math.min(40, s.h * 0.8), w: 2 + r() * 4 });
    return stains;
  });
  decoCache.set(map.name, out);
  return out;
}
