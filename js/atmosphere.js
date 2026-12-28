// 2D Next-Gen Atmosphere Pass (60fps Canvas 2D — zero WebGL overhead).
// Adds: 1) Volumetric god rays  2) Rippled water reflections  3) Emissive bloom halos
//       4) Quarter-res dynamic Dusk/Night lightmap with carved lights  5) Ambient fireflies/mist/embers.
import { G, cam, view } from './state.js';
import { glowSprite } from './art.js';
import { clamp } from './util.js';

export const LIGHTING_MODES = ['day', 'dusk', 'night'];

export function lightingMode() {
  const v = G.settings && G.settings.lighting;
  return LIGHTING_MODES.includes(v) ? v : 'dusk';
}

const flick = (t, k) => 0.78 + 0.14 * Math.sin(t * 9.3 + k * 3.1) + 0.08 * Math.sin(t * 21.7 + k * 1.9);

// Reusable quarter-res offscreen lightmap (only allocated in browser, costs <0.1ms/frame).
let lmCanvas = null;
let lmCtx = null;

function ensureLightmap(W, H) {
  if (typeof document === 'undefined') return null;
  const q = 4;
  const lw = Math.max(1, Math.round(W / q));
  const lh = Math.max(1, Math.round(H / q));
  if (!lmCanvas) {
    lmCanvas = document.createElement('canvas');
    lmCtx = lmCanvas.getContext('2d');
  }
  if (lmCanvas.width !== lw || lmCanvas.height !== lh) {
    lmCanvas.width = lw;
    lmCanvas.height = lh;
  }
  return { c: lmCanvas, g: lmCtx, lw, lh, q };
}

// Pre-baked radial white/alpha sprite carved into the lightmap with destination-out.
let punchSprite = null;
function ensurePunchSprite() {
  if (punchSprite || typeof document === 'undefined') return punchSprite;
  const S = 128;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d');
  const r = S / 2;
  const gr = g.createRadialGradient(r, r, r * 0.08, r, r, r);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.55, 'rgba(255,255,255,0.55)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, S, S);
  punchSprite = c;
  return punchSprite;
}

// Pre-baked horizontal god-ray beam sprites keyed by RGB triplet.
const raySprites = new Map();
function ensureRaySprite(rgb) {
  let c = raySprites.get(rgb);
  if (c || typeof document === 'undefined') return c;
  c = document.createElement('canvas');
  c.width = 256;
  c.height = 1;
  const g = c.getContext('2d');
  const gh = g.createLinearGradient(0, 0, 256, 0);
  gh.addColorStop(0, `rgba(${rgb},0)`);
  gh.addColorStop(0.28, `rgba(${rgb},0.48)`);
  gh.addColorStop(0.50, `rgba(${rgb},1)`);
  gh.addColorStop(0.72, `rgba(${rgb},0.48)`);
  gh.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gh;
  g.fillRect(0, 0, 256, 1);
  raySprites.set(rgb, c);
  return c;
}

// Pre-baked vertical water surface sheen sprites keyed by lighting mode.
const sheenSprites = new Map();
function ensureSheenSprite(mode) {
  let c = sheenSprites.get(mode);
  if (c || typeof document === 'undefined') return c;
  c = document.createElement('canvas');
  c.width = 1;
  c.height = 64;
  const g = c.getContext('2d');
  const col = mode === 'night'
    ? 'rgba(130,175,255,0.22)'
    : mode === 'dusk'
      ? 'rgba(255,196,120,0.20)'
      : 'rgba(235,250,255,0.24)';
  const gr = g.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, col);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 1, 64);
  sheenSprites.set(mode, c);
  return c;
}

// Cached water and light decor lists per map so we never filter m.live each frame.
let liveCacheKey = '';
let cachedLiveRef = null;
let cachedWaters = [];
let cachedLights = [];
function ensureLiveLists(m) {
  if (!m || !m.live) {
    cachedWaters = [];
    cachedLights = [];
    liveCacheKey = '';
    cachedLiveRef = null;
    return;
  }
  if (liveCacheKey === m.name && cachedLiveRef === m.live) return;
  liveCacheKey = m.name;
  cachedLiveRef = m.live;
  cachedWaters = [];
  cachedLights = [];
  for (let i = 0; i < m.live.length; i++) {
    const d = m.live[i];
    if (d.k === 'water') cachedWaters.push(d);
    else if (d.k === 'torch' || d.k === 'lamp' || d.k === 'lantern') {
      cachedLights.push({ d, k: i, isTorch: d.k === 'torch' });
    }
  }
}

// Pre-seeded ambient particles (0 GC per frame).
const AMB_COUNT = 52;
let ambMapKey = '';
let ambPts = [];

function ensureAmbient(m) {
  if (!m) return [];
  const key = m.name;
  if (ambMapKey === key && ambPts.length) return ambPts;
  ambMapKey = key;
  let seed = key.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 17) >>> 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  ambPts = [];
  for (let i = 0; i < AMB_COUNT; i++) {
    ambPts.push({
      x: rnd() * m.w,
      y: (m.skyTop || 120) + rnd() * (m.h - (m.skyTop || 120) - 60),
      vx: (rnd() - 0.5) * 18,
      vy: -6 - rnd() * 14,
      r: 1.4 + rnd() * 2.4,
      ph: rnd() * Math.PI * 2,
      sp: 0.9 + rnd() * 1.6,
    });
  }
  return ambPts;
}

const isCaveLike = (m) => m && /cave|stepwell/i.test(m.name || '');
const isJungleLike = (m) => m && /jungle|village/i.test(m.name || '');

// 1) World-space rippled specular water reflections & mirrored warm light shimmer.
export function drawWaterReflections(ctx, m, inView) {
  if (!m || !m.live || G.lowFx) return;
  ensureLiveLists(m);
  if (!cachedWaters.length) return;
  const mode = lightingMode();
  const t = G.time;
  const sheen = ensureSheenSprite(mode);
  const glintCol = mode === 'night' ? '#aad2ff' : '#fff4d2';
  const glintBase = mode === 'night' ? 0.14 : 0.11;
  const mirrorCol = mode === 'night' ? '#ffaf55' : '#ffcd78';
  const mirrorBase = mode === 'night' ? 0.28 : 0.14;

  ctx.save();
  for (let wi = 0; wi < cachedWaters.length; wi++) {
    const w = cachedWaters[wi];
    const wh = w.h || 110;
    if (!inView(w.x0, w.y - 12, w.x1 - w.x0, wh + 24)) continue;
    const width = w.x1 - w.x0;

    // Sky / ambient gradient sheen on top strip of water
    if (sheen) {
      ctx.globalAlpha = 1;
      ctx.drawImage(sheen, w.x0, w.y, width, Math.min(84, wh));
    }

    // Rippled horizontal specular reflection glints
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = glintCol;
    const step = 46;
    const maxOff = Math.max(12, Math.min(48, wh - 12));
    for (let x = w.x0 + 18; x < w.x1 - 18; x += step) {
      const wave = Math.sin(t * 2.3 + x * 0.03);
      const ry = w.y + 8 + ((x * 0.37) % maxOff);
      const rw = 16 + 10 * (0.5 + 0.5 * wave);
      ctx.globalAlpha = glintBase * (0.5 + 0.5 * Math.cos(t * 1.9 + x * 0.05));
      ctx.fillRect(x + wave * 5, ry, rw, 2.2);
    }

    // Mirrored shimmering columns below nearby torches/lamps
    ctx.fillStyle = mirrorCol;
    for (let li = 0; li < cachedLights.length; li++) {
      const L = cachedLights[li];
      const lx = L.d.x;
      if (lx < w.x0 - 40 || lx > w.x1 + 40) continue;
      const distY = w.y - L.d.y;
      if (distY < -20 || distY > 360) continue;
      const f = flick(t, L.k);
      for (let r = 0; r < 6; r++) {
        const sy = w.y + 6 + r * 11;
        if (sy > w.y + wh - 4) break;
        const spread = (18 + r * 6) * (0.85 + 0.15 * Math.sin(t * 5 + r));
        const shift = Math.sin(t * 3.8 + r * 1.3 + L.k) * (3 + r * 1.4);
        ctx.globalAlpha = mirrorBase * f * (1 - r / 7);
        ctx.fillRect(lx - spread + shift, sy, spread * 2, 3.2);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

// 2) Enhanced emissive fake-bloom pass (torches, projectiles, abilities, jetpacks).
export function drawEmissiveBloom(ctx, m, inView) {
  if (!m || G.lowFx) return;
  const mode = lightingMode();
  const boost = mode === 'night' ? 1.55 : mode === 'dusk' ? 1.15 : 0.72;
  const t = G.time;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Environmental light emitters (extra wide outer bloom layer on top of drawLive)
  if (m.live) {
    ensureLiveLists(m);
    for (let i = 0; i < cachedLights.length; i++) {
      const L = cachedLights[i];
      const d = L.d;
      const ly = L.isTorch ? d.y - 8 : (d.ly != null ? d.ly : d.y + 21);
      const rad = (L.isTorch ? 210 : 165) * (0.9 + 0.1 * flick(t, L.k));
      if (!inView(d.x - rad / 2, ly - rad / 2, rad, rad)) continue;
      const a = (L.isTorch ? 0.18 : 0.12) * boost * flick(t * 1.2, L.k);
      ctx.globalAlpha = clamp(a, 0, 0.55);
      const sp = glowSprite(L.isTorch ? '255,145,55' : '255,195,110');
      ctx.drawImage(sp, d.x - rad / 2, ly - rad / 2, rad, rad);
    }
  }

  // Emissive projectile blooms (flame already glows inside drawFlames)
  for (let i = 0; i < G.bullets.length; i++) {
    const b = G.bullets[i];
    if (b.kind === 'flame') continue;
    if (!inView(b.x - 40, b.y - 40, 80, 80)) continue;
    let rgb = null;
    let sz = 44;
    let alpha = 0.28 * boost;
    if (b.kind === 'stinger') { rgb = '124,255,74'; sz = 52; alpha = 0.42 * boost; }
    else if (b.kind === 'chakra') { rgb = '255,205,72'; sz = 66; alpha = 0.36 * boost; }
    else if (b.kind === 'rocket' || b.kind === 'mortar') { rgb = '255,165,70'; sz = 78; alpha = 0.40 * boost; }
    else if (b.kind === 'trishul') { rgb = '160,225,255'; sz = 58; alpha = 0.32 * boost; }
    else if (b.kind === 'gada') { rgb = '255,200,80'; sz = 60; alpha = 0.30 * boost; }
    else if (mode !== 'day') { rgb = '255,230,150'; sz = 28; alpha = 0.22 * boost; }
    if (!rgb) continue;
    ctx.globalAlpha = clamp(alpha, 0, 0.65);
    const sp = glowSprite(rgb);
    ctx.drawImage(sp, b.x - sz / 2, b.y - sz / 2, sz, sz);
  }

  // Subtle hero/ability emissive halos in dusk/night
  for (let i = 0; i < G.soldiers.length; i++) {
    const s = G.soldiers[i];
    if (!s.alive || !inView(s.x - 50, s.y - 50, s.w + 100, s.h + 100)) continue;
    const cx = s.x + s.w / 2;
    const cy = s.y + s.h / 2;
    if (s.braceT > 0 || s.bulwarkT > 0) {
      ctx.globalAlpha = clamp(0.32 * boost, 0, 0.55);
      const sp = glowSprite('255,190,70');
      ctx.drawImage(sp, cx - 72, cy - 72, 144, 144);
    }
    if (s.jetting) {
      ctx.globalAlpha = clamp(0.28 * boost, 0, 0.5);
      const sp = glowSprite('255,145,55');
      ctx.drawImage(sp, cx - 54, s.y + s.h - 46, 108, 108);
    }
  }

  ctx.globalAlpha = 1;
  ctx.restore();
}

// 3) Ambient world-space fireflies / golden dust / cavern mist particles.
export function drawAtmosphereParticles(ctx, m, inView) {
  if (!m) return;
  const pts = ensureAmbient(m);
  const mode = lightingMode();
  const t = G.time;
  const cave = isCaveLike(m);
  const lush = isJungleLike(m);
  const limit = G.lowFx ? Math.floor(pts.length * 0.4) : pts.length;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < limit; i++) {
    const p = pts[i];
    const x = ((p.x + t * p.vx + Math.sin(t * 0.7 + p.ph) * 28) % m.w + m.w) % m.w;
    const spanY = Math.max(200, m.h - (m.skyTop || 100));
    const y = (m.skyTop || 100) + (((p.y - (m.skyTop || 100) + t * p.vy) % spanY + spanY) % spanY);
    if (!inView(x - 16, y - 16, 32, 32)) continue;
    const pulse = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * p.sp + p.ph), 2);

    if (mode === 'night') {
      // Glowing fireflies (emerald/gold in jungle/village, warm ember in caves/city)
      const rgb = cave ? '255,180,95' : lush ? '195,255,130' : '255,215,105';
      const hex = cave ? '#ffb45f' : lush ? '#c3ff82' : '#ffd769';
      const sz = p.r * 9.5;
      ctx.globalAlpha = 0.42 * pulse;
      ctx.drawImage(glowSprite(rgb), x - sz / 2, y - sz / 2, sz, sz);
      ctx.globalAlpha = 0.85 * pulse;
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.arc(x, y, p.r * 0.65, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'dusk') {
      // Golden hour pollen / floating embers
      const rgb = cave ? '255,190,120' : '255,222,145';
      const hex = cave ? '#ffbe78' : '#ffde91';
      const sz = p.r * 7;
      ctx.globalAlpha = 0.28 * pulse;
      ctx.drawImage(glowSprite(rgb), x - sz / 2, y - sz / 2, sz, sz);
      ctx.globalAlpha = 0.55 * pulse;
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.arc(x, y, p.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Crisp sunlit motes in day mode
      ctx.globalAlpha = 0.22 * pulse;
      ctx.fillStyle = cave ? '#d8f4ff' : '#fff7dc';
      ctx.beginPath();
      ctx.arc(x, y, p.r * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// 4) Screen-space 2D volumetric god rays (soft diagonal light shafts).
export function drawGodRays(ctx, m) {
  if (!m || G.lowFx) return;
  const { W, H } = view;
  const mode = lightingMode();
  const cave = isCaveLike(m);
  const t = G.time;

  const baseA = mode === 'night' ? (cave ? 0.095 : 0.055) : mode === 'dusk' ? 0.085 : 0.065;
  const rgb = mode === 'night' || cave
    ? '175,215,255'
    : mode === 'dusk'
      ? '255,204,118'
      : '255,244,198';
  const ray = ensureRaySprite(rgb);
  if (!ray) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const parallax = (cam.x * 0.06) % 420;
  const tilt = 0.24; // gentle diagonal sun/moon angle
  const rayH = H * 1.25;
  for (let i = 0; i < 4; i++) {
    const cx = ((i * W * 0.34 - parallax + Math.sin(t * 0.25 + i * 1.4) * 38) % (W + 420) + (W + 420)) % (W + 420) - 210;
    const rw = 160 + (i % 2) * 90;
    const a = baseA * (0.72 + 0.28 * Math.sin(t * 0.6 + i * 2.1));
    ctx.save();
    ctx.translate(cx, -40);
    ctx.rotate(tilt);
    ctx.globalAlpha = clamp(a * 1.15, 0, 1);
    ctx.drawImage(ray, -rw, 0, rw * 2, rayH);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// 5) Quarter-res dynamic Dusk / Night lightmap with smooth carved radial illumination.
export function drawLightingPass(ctx, m) {
  const mode = lightingMode();
  if (!m || mode === 'day' || G.lowFx) return;
  const { W, H } = view;
  const lm = ensureLightmap(W, H);
  const ps = ensurePunchSprite();
  if (!lm || !ps) return;

  const { c, g, lw, lh, q } = lm;
  const t = G.time;

  // Fill darkness tint (dusk = soft warm-indigo cinema; night = deep midnight blue)
  const darkness = mode === 'night' ? 'rgba(8,15,34,0.58)' : 'rgba(26,16,36,0.22)';

  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.clearRect(0, 0, lw, lh);
  g.fillStyle = darkness;
  g.fillRect(0, 0, lw, lh);

  // Convert world coord to lightmap pixel coord and stamp pre-baked radial mask.
  g.globalCompositeOperation = 'destination-out';
  const punch = (wx, wy, worldRad, strength = 1.0) => {
    const sx = (W / 2 + (wx - cam.x) * cam.scale) / q;
    const sy = (H / 2 + (wy - cam.y) * cam.scale) / q;
    const r = (worldRad * cam.scale) / q;
    if (r <= 1 || sx + r < 0 || sx - r > lw || sy + r < 0 || sy - r > lh) return;
    g.globalAlpha = strength;
    g.drawImage(ps, sx - r, sy - r, r * 2, r * 2);
  };

  // Map torches, lamps, lanterns
  if (m.live) {
    ensureLiveLists(m);
    for (let i = 0; i < cachedLights.length; i++) {
      const L = cachedLights[i];
      const d = L.d;
      if (L.isTorch) punch(d.x, d.y - 6, 260 * flick(t, L.k), 1.0);
      else {
        const ly = d.ly != null ? d.ly : d.y + 21;
        punch(d.x, ly, 210, 0.92);
      }
    }
  }

  // Player & enemy clarity lights (keeps PvP 100% readable in Night mode!)
  for (let i = 0; i < G.soldiers.length; i++) {
    const s = G.soldiers[i];
    if (!s.alive) continue;
    const isMe = s === G.player;
    punch(s.x + s.w / 2, s.y + s.h / 2, isMe ? 300 : 190, isMe ? 0.96 : 0.78);
    if (s.jetting) punch(s.x + s.w / 2, s.y + s.h, 150, 0.85);
  }

  // Active bullets & explosions punch bright holes through darkness
  for (let i = 0; i < G.bullets.length; i++) {
    const b = G.bullets[i];
    punch(b.x, b.y, b.kind === 'flame' || b.kind === 'rocket' || b.kind === 'mortar' ? 140 : 65, 0.88);
  }
  for (let i = 0; i < G.particles.length; i++) {
    const p = G.particles[i];
    if (p.type === 'boom' || p.type === 'fireball' || p.type === 'flash') {
      punch(p.x, p.y, Math.max(90, p.size * 2.4), 1.0);
    }
  }
  g.globalAlpha = 1;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(c, 0, 0, W, H);
  ctx.restore();
}
