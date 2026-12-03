import { G, cam, view } from './state.js';
import { WEAPONS, NADES, NADE_TYPES, TEAM_COLORS, MATCH, BODY, MELEE, GUN_VIEW, BALI_BOON, CHAR_PERKS, zoomOf } from './config.js';
import { formatTime, clamp } from './util.js';
import { rayWall, boxPhys } from './physics.js';
import { curW, shoulder, weaponLabel, jetNozzles, isEnemy, nadeLaunch, nadeToThrow } from './combat.js';
import { standings } from './game.js';
import { trainingView } from './training.js';
import { catwalk } from './factory.js';
import { layoutButtons, sticks, STICK_R, isBtnDown, setHudButtons, mouseState, controlLayout, controls, hudBoxes } from './input.js';
import { drawTerrain } from './terrain.js';
import { drawShrine, drawDiya } from './temple.js';
import { drawBrazier } from './lanka.js';
import { drawGunSprite, drawGunFit, GUN_ART } from './guns.js';
import { IMG, CHARS, BOT_SKINS, tilePattern, SMOKE_FRAMES } from './sprites.js';
import { glowSprite, softSprite, scorchSprite, metalPattern, cratePattern, sandbagPattern, hazardPattern, trussPattern, backdrop, solidDeco, hexA, RES } from './art.js';

let ctx = null;
export function setContext(c) { ctx = c; }

// ---------- helpers ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const BODY_FONT = '"Barlow C", "Arial Narrow", ui-sans-serif, system-ui, sans-serif';

// Text is drawn with a hard dark outline rather than a soft shadow, so it stays sharp
// and readable over any part of the map. One semi-bold condensed weight, never heavy.
function text(str, x, y, size = 14, color = '#fff', align = 'left', weight = 700, shadow = true) {
  shadow = shadow !== 'none'; // every HUD label gets the outline; pass 'none' to skip it
  ctx.font = `600 ${Math.round(size * 1.12)}px ${BODY_FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (shadow) {
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = Math.max(1.6, size * 0.12);
    ctx.strokeStyle = 'rgba(10,14,18,0.92)';
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

const HP_RED = '#e5343d';
const PRANA_GOLD = '#f4b938';

// HUD panel: dark, mostly solid glass with a bold white rim, readable over any ground.
function hudPanel(x, y, w, h, r = 9) {
  ctx.fillStyle = 'rgba(24,30,36,0.55)';
  rr(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => clamp(Math.round(v + amt), 0, 255);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function glow(rgb, x, y, size, alpha = 1) {
  if (size <= 0 || alpha <= 0) return;
  ctx.globalAlpha = alpha;
  ctx.drawImage(glowSprite(rgb), x - size / 2, y - size / 2, size, size);
  ctx.globalAlpha = 1;
}

function inView(x, y, w, h, pad = 60) {
  const hw = cam.vw / 2 + pad;
  const hh = cam.vh / 2 + pad;
  return x + w > cam.x - hw && x < cam.x + hw && y + h > cam.y - hh && y < cam.y + hh;
}

// ---------- sky and backdrop ----------
const dust = [];
function drawSky() {
  const { W, H } = view;
  const bd = backdrop(G.map);
  const [top, mid, low] = bd.sky;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  if (bd.flat) return;
  // sun with layered glow
  const sx = W * 0.7 - (cam.x / G.map.w) * W * 0.08;
  const sy = H * 0.24 + (cam.y / G.map.h) * H * 0.08;
  const R = Math.min(W, H);
  glow('255,200,140', sx, sy, R * 1.8, 0.3);
  glow('255,225,185', sx, sy, R * 0.34, 0.55);
  glow('255,245,225', sx, sy, R * 0.09, 0.9);
  // drifting clouds
  const cw = bd.clouds.width * 2;
  const ch = bd.clouds.height * 2;
  const off = ((G.time * 6 + cam.x * 0.05) % cw + cw) % cw;
  for (let x = -off; x < W; x += cw) ctx.drawImage(bd.clouds, x, H * 0.08, cw, ch);
}

function drawBackdropLayers() {
  const { W, H } = view;
  const bd = backdrop(G.map);
  for (const L of bd.layers) {
    // Horizon anchored to the screen, with gentle vertical parallax.
    const ref = G.map.skyTop ? G.map.skyTop + (G.map.h - G.map.skyTop) * 0.6 : G.map.h * 0.6;
    // climbing above the base lets the skyline sink, opening up the sky
    const up = Math.min(0, cam.y - ref);
    const hy = H * L.hz - (cam.y - ref) * cam.scale * L.f * 0.35 - up * cam.scale * (0.55 - L.f * 0.5);
    ctx.save();
    ctx.translate(W / 2, hy);
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-cam.x * L.f, 0);
    const cw = L.canvas.width / (L.res || RES);
    const top = -(L.H - L.baseRow);
    ctx.drawImage(L.canvas, bd.x0, top, cw, L.H);
    ctx.fillStyle = L.fill;
    ctx.fillRect(bd.x0, top + L.H - 2, cw, 4000);
    ctx.restore();
  }
}

function drawDust(dt) {
  const { W, H } = view;
  if (G.lowFx) return;
  while (dust.length < 36) dust.push({ x: Math.random() * W, y: Math.random() * H, s: 0.6 + Math.random() * 1.8, v: 4 + Math.random() * 10, p: Math.random() * 6 });
  ctx.fillStyle = 'rgba(255,230,200,0.35)';
  for (const d of dust) {
    d.x += (d.v * 0.6) * dt;
    d.y += Math.sin(G.time + d.p) * 6 * dt;
    if (d.x > W + 4) { d.x = -4; d.y = Math.random() * H; }
    ctx.globalAlpha = 0.25 + 0.25 * Math.sin(G.time * 1.3 + d.p);
    ctx.fillRect(d.x, d.y, d.s, d.s);
  }
  ctx.globalAlpha = 1;
}

// ---------- arena ----------
const makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// City map: steel girders hung on cables instead of wooden planks.
function drawGirder(r) {
  ctx.strokeStyle = '#2e2f2e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(r.x + 8, r.y);
  ctx.lineTo(r.x + r.w / 2, r.y - 60);
  ctx.lineTo(r.x + r.w - 8, r.y);
  ctx.stroke();
  const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  g.addColorStop(0, '#e0743f');
  g.addColorStop(0.5, '#c0562a');
  g.addColorStop(1, '#8f3d1c');
  ctx.fillStyle = g;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  // flanges and web
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(r.x, r.y + 4, r.w, 2);
  ctx.fillRect(r.x, r.y + r.h - 6, r.w, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(r.x, r.y + 1, r.w, 1.5);
  ctx.fillStyle = '#f2d2b8';
  for (let x = r.x + 7; x < r.x + r.w - 4; x += 12) {
    ctx.beginPath();
    ctx.arc(x, r.y + r.h / 2, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#2e2f2e';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(r.x, r.y, r.w, r.h);
}

function drawPlanks() {
  const city = G.map && G.map.style === 'city';
  const factory = G.map && G.map.style === 'factory';
  const temple = G.map && (G.map.style === 'temple' || G.map.style === 'baoli');
  const lanka = G.map && G.map.style === 'lanka';
  const ocean = G.map && G.map.style === 'ocean';
  for (const r of G.solids) {
    if (!inView(r.x, r.y, r.w, r.h)) continue;
    if (city) { drawGirder(r); continue; }
    if (factory) { catwalk(ctx, r); continue; }
    if (lanka) {
      const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      g.addColorStop(0, '#f8d268');
      g.addColorStop(0.5, '#d89d2c');
      g.addColorStop(1, '#8c5412');
      ctx.fillStyle = g;
      rr(r.x, r.y, r.w, r.h, 3);
      ctx.fill();
      ctx.strokeStyle = '#2e2f2e';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = '#a22c24';
      for (let x = r.x + 14; x < r.x + r.w - 14; x += 28) ctx.fillRect(x, r.y + 4, 10, Math.max(3, r.h - 8));
      continue;
    }
    if (ocean) {
      // Weathered driftwood & coral stone pier bridge
      const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      g.addColorStop(0, '#c8b08a');
      g.addColorStop(1, '#826a48');
      ctx.fillStyle = g;
      rr(r.x, r.y, r.w, r.h, 3);
      ctx.fill();
      ctx.strokeStyle = '#2e2f2e';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = 'rgba(46,47,46,0.38)';
      for (let x = r.x + 20; x < r.x + r.w - 8; x += 22) ctx.fillRect(x, r.y + 1, 1.8, r.h - 2);
      continue;
    }
    if (temple) {
      const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      g.addColorStop(0, '#deb478');
      g.addColorStop(0.5, '#be8c4c');
      g.addColorStop(1, '#8c602e');
      ctx.fillStyle = g;
      rr(r.x, r.y, r.w, r.h, 3);
      ctx.fill();
      ctx.strokeStyle = '#2e2f2e';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,244,210,0.4)';
      ctx.fillRect(r.x + 2, r.y + 1.5, r.w - 4, 2);
      ctx.fillStyle = 'rgba(72,42,16,0.35)';
      for (let x = r.x + 22; x < r.x + r.w - 8; x += 26) ctx.fillRect(x, r.y + 2, 1.5, r.h - 4);
      continue;
    }
    // rope ends
    ctx.strokeStyle = '#4a3a26';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r.x + 6, r.y + 2);
    ctx.lineTo(r.x - 4, r.y - 30);
    ctx.moveTo(r.x + r.w - 6, r.y + 2);
    ctx.lineTo(r.x + r.w + 4, r.y - 30);
    ctx.stroke();
    for (let x = r.x; x < r.x + r.w; x += 24) {
      const w = Math.min(22, r.x + r.w - x);
      const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      g.addColorStop(0, '#b58a57');
      g.addColorStop(1, '#7a5634');
      ctx.fillStyle = g;
      ctx.fillRect(x, r.y, w, r.h);
      ctx.strokeStyle = '#3b2a18';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, r.y + 1, w - 2, r.h - 2);
    }
    ctx.strokeStyle = '#5a4128';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r.x, r.y + r.h / 2);
    ctx.lineTo(r.x + r.w, r.y + r.h / 2);
    ctx.stroke();
  }
}

// Smoke drifting from the factory's smokestacks.
function drawSmoke(m) {
  for (const [sx, sy] of m.smokers || []) {
    if (!inView(sx - 120, sy - 260, 300, 280)) continue;
    for (let i = 0; i < 7; i++) {
      const k = (G.time * 0.18 + i / 7) % 1;
      const x = sx + k * 90 + Math.sin(G.time * 0.9 + i * 2) * 6;
      const y = sy - 6 - k * 230;
      const rad = 10 + k * 34;
      ctx.fillStyle = `rgba(120,114,108,${(0.42 * (1 - k) * Math.min(1, k * 6)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// toxic sludge pools and jump pads (both the old arenas and terrain maps)
function drawHazards(m) {
  drawSmoke(m);
  // toxic sludge (skip ocean water hazards which are drawn by drawOcean)
  for (const hz of m.hazards || []) {
    if (m.seaY || !inView(hz.x, hz.y, hz.w, hz.h)) continue;
    const sg = ctx.createLinearGradient(0, hz.y, 0, hz.y + hz.h);
    sg.addColorStop(0, 'rgba(150,230,60,0.95)');
    sg.addColorStop(1, 'rgba(40,90,20,0.98)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(hz.x, hz.y + hz.h);
    for (let x = hz.x; x <= hz.x + hz.w; x += 16) ctx.lineTo(x, hz.y + 4 + Math.sin(x * 0.05 + G.time * 3) * 3);
    ctx.lineTo(hz.x + hz.w, hz.y + hz.h);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    for (let x = hz.x + 40; x < hz.x + hz.w; x += 120) glow('150,255,80', x, hz.y + 6, 160, 0.22 + 0.08 * Math.sin(G.time * 2 + x));
    // bubbles
    for (let k = 0; k < hz.w / 60; k++) {
      const bx = hz.x + ((k * 97 + G.time * 23 * (k % 3 + 1)) % hz.w);
      const ph = (G.time * 0.8 + k * 0.37) % 1;
      ctx.fillStyle = `rgba(210,255,140,${0.6 * (1 - ph)})`;
      ctx.beginPath();
      ctx.arc(bx, hz.y + hz.h - ph * (hz.h - 4), 1.5 + ph * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  // jump pads
  for (const pd of m.pads || []) {
    if (!inView(pd.x - 20, pd.y - 60, pd.w + 40, 70)) continue;
    ctx.fillStyle = '#2a3037';
    rr(pd.x - 4, pd.y - 7, pd.w + 8, 7, 2);
    ctx.fill();
    const pulse = 0.5 + 0.5 * Math.sin(G.time * 5 + pd.x);
    ctx.fillStyle = `rgba(120,240,255,${0.55 + 0.45 * pulse})`;
    ctx.fillRect(pd.x + 2, pd.y - 6, pd.w - 4, 2.5);
    ctx.globalCompositeOperation = 'lighter';
    glow('120,240,255', pd.x + pd.w / 2, pd.y - 8, 90, 0.35 + 0.2 * pulse);
    for (let k = 0; k < 3; k++) {
      const yy = pd.y - 14 - ((G.time * 40 + k * 14) % 42);
      ctx.strokeStyle = `rgba(150,245,255,${0.6 * (1 - ((G.time * 40 + k * 14) % 42) / 42)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pd.x + pd.w / 2 - 9, yy + 6);
      ctx.lineTo(pd.x + pd.w / 2, yy);
      ctx.lineTo(pd.x + pd.w / 2 + 9, yy + 6);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}

function drawWaterfalls(m) {
  for (const wf of m.waterfalls || []) {
    if (!inView(wf.x - 40, wf.y - 10, 80, wf.h + 40)) continue;
    const g = ctx.createLinearGradient(wf.x - 16, 0, wf.x + 16, 0);
    g.addColorStop(0, 'rgba(130,205,225,0.2)');
    g.addColorStop(0.5, 'rgba(200,240,252,0.65)');
    g.addColorStop(1, 'rgba(130,205,225,0.2)');
    ctx.fillStyle = g;
    ctx.fillRect(wf.x - 14, wf.y, 28, wf.h);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const sx = wf.x - 9 + i * 6;
      const off = (G.time * 120 + i * 37) % 36;
      for (let y = wf.y + off; y < wf.y + wf.h - 12; y += 36) {
        ctx.beginPath();
        ctx.moveTo(sx, y);
        ctx.lineTo(sx, Math.min(wf.y + wf.h, y + 14));
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(220,248,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(wf.x, wf.y + wf.h, 24 + Math.sin(G.time * 5) * 3, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWater(m) {
  if (m.seaY) {
    const x0 = Math.max(0, Math.floor(cam.x - cam.vw / 2 - 40));
    const x1 = Math.min(m.w, Math.ceil(cam.x + cam.vw / 2 + 40));
    const sy = m.seaY;
    // Deep ocean water with smooth wave crest and sunlit surface shimmer
    const wg = ctx.createLinearGradient(0, sy - 6, 0, sy + 95);
    wg.addColorStop(0, 'rgba(42,172,210,0.86)');
    wg.addColorStop(0.35, 'rgba(18,104,148,0.96)');
    wg.addColorStop(1, 'rgba(9,52,84,0.99)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(x0, m.h + 120);
    for (let x = x0; x <= x1; x += 24) ctx.lineTo(x, sy + Math.sin(x * 0.018 + G.time * 2.4) * 5 + Math.cos(x * 0.041 - G.time * 1.7) * 2.5);
    ctx.lineTo(x1, m.h + 120);
    ctx.closePath();
    ctx.fill();
    // Subtle deeper underwater wave bands
    ctx.strokeStyle = 'rgba(155,232,248,0.2)';
    ctx.lineWidth = 2;
    for (let row = 1; row <= 3; row++) {
      ctx.beginPath();
      for (let x = x0; x <= x1; x += 36) {
        const wy = sy + row * 28 + Math.sin(x * 0.014 + G.time * (1.8 - row * 0.3) + row) * 3.5;
        if (x === x0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    // Sunlit white seafoam crest
    ctx.strokeStyle = 'rgba(235,252,255,0.82)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 24) {
      const wy = sy + Math.sin(x * 0.018 + G.time * 2.4) * 5 + Math.cos(x * 0.041 - G.time * 1.7) * 2.5;
      if (x === x0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }
  const pools = Array.isArray(m.pool) ? m.pool : m.pool ? [m.pool] : [];
  for (const p of pools) {
    if (!inView(p.x, p.y - 12, p.w, p.h + 24)) continue;
    const pg = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
    pg.addColorStop(0, 'rgba(56,178,192,0.82)');
    pg.addColorStop(1, 'rgba(20,84,104,0.95)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + p.h);
    for (let x = p.x; x <= p.x + p.w; x += 16) ctx.lineTo(x, p.y + Math.sin(x * 0.04 + G.time * 2.6) * 2.2);
    ctx.lineTo(p.x + p.w, p.y + p.h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,250,255,0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = p.x; x <= p.x + p.w; x += 16) {
      const wy = p.y + Math.sin(x * 0.04 + G.time * 2.6) * 2.2;
      if (x === p.x) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }
}

function drawMorningRays(m) {
  if (!m.theme || !m.theme.morning) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let x = 220; x < m.w; x += 520) {
    if (!inView(x - 240, 0, 560, m.h)) continue;
    const rg = ctx.createLinearGradient(x, 0, x + 180, m.h * 0.85);
    rg.addColorStop(0, 'rgba(255,232,165,0.13)');
    rg.addColorStop(1, 'rgba(255,210,120,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(x - 60, 0);
    ctx.lineTo(x + 90, 0);
    ctx.lineTo(x + 340, m.h * 0.88);
    ctx.lineTo(x + 120, m.h * 0.88);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawTerrainArena() {
  const m = G.map;
  const hw = cam.vw / 2 + 40;
  const hh = cam.vh / 2 + 40;
  drawMorningRays(m);
  drawWaterfalls(m);
  if (m.shrine && inView(m.shrine.x - 100, m.shrine.y - 160, 200, 170)) {
    drawShrine(ctx, m.shrine.x, m.shrine.y, G.time);
  }
  drawTerrain(ctx, m, { x0: cam.x - hw, x1: cam.x + hw, y0: cam.y - hh, y1: cam.y + hh }, makeCanvas, 3);
  for (const d of m.diyas || []) {
    if (inView(d.x - 36, d.y - 40, 72, 48)) drawDiya(ctx, d.x, d.y, G.time);
  }
  for (const b of m.braziers || []) {
    if (inView(b.x - 48, b.y - 64, 96, 72)) drawBrazier(ctx, b.x, b.y, G.time);
  }
  drawPlanks();
  drawWater(m);
  drawHazards(m);
  const sc = scorchSprite();
  for (const d of G.decals) {
    if (!inView(d.x - 40, d.y - 40, 80, 80)) continue;
    if (d.kind === 'scorch') ctx.drawImage(sc, d.x - d.size, d.y - d.size * 0.22, d.size * 2, d.size * 0.5);
    else {
      ctx.fillStyle = 'rgba(30,24,18,0.75)';
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.size * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawArena() {
  const m = G.map;
  if (m.terrain) { drawTerrainArena(); return; }
  // clouds drifting in the open sky above the structure
  if (m.skyTop) {
    const cs = softSprite('255,255,255', 'cloud');
    for (let i = 0; i < 9; i++) {
      const w = 420 + (i % 3) * 160;
      const x = (((i * 613 + G.time * (8 + (i % 4) * 3)) % (m.w + 800)) + m.w + 800) % (m.w + 800) - 400;
      const y = 60 + ((i * 197) % Math.max(100, m.structureTop - 260));
      if (!inView(x - w / 2, y - 80, w, 160, 100)) continue;
      ctx.globalAlpha = 0.55;
      ctx.drawImage(cs, x - w / 2, y - w * 0.18, w, w * 0.36);
    }
    ctx.globalAlpha = 1;
  }
  // back wall behind the structure only, fading out into the sky
  const wallTop = m.skyTop ? Math.max(0, m.structureTop - 140) : 0;
  const fade = m.skyTop ? 220 : 0;
  ctx.fillStyle = (m.theme && m.theme.wall) || 'rgba(12,15,20,0.42)';
  ctx.fillRect(0, wallTop + fade, m.w, m.h - wallTop - fade);
  ctx.fillStyle = trussPattern(ctx);
  ctx.fillRect(0, wallTop + fade, m.w, m.h - wallTop - fade);
  if (fade) {
    ctx.save();
    const fg = ctx.createLinearGradient(0, wallTop, 0, wallTop + fade);
    fg.addColorStop(0, 'rgba(0,0,0,0)');
    fg.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.beginPath();
    ctx.rect(0, wallTop, m.w, fade);
    ctx.clip();
    ctx.globalAlpha = 1;
    // draw the faded band with a per-row alpha ramp
    for (let k = 0; k < 8; k++) {
      ctx.globalAlpha = (k + 1) / 9;
      const yy = wallTop + (fade * k) / 8;
      ctx.fillStyle = (m.theme && m.theme.wall) || 'rgba(12,15,20,0.42)';
      ctx.fillRect(0, yy, m.w, fade / 8 + 1);
      ctx.fillStyle = trussPattern(ctx);
      ctx.fillRect(0, yy, m.w, fade / 8 + 1);
    }
    ctx.restore();
  }

  // contact shadows cast onto the back wall
  for (const r of G.solids) {
    if (r.w > m.w * 0.9 || r.h > m.h * 0.9 || !inView(r.x, r.y, r.w, r.h + 30)) continue;
    const g = ctx.createLinearGradient(0, r.y + r.h, 0, r.y + r.h + 26);
    g.addColorStop(0, 'rgba(0,0,0,0.25)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(r.x + 6, r.y + r.h, r.w - 2, 26);
  }

  const metal = metalPattern(ctx);
  const crate = cratePattern(ctx);
  const deco = solidDeco(m);
  G.solids.forEach((r, i) => {
    if (!inView(r.x, r.y, r.w, r.h)) return;
    if (r.s === 4) {
      // storage tank / silo wall: vertical cylinder shading with weld bands
      const tg = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0);
      tg.addColorStop(0, '#2b3a3f');
      tg.addColorStop(0.3, '#7d959c');
      tg.addColorStop(0.55, '#4d6168');
      tg.addColorStop(1, '#1d282c');
      ctx.fillStyle = tg;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = metal;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      for (let y = r.y + 60; y < r.y + r.h - 10; y += 70) ctx.fillRect(r.x, y, r.w, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let y = r.y + 63; y < r.y + r.h - 10; y += 70) ctx.fillRect(r.x, y, r.w, 1);
      if (r.w > 120) {
        // hazard label band and rust streaks on big tanks
        ctx.fillStyle = hazardPattern(ctx);
        ctx.fillRect(r.x, r.y + r.h * 0.35, r.w, 10);
        ctx.fillStyle = 'rgba(120,58,26,0.3)';
        for (const st of deco[i]) ctx.fillRect(st.x, r.y + 12, st.w, Math.min(st.len * 3, r.h - 20));
      }
      ctx.fillStyle = '#9fb3b9';
      ctx.fillRect(r.x, r.y, r.w, 2);
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 1;
      ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
      return;
    }
    if (r.s === 5) {
      // horizontal pipe: cylinder shading with flanges
      const pg = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      pg.addColorStop(0, '#5b6b72');
      pg.addColorStop(0.3, '#b3c3c9');
      pg.addColorStop(0.6, '#56666d');
      pg.addColorStop(1, '#1f2a2f');
      ctx.fillStyle = pg;
      rr(r.x, r.y, r.w, r.h, r.h / 2.2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
      for (let x = r.x + 30; x < r.x + r.w - 20; x += 120) {
        ctx.fillStyle = pg;
        ctx.fillRect(x, r.y - 3, 9, r.h + 6);
        ctx.strokeRect(x + 0.5, r.y - 2.5, 8, r.h + 5);
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(x + 3.5, r.y + 2, 2, 2);
        ctx.fillRect(x + 3.5, r.y + r.h - 4, 2, 2);
      }
      ctx.fillStyle = 'rgba(120,58,26,0.25)';
      for (const st of deco[i]) ctx.fillRect(st.x, r.y + r.h * 0.55, st.w * 2, r.h * 0.4);
      return;
    }
    if (r.s === 3) {
      ctx.fillStyle = sandbagPattern(ctx);
      ctx.fillRect(r.x, r.y, r.w, r.h);
      const sg = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      sg.addColorStop(0, 'rgba(255,240,200,0.12)');
      sg.addColorStop(1, 'rgba(0,0,0,0.3)');
      ctx.fillStyle = sg;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      return;
    }
    const isCrate = r.s === 2;
    ctx.fillStyle = isCrate ? crate : metal;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    // form shading
    const sh = ctx.createLinearGradient(0, r.y, 0, r.y + Math.min(r.h, 140));
    sh.addColorStop(0, 'rgba(255,255,255,0.1)');
    sh.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = sh;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    // rust drips
    ctx.fillStyle = 'rgba(120,58,26,0.32)';
    for (const st of deco[i]) ctx.fillRect(st.x, r.y + 5, st.w, Math.min(st.len, r.h - 6));
    if (isCrate) {
      ctx.strokeStyle = 'rgba(30,16,6,0.6)';
      ctx.lineWidth = 3;
      ctx.strokeRect(r.x + 4, r.y + 6, r.w - 8, r.h - 10);
      if (r.h > 60) {
        ctx.beginPath();
        ctx.moveTo(r.x + 6, r.y + 8);
        ctx.lineTo(r.x + r.w - 6, r.y + r.h - 6);
        ctx.moveTo(r.x + r.w - 6, r.y + 8);
        ctx.lineTo(r.x + 6, r.y + r.h - 6);
        ctx.stroke();
      }
      // metal corner brackets
      ctx.fillStyle = '#7c8792';
      for (const [cx, cy] of [[r.x, r.y], [r.x + r.w - 10, r.y], [r.x, r.y + r.h - 10], [r.x + r.w - 10, r.y + r.h - 10]]) ctx.fillRect(cx, cy, 10, 10);
    }
    // top lip: bright edge catching the sky light, then a dark bevel
    if (r.s === 1) {
      ctx.fillStyle = hazardPattern(ctx);
      ctx.fillRect(r.x, r.y, r.w, 7);
    } else {
      ctx.fillStyle = isCrate ? '#c9a070' : '#e2e9ef';
      ctx.fillRect(r.x, r.y, r.w, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(r.x, r.y + 2, r.w, 2);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(r.x, r.y + r.h - 3, r.w, 3);
    ctx.strokeStyle = 'rgba(10,14,18,0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
  });

  drawHazards(m);

  // decals: scorch marks and bullet holes
  const sc = scorchSprite();
  for (const d of G.decals) {
    if (!inView(d.x - 40, d.y - 40, 80, 80)) continue;
    if (d.kind === 'scorch') ctx.drawImage(sc, d.x - d.size, d.y - d.size * 0.22, d.size * 2, d.size * 0.5);
    else {
      ctx.fillStyle = 'rgba(10,10,12,0.75)';
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.size * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(d.x - d.size * 0.5, d.y + d.size * 0.4, d.size, 1);
    }
  }
}

// ---------- weapons ----------
// Original weapon silhouettes. Grip at the origin, muzzle toward +x at about WEAPONS[key].len.
const GM = '#2a3037'; // gunmetal
const GM2 = '#3d454f';
const OUT = 'rgba(6,8,10,0.85)';

function poly(pts, fill, s, stroke = true) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0] * s, pts[0][1] * s);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] * s, pts[i][1] * s);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = OUT;
    ctx.lineWidth = Math.max(0.6, 0.8 * s);
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function box(x, y, w, h, fill, s, r = 0.8) {
  rr(x * s, y * s, w * s, h * s, r * s);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = OUT;
  ctx.lineWidth = Math.max(0.6, 0.8 * s);
  ctx.stroke();
}

function shine(x, y, w, s, a = 0.28) {
  ctx.fillStyle = `rgba(255,255,255,${a})`;
  ctx.fillRect(x * s, y * s, w * s, Math.max(0.6, 0.8 * s));
}

function metalGrad(y0, y1, s, top, bottom) {
  const g = ctx.createLinearGradient(0, y0 * s, 0, y1 * s);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  return g;
}

export function drawGun(key, s = 1) {
  drawGunSprite(ctx, key, s);
  if (key === 'flamer') {
    ctx.globalCompositeOperation = 'lighter';
    glow('110,170,255', (WEAPONS.flamer.len + 3) * s, 0, 7 * s, 0.6 + 0.4 * Math.sin(G.time * 18));
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ---------- soldier ----------
function groundBelow(x, feet) {
  if (!G.map) return Infinity;
  const t = rayWall(x, feet + 1, 0, 230);
  return t < 1 ? feet + 1 + 230 * t : Infinity;
}


const RIG = 0.5; // sprite pixels to world units for character parts
const ARM_DROP = GUN_VIEW.drop;
const GUN_HELD = GUN_VIEW.scale;

// Player is always the soldier; bots get one of the other characters, fixed by name.
let menuSkin = CHARS[0];
export function setMenuSkin(k) { if (CHARS.includes(k)) menuSkin = k; }
function skinOf(s) {
  if (!s.bot) return CHARS.includes(s.skin) ? s.skin : s.preview ? menuSkin : CHARS[0];
  let h = 0;
  for (const ch of s.name || '') h = (h * 31 + ch.charCodeAt(0)) | 0;
  return BOT_SKINS[Math.abs(h) % BOT_SKINS.length];
}

// Arm sprite stretched from the shoulder to a target point, with the hand sprite on the end.
function spriteArm(skin, x0, y0, x1, y1, fist = 1) {
  const arm = IMG[`${skin}.arm`];
  const hand = IMG[`${skin}.hand`];
  const d = Math.max(4, Math.hypot(x1 - x0, y1 - y0));
  const aw = arm.width * RIG;
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2);
  ctx.drawImage(arm, -aw / 2, -2, aw, d + 2);
  ctx.restore();
  const hw = hand.width * RIG * fist;
  const hh = hand.height * RIG * fist;
  ctx.drawImage(hand, x1 - hw / 2, y1 - hh / 2, hw, hh);
}

// Golden wind swirl under the feet during the vanara leap.
function drawThrusters(s) {
  const k = s.thrust;
  if (k <= 0.03) return;
  const cx = s.x + s.w / 2;
  const fy = s.y + s.h + 2;
  const t = G.time;
  ctx.save();
  ctx.translate(cx, fy);
  ctx.rotate(-s.thrustAng * 0.6);
  ctx.globalCompositeOperation = 'lighter';
  glow('255,210,95', 0, 2, 30 * k, 0.35 * k);
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 3; i++) {
    const phase = t * 11 + i * 2.1;
    const rx = (10 + i * 4.5) * (0.75 + 0.25 * k);
    const ry = 3.2 + i * 1.1;
    const yy = i * 4.2 + (Math.sin(phase) * 1.2);
    ctx.strokeStyle = i === 0 ? `rgba(255,244,185,${0.85 * k})` : `rgba(244,185,56,${(0.75 - i * 0.18) * k})`;
    ctx.lineWidth = 2.4 - i * 0.45;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const start = phase % (Math.PI * 2);
    ctx.ellipse(0, yy, rx, ry, 0, start, start + Math.PI * 1.25);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSoldier(s) {
  const cx = s.x + s.w / 2;
  const feet = s.y + s.h;
  const f = s.facing;
  const crouch = s.crouch;
  const t = G.time;
  const phaseId = (s.id || 0) * 1.7;

  // ground shadow
  const gy = groundBelow(cx, feet);
  if (gy < Infinity) {
    const d = gy - feet;
    const a = clamp(1 - d / 220, 0, 1) * 0.45;
    if (a > 0.02) {
      ctx.fillStyle = `rgba(0,0,0,${a})`;
      ctx.beginPath();
      ctx.ellipse(cx, gy + 1, 14 * (1 - d / 600), 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // soft dark backing so the silhouette separates from busy terrain and sky
  if (!s.preview) {
    const by = feet - s.h * 0.55;
    const rg = ctx.createRadialGradient(cx, by, 2, cx, by, 30);
    rg.addColorStop(0, 'rgba(8,10,14,0.22)');
    rg.addColorStop(1, 'rgba(8,10,14,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(cx - 30, by - 30, 60, 60);
  }

  const w = curW(s);
  const shotAgo = t - (s.lastShot ?? -9);
  const shotDur = w ? Math.min(0.2, Math.max(0.08, WEAPONS[w.key].rate * 0.85)) : 0.14;
  const shotK = shotAgo >= 0 && shotAgo < shotDur ? Math.pow(1 - shotAgo / shotDur, 1.5) : 0;

  ctx.save();
  if (s.spawnProt > 0 && Math.floor(t * 12) % 2 === 0) ctx.globalAlpha = 0.5;
  const skin = skinOf(s);
  const part = (k) => IMG[`${skin}.${k}`];

  // pose, in sprite pixels: feet at 0, up is negative
  const moving = s.onGround && Math.abs(s.vx) > 20;
  const ph = s.walk;
  const breath = Math.sin(t * 2.8 + phaseId);
  let legs;
  if (crouch) legs = [1.12, 0.72];
  else if (!s.onGround) {
    const leap = (s.thrust || 0) * 0.22;
    legs = [0.72 + leap + Math.sin(t * 8 + phaseId) * 0.09, -0.42 - leap + Math.cos(t * 7 + phaseId) * 0.07];
  } else if (moving) {
    const k = Math.min(1, Math.abs(s.vx) / 200);
    legs = [Math.sin(ph) * 0.82 * k, Math.sin(ph + Math.PI) * 0.82 * k];
  } else {
    legs = [0.16 + breath * 0.02, -0.15 - breath * 0.02];
  }
  const bob = moving ? Math.abs(Math.sin(ph)) * 4.2 : breath * 1.35;
  const drop = crouch ? 22 : (s.jetting && s.onGround ? 4 : 0);
  const hipY = -21 + drop * 0.45;
  const meleeLean = s.meleeAnim > 0 ? ((1 - s.meleeAnim / MELEE.anim) < 0.26 ? -0.16 : 0.22) : 0;
  const bodyLean = (s.lean * f) - shotK * 0.08 + meleeLean;

  ctx.translate(cx, feet);
  ctx.scale(f * RIG, RIG);
  ctx.translate(0, hipY);
  ctx.rotate(bodyLean);
  ctx.translate(0, -hipY);

  const body = part('body_front');
  const by = -46 + drop - bob * 0.55;
  // Vanaras visibly carry their royal gada (sota) strapped diagonally across the back when another weapon is in hand.
  if (CHARS.includes(skin) && (!w || w.key !== 'gada') && s.meleeAnim <= 0) {
    const backScale = skin === 'bali' ? 1.12 : skin === 'angad' ? 0.88 : 0.98;
    ctx.save();
    ctx.translate(-3, by + 22);
    ctx.rotate(-2.15);
    drawGun('gada', backScale);
    ctx.restore();
  }
  const tail = part('tail');
  if (tail && tail.width) {
    // Vanara tail drawn behind the torso, streaming during movement and the leap.
    const speedK = Math.min(1, Math.hypot(s.vx, s.vy) / 260);
    const wag = !s.onGround
      ? -0.5 - Math.min(0.45, (s.thrust || 0) * 0.35) + Math.sin(t * 10 + phaseId) * 0.14
      : moving
        ? -0.25 + Math.sin(ph * 1.2) * 0.22 * speedK
        : Math.sin(t * 2.6 + phaseId) * 0.18 + Math.sin(t * 5.2 + phaseId) * 0.05;
    ctx.save();
    ctx.translate(-body.width / 2 + 5, by + body.height - 6);
    ctx.rotate(wag);
    ctx.drawImage(tail, -tail.width + 4, -tail.height * 0.65, tail.width, tail.height);
    ctx.restore();
  }
  // Flowing waist sash ribbon (shows player/team color cleanly without covering the dhoti)
  if (!s.preview || s.color) {
    const fl = Math.sin(t * 7 + phaseId) * (moving || !s.onGround ? 3.5 : 1.6);
    const stretch = (moving || !s.onGround) ? 14 : 9;
    ctx.save();
    ctx.fillStyle = s.color;
    ctx.strokeStyle = '#15171c';
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-body.width / 2 + 7, by + body.height - 9);
    ctx.quadraticCurveTo(-body.width / 2 - stretch * 0.4, by + body.height - 5 + fl, -body.width / 2 - stretch, by + body.height + 2 + fl * 1.4);
    ctx.lineTo(-body.width / 2 - stretch + 3, by + body.height + 7 + fl * 1.2);
    ctx.quadraticCurveTo(-body.width / 2 - stretch * 0.3, by + body.height - 1 + fl * 0.6, -body.width / 2 + 7, by + body.height - 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  for (const [i, hx] of [[1, -7], [0, 7]]) {
    const leg = part('leg');
    ctx.save();
    ctx.translate(hx, hipY);
    ctx.rotate(-legs[i]);
    ctx.drawImage(leg, -leg.width / 2, -2, leg.width, leg.height);
    ctx.restore();
  }
  ctx.drawImage(body, -body.width / 2, by, body.width, body.height);
  const hurtNow = t - s.lastHurt < 0.3;
  const head = part(hurtNow ? 'head_hurt' : (s.fireCD > 0 || s.meleeAnim > 0) ? 'head_focus' : 'head');
  const headTilt = moving ? Math.sin(ph) * 0.04 : breath * 0.03 - shotK * 0.08;
  ctx.save();
  ctx.translate(3, by + 6 - bob * 0.3);
  ctx.rotate(headTilt);
  ctx.drawImage(head, -head.width / 2, -head.height + 2, head.width, head.height);
  ctx.restore();
  ctx.restore();

  // arms + weapon in world space (two-handed grip); the sprite shoulder sits on the body,
  // a little below the gameplay shoulder that bullets come from
  const gs = shoulder(s);
  const sh = { x: gs.x, y: gs.y + ARM_DROP - bob * 0.25 * RIG };
  const a = s.aim + (s.reloadT > 0 ? f * 0.45 : 0) - f * shotK * 0.11;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const kickScale = w ? clamp(WEAPONS[w.key].kick / 22, 0.7, 2.2) : 1;
  const recoil = shotK * 4.5 * kickScale;
  const isBow = w && ['smg', 'assault', 'akm', 'sniper', 'rocket', 'rail'].includes(w.key);
  const isSling = w && w.key === 'pistol';
  const isDisc = w && w.key === 'chakra';
  const isGada = w && w.key === 'gada';
  const holdDist = isBow ? 15 : isDisc ? 13 : isGada ? 11 : 9;
  const gx = sh.x + dx * (holdDist - recoil);
  const gy2 = sh.y + 2 + dy * (holdDist - recoil);
  const len = (w ? WEAPONS[w.key].len : 14) * GUN_HELD;
  const fgx = isBow
    ? gx - dx * (8.5 - shotK * 5.5)
    : isSling
      ? gx - dx * (5.5 - shotK * 3.5)
      : isDisc || isGada
        ? sh.x - f * 7
        : gx + dx * len * 0.52;
  const fgy = isBow
    ? gy2 - dy * (8.5 - shotK * 5.5)
    : isSling
      ? gy2 - dy * (5.5 - shotK * 3.5)
      : isDisc || isGada
        ? sh.y + 6
        : gy2 + dy * len * 0.52;
  const offW = s.dual ? s.weapons[1 - s.cur] : null;
  ctx.save();
  if (s.spawnProt > 0 && Math.floor(t * 12) % 2 === 0) ctx.globalAlpha = 0.5;
  if (s.meleeAnim > 0) {
    // Heavy 2-phase gada swing: wind-up behind shoulder into a sweeping golden smash.
    const k = 1 - s.meleeAnim / MELEE.anim;
    const wind = k < 0.26;
    const sw = wind ? k / 0.26 : (k - 0.26) / 0.74;
    const ext = wind ? -0.3 * sw : Math.sin(Math.min(1, sw * 1.15) * Math.PI);
    const am = Math.atan2(Math.sin(s.aim), Math.cos(s.aim));
    const pa = f > 0 ? clamp(am, -0.35, 0.35) : am > 0 ? Math.max(am, Math.PI - 0.35) : Math.min(am, -Math.PI + 0.35);
    const hx = sh.x - f * 3 - Math.cos(a) * Math.max(0, ext) * 4;
    const hy = sh.y + 5;
    const ga = a + f * (0.55 * Math.max(0, ext) + 0.14);
    spriteArm(skin, sh.x - f * 3, sh.y, hx, hy);
    if (w && w.key !== 'gada') {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(ga);
      if (Math.cos(ga) < 0) ctx.scale(1, -1);
      drawGun(w.key, GUN_HELD);
      ctx.restore();
    }
    const reach = 8 + 19 * ext;
    const fx2 = sh.x + Math.cos(pa) * reach;
    const fy2 = sh.y + 1 + Math.sin(pa) * reach;
    const swingA = pa + f * (wind ? -1.45 * sw : -1.45 + Math.min(1, sw * 1.15) * 2.55);
    if (!wind && sw < 0.85) {
      const alpha = Math.sin(Math.min(1, sw / 0.85) * Math.PI);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255,208,72,${0.85 * alpha})`;
      ctx.lineWidth = 7 * alpha;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(sh.x, sh.y, 28, swingA - f * 0.95, swingA + f * 0.15, f < 0);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,250,210,${0.95 * alpha})`;
      ctx.lineWidth = 2.6 * alpha;
      ctx.beginPath();
      ctx.arc(sh.x, sh.y, 29, swingA - f * 0.7, swingA + f * 0.18, f < 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(fx2, fy2);
    ctx.rotate(swingA);
    if (Math.cos(swingA) < 0) ctx.scale(1, -1);
    drawGun('gada', GUN_HELD * (skin === 'bali' ? 1.4 : 1.25));
    ctx.restore();
    spriteArm(skin, sh.x + f * 1, sh.y, fx2, fy2, 1.3);
  } else {
  if (offW) {
    // second gun held in the back hand, slightly lower
    const ogx = sh.x + dx * 8 - f * 2;
    const ogy = sh.y + 6 + dy * 8;
    spriteArm(skin, sh.x - f * 3, sh.y, ogx, ogy);
    ctx.save();
    ctx.translate(ogx, ogy);
    ctx.rotate(a);
    if (dx < 0) ctx.scale(1, -1);
    drawGun(offW.key, GUN_HELD);
    ctx.restore();
  } else {
    // back arm to the foregrip / draw hand
    spriteArm(skin, sh.x - f * 3, sh.y, fgx, fgy);
  }
  const gadaAng = isGada ? a - f * (s.preview ? 0.82 : 0.68) : a;
  ctx.save();
  ctx.translate(gx, gy2);
  ctx.rotate(gadaAng);
  if (Math.cos(gadaAng) < 0) ctx.scale(1, -1);
  if (w) drawGun(w.key, isGada ? GUN_HELD * (skin === 'bali' ? 1.28 : 1.15) : GUN_HELD);
  ctx.restore();
  spriteArm(skin, sh.x + f * 1, sh.y, gx, gy2);
  }
  ctx.restore();

  drawThrusters(s);

  // Bali's golden Bal aura when active
  if (s.balT > 0) {
    ctx.globalCompositeOperation = 'lighter';
    glow('255,210,70', cx, s.y + s.h / 2, 58, 0.42 + 0.14 * Math.sin(t * 10));
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = `rgba(255,222,95,${0.55 + 0.25 * Math.sin(t * 10)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, s.y + s.h / 2, 18, 26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // hit flash
  if (t - s.lastHurt < 0.1) {
    ctx.globalCompositeOperation = 'lighter';
    glow('255,245,200', cx, s.y + s.h / 2, 54, 0.65);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (s.burnT > 0) {
    ctx.globalCompositeOperation = 'lighter';
    glow('255,120,40', cx, s.y + s.h / 2, 50, 0.45);
    ctx.globalCompositeOperation = 'source-over';
  }

  // shoved: speed lines trailing behind the flying body
  if (s.stunT > 0) {
    const sp = Math.hypot(s.vx, s.vy);
    if (sp > 80) {
      const ux = s.vx / sp;
      const uy = s.vy / sp;
      const a = Math.min(1, s.stunT / 0.35);
      ctx.strokeStyle = `rgba(255,255,255,${0.75 * a})`;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const oy = (i - 2) * 8;
        const ox = -uy * oy;
        const oyy = ux * oy;
        const L = 18 + (i % 2) * 14 + sp * 0.04;
        const bx = cx + ox - ux * 14;
        const by = s.y + s.h / 2 + oyy - uy * 14;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx - ux * L, by - uy * L);
      }
      ctx.stroke();
    }
  }

  if (s !== G.player && !s.preview) {
    const friendly = G.mode === 'tdm' && G.player && s.team === G.player.team;
    const top = s.y - (crouch ? 14 : 10);
    ctx.font = `600 11px ${BODY_FONT}`;
    const tw = ctx.measureText(s.name).width + 10;
    ctx.fillStyle = 'rgba(8,10,14,0.55)';
    rr(cx - tw / 2, top - 22, tw, 13, 6);
    ctx.fill();
    text(s.name, cx, top - 15.5, 10, friendly ? '#bfe0ff' : '#ffffff', 'center', 700, false);
    if (s.hp < s.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(cx - 15, top - 7, 30, 3.5);
      const f = s.hp / s.maxHp;
      ctx.fillStyle = f > 0.5 ? '#6fe08a' : f > 0.25 ? '#ffd25a' : '#ff5a4a';
      ctx.fillRect(cx - 15, top - 7, 30 * clamp(s.hp / s.maxHp, 0, 1), 3.5);
    }
  }
}

// ---------- pickups ----------
function drawItems() {
  for (const sp of G.spots) {
    if (!inView(sp.x - 30, sp.y - 50, 60, 60)) continue;
    // pedestal
    ctx.fillStyle = '#2c333b';
    rr(sp.x - 15, sp.y - 4, 30, 4, 1.5);
    ctx.fill();
    const lit = sp.active;
    const col = sp.kind === 'weapon' ? '120,220,255' : sp.kind === 'health' ? '110,255,150' : '255,210,100';
    ctx.fillStyle = lit ? `rgba(${col},0.9)` : 'rgba(120,120,120,0.4)';
    ctx.fillRect(sp.x - 11, sp.y - 4, 22, 1.5);
    if (!lit) {
      // respawn progress
      const k = 1 - sp.timer / sp.respawn;
      ctx.fillStyle = `rgba(${col},0.5)`;
      ctx.fillRect(sp.x - 11, sp.y - 4, 22 * k, 1.5);
      continue;
    }
    const bob = Math.sin(G.time * 3 + sp.x) * 3;
    const y = sp.y - 18 + bob;
    ctx.globalCompositeOperation = 'lighter';
    glow(col, sp.x, y, 58, 0.35 + 0.1 * Math.sin(G.time * 4 + sp.x));
    glow(col, sp.x, sp.y - 3, 34, 0.5);
    ctx.globalCompositeOperation = 'source-over';
    if (sp.kind === 'weapon') {
      ctx.save();
      ctx.translate(sp.x - WEAPONS[sp.key].len * 0.45, y);
      drawGun(sp.key, 0.95);
      ctx.restore();
    } else if (sp.kind === 'health') {
      const g = ctx.createLinearGradient(0, y - 9, 0, y + 9);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#b9c6cf');
      ctx.fillStyle = g;
      rr(sp.x - 11, y - 9, 22, 18, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#23a85a';
      ctx.fillRect(sp.x - 2.5, y - 6, 5, 12);
      ctx.fillRect(sp.x - 6, y - 2.5, 12, 5);
    } else {
      const g = ctx.createLinearGradient(0, y - 8, 0, y + 8);
      g.addColorStop(0, '#7d7a45');
      g.addColorStop(1, '#4b4a2a');
      ctx.fillStyle = g;
      rr(sp.x - 12, y - 8, 24, 16, 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = '#e8c45a';
        ctx.fillRect(sp.x - 7 + i * 5, y - 4, 3, 8);
        ctx.fillStyle = '#b08a3a';
        ctx.fillRect(sp.x - 7 + i * 5, y - 4, 3, 2);
      }
    }
  }
  for (const d of G.drops) {
    if (!inView(d.x - 20, d.y - 20, 40, 40)) continue;
    ctx.save();
    if (d.life < 4 && Math.floor(d.life * 8) % 2 === 0) ctx.globalAlpha = 0.4;
    ctx.globalCompositeOperation = 'lighter';
    glow('120,220,255', d.x, d.y, 36, 0.25);
    ctx.globalCompositeOperation = 'source-over';
    ctx.translate(d.x - WEAPONS[d.key].len * 0.4, d.y);
    drawGun(d.key, 0.9);
    ctx.restore();
  }
}

// ---------- projectiles and effects ----------
const TRACER_LEN = { pistol: 34, smg: 40, assault: 50, akm: 52, shotgun: 22, sniper: 130 };
// Sprite drawn centred at its anchor along angle a; ax is the anchor across its length (0 = base, 0.5 = middle).
function spriteAt(im, x, y, a, len, thick, ax = 0.5) {
  if (!im || im.stub || !im.width) return;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.drawImage(im, -len * ax, -thick / 2, len, thick);
  ctx.restore();
}
// Where to draw a projectile so it visibly leaves the gun: hidden until it passes the muzzle,
// then eased from the barrel line onto its true path. Returns null while still inside the gun.
const EASE = 160;
function seen(b) {
  const sp = Math.hypot(b.vx, b.vy) || 1;
  const ux = b.vx / sp;
  const uy = b.vy / sp;
  if (b.mx == null) return { x: b.x, y: b.y, ux, uy, out: Infinity };
  const rx = b.mx - b.x;
  const ry = b.my - b.y;
  const out = -(rx * ux + ry * uy); // distance travelled past the muzzle
  if (out <= 0) return null;
  const side = rx * -uy + ry * ux; // barrel line offset from the true path
  const k = Math.max(0, 1 - out / EASE) * side;
  return { x: b.x - uy * k, y: b.y + ux * k, ux, uy, out };
}
function drawProjectiles() {
  ctx.globalCompositeOperation = 'lighter';
  for (const b0 of G.bullets) {
    const v = seen(b0);
    if (!v) continue;
    const b = { ...b0, x: v.x, y: v.y };
    if (b.kind === 'flame') {
      const k = b.life / WEAPONS.flamer.life;
      const rad = 6 + (1 - k) * 11;
      glow(k > 0.5 ? '255,200,90' : '255,110,40', b.x, b.y, rad * 3.2, 0.55 + 0.35 * k);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = Math.min(1, k * 1.4);
      ctx.fillStyle = k > 0.65 ? '#fff2a0' : k > 0.3 ? '#ff8b26' : '#d63e18';
      ctx.beginPath();
      ctx.arc(b.x, b.y, rad, 0, Math.PI * 2);
      ctx.fill();
      if (k > 0.4) {
        ctx.fillStyle = '#fffce0';
        ctx.beginPath();
        ctx.arc(b.x, b.y, rad * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'lighter';
    } else if (b.kind === 'rocket') {
      glow('255,155,55', b.x, b.y, 46, 0.9);
    } else if (b.kind === 'chakra') {
      glow('255,220,90', b.x, b.y, 34, 0.7);
      // Spinning golden energy arcs around the Chakra
      ctx.strokeStyle = 'rgba(255,232,120,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 13, G.time * 24, G.time * 24 + Math.PI * 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(b.x, b.y, 13, G.time * 24 + Math.PI, G.time * 24 + Math.PI * 1.85);
      ctx.stroke();
    } else if (b.kind === 'gada') {
      const ang = Math.atan2(b.vy, b.vx);
      glow('255,210,75', b.x, b.y, 44, 0.72);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(ang);
      ctx.strokeStyle = 'rgba(255,212,72,0.92)';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-8, 0, 22, -0.95, 0.95);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,250,210,0.95)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-6, 0, 22, -0.75, 0.75);
      ctx.stroke();
      ctx.restore();
    } else if (b.kind === 'trishul') {
      glow('190,235,255', b.x, b.y, 28, 0.6);
      const ang = Math.atan2(b.vy, b.vx);
      ctx.strokeStyle = 'rgba(180,235,255,0.55)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - Math.cos(ang) * 44, b.y - Math.sin(ang) * 44);
      ctx.stroke();
    } else if (b.key === 'pistol' || b.key === 'shotgun') {
      // Thrown stones (Gulel / Shila Varsha) with spin and crisp wind streak
      const ang = Math.atan2(b.vy, b.vx);
      const r = b.key === 'pistol' ? 3.8 : 3.0;
      ctx.strokeStyle = 'rgba(255,236,190,0.4)';
      ctx.lineWidth = b.key === 'pistol' ? 2 : 1.5;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - Math.cos(ang) * 18, b.y - Math.sin(ang) * 18);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(G.time * 18 + b.x * 0.1);
      ctx.fillStyle = '#929aa4';
      ctx.strokeStyle = '#15171c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(r, -r * 0.3);
      ctx.lineTo(r * 0.2, -r);
      ctx.lineTo(-r, -r * 0.4);
      ctx.lineTo(-r * 0.7, r * 0.8);
      ctx.lineTo(r * 0.6, r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.globalCompositeOperation = 'lighter';
    } else {
      // Arrows (Baan Varsha, Dhanush, Vajra Dhanush, Maha Dhanush)
      const heavy = b.key === 'sniper' || b.key === 'akm';
      const ang = Math.atan2(b.vy, b.vx);
      const len = b.key === 'sniper' ? 30 : 22;
      const trail = b.key === 'sniper' ? 56 : b.key === 'akm' ? 34 : 24;
      if (b.key === 'sniper' || b.key === 'akm') {
        glow(b.key === 'sniper' ? '255,220,110' : '255,195,90', b.x, b.y, b.key === 'sniper' ? 22 : 14, b.key === 'sniper' ? 0.65 : 0.4);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(ang);
      // Aerodynamic wind trail
      ctx.strokeStyle = b.key === 'sniper' ? 'rgba(255,225,130,0.68)' : b.key === 'akm' ? 'rgba(255,215,120,0.45)' : 'rgba(255,245,215,0.34)';
      ctx.lineWidth = b.key === 'sniper' ? 2.6 : heavy ? 2 : 1.5;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(-len - trail, 0);
      ctx.stroke();
      // Shaft
      ctx.strokeStyle = '#c48038';
      ctx.lineWidth = heavy ? 2.6 : 2;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();
      // Feathers
      ctx.fillStyle = b.key === 'sniper' ? '#ffd25a' : b.key === 'akm' ? '#ff9838' : '#de4230';
      ctx.beginPath();
      ctx.moveTo(-len + 2, 0);
      ctx.lineTo(-len - 5, -3.6);
      ctx.lineTo(-len + 7, -1.2);
      ctx.lineTo(-len - 5, 3.6);
      ctx.closePath();
      ctx.fill();
      // Arrowhead
      ctx.fillStyle = heavy ? '#ffe888' : '#e6eef6';
      ctx.strokeStyle = '#15171c';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(-3.5, -3.6);
      ctx.lineTo(-1, 0);
      ctx.lineTo(-3.5, 3.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.globalCompositeOperation = 'lighter';
    }
  }
  for (const b of G.beams) {
    const k = b.t / b.max;
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(80,220,255,${0.35 * k})`;
    ctx.lineWidth = 12 * k + 2;
    ctx.beginPath();
    ctx.moveTo(b.x0, b.y0);
    ctx.lineTo(b.x1, b.y1);
    ctx.stroke();
    ctx.strokeStyle = `rgba(230,255,255,${k})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    glow('120,240,255', b.x1, b.y1, 50 * k, k);
  }
  ctx.globalCompositeOperation = 'source-over';

  for (const b of G.bullets) {
    if (b.kind !== 'rocket' && b.kind !== 'chakra' && b.kind !== 'trishul') continue;
    const v = seen(b);
    if (!v) continue;
    ctx.save();
    ctx.translate(v.x, v.y);
    if (b.kind === 'chakra') {
      ctx.rotate(G.time * 24);
      const im = IMG.gun_chakra;
      if (im && !im.stub && im.width) ctx.drawImage(im, -12, -12, 24, 24);
    } else if (b.kind === 'trishul') {
      ctx.rotate(Math.atan2(b.vy, b.vx));
      const im = IMG.gun_trishul;
      if (im && !im.stub && im.width) ctx.drawImage(im, -28, -6.5, 36, 13);
    } else {
      // Agni Baan blazing fire arrow
      ctx.rotate(Math.atan2(b.vy, b.vx));
      ctx.strokeStyle = '#9e5c24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(2, 0);
      ctx.stroke();
      ctx.fillStyle = '#ff6a22';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.quadraticCurveTo(2, -6, -4, -3.5);
      ctx.quadraticCurveTo(0, 0, -4, 3.5);
      ctx.quadraticCurveTo(2, 6, 10, 0);
      ctx.fill();
      ctx.fillStyle = '#fff098';
      ctx.beginPath();
      ctx.ellipse(3, 0, 4, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (const n of G.nades) {
    const sp = Math.hypot(n.vx, n.vy);
    if (!n.stuck && sp > 120) {
      // faint motion trail behind a flying grenade
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 1; i <= 4; i++) glow('255,240,210', n.x - n.vx * 0.012 * i, n.y - n.vy * 0.012 * i, 9 - i * 1.5, 0.18);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(n.type === 'prox' && n.stuck ? 0 : n.spin);
    const im = IMG[`nade_${n.type}`];
    if (im && !im.stub && im.width) {
      const nh = n.type === 'prox' ? 14 : 19;
      const nw = (im.width / im.height) * nh;
      ctx.drawImage(im, -nw / 2, -nh / 2, nw, nh);
    }
    ctx.restore();
    if (n.type !== 'prox' && n.fuse > 0) {
      // fizzing fuse, then a red warning blink that speeds up near the end
      ctx.globalCompositeOperation = 'lighter';
      glow('255,210,120', n.x, n.y - 9, 5 + Math.random() * 3, 0.8);
      if (n.type === 'frag' && n.fuse < 1.2 && Math.floor(G.time * (n.fuse < 0.5 ? 16 : 7)) % 2 === 0) glow('255,60,40', n.x, n.y, 22, 0.9);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (n.type === 'prox' && n.stuck) {
      const armed = n.arm <= 0;
      const on = n.tripped ? Math.floor(G.time * 20) % 2 : armed ? Math.floor(G.time * 2) % 2 : 0;
      if (on) {
        ctx.globalCompositeOperation = 'lighter';
        glow('255,60,40', n.x, n.y - 2, 26, 1);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
  }
  for (const c of G.clouds) {
    const a = Math.min(1, c.t / 1.5);
    const grow = Math.min(1, (c.max - c.t) / 0.6) * 0.35 + 0.65;
    const sp = softSprite('150,200,80', 'gas');
    for (let i = 0; i < 6; i++) {
      const ang = G.time * (0.35 + i * 0.05) * (i % 2 ? 1 : -1) + i * 1.05;
      const rr = c.r * grow * (0.35 + (i % 3) * 0.12);
      const px = c.x + Math.cos(ang) * rr;
      const py = c.y + Math.sin(ang) * rr * 0.6 - c.r * 0.1;
      const s = c.r * grow * (1.05 + (i % 2) * 0.25);
      ctx.globalAlpha = a * 0.34;
      ctx.drawImage(sp, px - s / 2, py - s * 0.4, s, s * 0.8);
    }
    ctx.globalAlpha = 1;
  }
}

// Grenade picture fitted in a box and centred.
function nadePic(type, cx, cy, maxW, maxH, alpha = 1) {
  const im = IMG[`nade_${type}`];
  if (!im || im.stub || !im.width) return;
  const k = Math.min(maxW / im.width, maxH / im.height);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(im, cx - (im.width * k) / 2, cy - (im.height * k) / 2, im.width * k, im.height * k);
  ctx.restore();
}

// While the grenade control is held: the arc the grenade will fly (with bounces), and where
// it ends up, ringed with its blast or cloud radius.
const NADE_COL = { frag: '255,200,90', prox: '255,90,70', gas: '170,230,80' };
function drawNadeArc() {
  const p = G.player;
  if (!G.nadeHold || !p || !p.alive) return;
  const type = nadeToThrow(p);
  if (!type) return;
  const v = nadeLaunch(p, type);
  const n = { x: v.x, y: v.y, vx: v.vx, vy: v.vy, onGround: false };
  const dt = 1 / 60;
  const tEnd = type === 'prox' ? 1.6 : NADES[type].fuse;
  const col = NADE_COL[type];
  let still = 0;
  for (let i = 0, t = 0; t < tEnd; i++, t += dt) {
    const hit = boxPhys(n, 8, 8, dt, 0.45, 0.4, 0.75, 0.85);
    if (n.onGround) n.vx *= 1 - 3 * dt;
    if (type === 'prox' && hit) break;
    if (Math.hypot(n.vx, n.vy) < 5) still++;
    if (still > 20) break;
    if (i % 4 === 0) {
      const k = 1 - t / tEnd;
      ctx.globalAlpha = 0.35 + 0.6 * k;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(n.x, n.y, 2.6 + k * 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(${col},0.9)`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // landing marker: blast or cloud radius, dashed, with a solid centre dot
  const R = NADES[type].r;
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.lineDashOffset = -G.time * 30;
  ctx.strokeStyle = `rgba(${col},0.85)`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(n.x, n.y, R * 0.75, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = `rgba(${col},0.16)`;
  ctx.beginPath();
  ctx.arc(n.x, n.y, R * 0.75, 0, Math.PI * 2);
  ctx.fill();
  nadePic(type, n.x, n.y - 2, 14, 14);
}

function drawParticles() {
  const P = G.particles;
  // normal-blend pass: smoke, debris, shells
  for (const p of P) {
    const k = p.life / p.max;
    if (p.type === 'smoke') {
      const rgb = p.color.slice(5, -1);
      const dark = rgb.split(',').reduce((a, v) => a + +v, 0) < 330;
      ctx.globalAlpha = Math.min(1, k * 1.4) * 0.8;
      const s = p.size * (dark ? 3 : 2.4);
      const im = dark && IMG[`smoke${(p.seed * SMOKE_FRAMES) | 0}`];
      if (im && !im.stub && im.width) spriteAt(im, p.x, p.y, (p.seed || 0) * 6.28, s, s);
      else ctx.drawImage(softSprite(rgb, rgb), p.x - s / 2, p.y - s / 2, s, s);
    } else if (p.type === 'puff') {
      // inked blast puff: grows, cools from white-hot to smoke, then fades
      const age = 1 - k;
      const rad = p.size * (0.55 + age * 0.9);
      const hot = p.hue ? ['#fff0e8', '#ff9a7a', '#e0452e', '#7a7477'] : ['#fff8d8', '#ffd24a', '#ff8a2a', '#7c7f84'];
      const fire = age < 0.55;
      const col = age < 0.15 ? hot[0] : age < 0.35 ? hot[1] : fire ? hot[2] : hot[3];
      ctx.globalAlpha = fire ? 1 : Math.max(0, (1 - age) / 0.45) * 0.6;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      ctx.fill();
      if (fire) {
        // ink outline only while it is still fire; the smoke stage stays soft
        ctx.strokeStyle = 'rgba(31,26,20,0.9)';
        ctx.lineWidth = Math.max(1.5, rad * 0.09);
        ctx.stroke();
      }
      // a lighter cap on the upper-left so each puff reads as round
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.arc(p.x - rad * 0.3, p.y - rad * 0.32, rad * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (p.type === 'shell') {
      // brass casing: lit cylinder with a dark rim, glinting as it spins
      ctx.globalAlpha = Math.min(1, k * 2);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      const bg = ctx.createLinearGradient(-1.6, 0, 1.6, 0);
      bg.addColorStop(0, '#8a6420');
      bg.addColorStop(0.45, '#f6d77a');
      bg.addColorStop(1, '#9c7228');
      ctx.fillStyle = bg;
      ctx.fillRect(-1.6, -2.6, 3.2, 5.2);
      ctx.strokeStyle = 'rgba(40,26,6,0.85)';
      ctx.lineWidth = 0.6;
      ctx.strokeRect(-1.6, -2.6, 3.2, 5.2);
      ctx.fillStyle = '#5a3f10';
      ctx.fillRect(-1.6, 1.8, 3.2, 0.8);
      if (Math.sin(p.rot * 3) > 0.7) {
        ctx.fillStyle = 'rgba(255,255,230,0.9)';
        ctx.fillRect(-0.5, -2.2, 1, 3);
      }
      ctx.restore();
    } else if (p.type === 'debris' || p.type === 'chip') {
      ctx.globalAlpha = Math.min(1, k * 2);
      ctx.fillStyle = p.color;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.beginPath();
      ctx.moveTo(-p.size / 2, -p.size / 2);
      ctx.lineTo(p.size / 2, -p.size * 0.2);
      ctx.lineTo(p.size * 0.2, p.size / 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,14,10,0.7)';
      ctx.lineWidth = 0.6;
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  // additive pass: fire, sparks, flashes, explosions
  ctx.globalCompositeOperation = 'lighter';
  for (const p of P) {
    const k = p.life / p.max;
    switch (p.type) {
      case 'spark':
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = k;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
        ctx.stroke();
        ctx.globalAlpha = 1;
        break;
      case 'fire':
        glow(k > 0.6 ? '255,220,140' : '255,130,50', p.x, p.y, p.size * 2.6 * (0.6 + k * 0.4), k);
        break;
      case 'fireball':
        glow(k > 0.55 ? '255,230,160' : k > 0.3 ? '255,140,50' : '200,60,20', p.x, p.y, p.size * 2.4 * (0.5 + k), Math.min(1, k * 1.6));
        break;
      case 'boom':
        glow(p.color, p.x, p.y, p.size * (1.2 - k * 0.4), k);
        glow('255,255,240', p.x, p.y, p.size * 0.35, k);
        break;
      case 'wind': {
        const sp = Math.hypot(p.vx, p.vy) || 1;
        ctx.globalAlpha = k * 0.85;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2 * k + 0.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - (p.vx / sp) * p.size * (0.6 + k), p.y - (p.vy / sp) * p.size * (0.6 + k));
        ctx.stroke();
        ctx.globalAlpha = 1;
        break;
      }
      case 'ring':
        ctx.globalAlpha = k * 0.8;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 8 * k;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.15 - k * 0.8), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        break;
      case 'flash': {
        const k = p.life / (p.max || 0.05);
        glow('255,190,90', p.x, p.y, p.size * 1.8, 0.35 * k);
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a || 0);
        const L = p.size * (1.5 + (p.seed || 0) * 0.5);
        const W = p.size * 0.55;
        // sharp burst: long forward spike, two angled side spikes, short back flare
        ctx.fillStyle = '#ff9a1f';
        ctx.beginPath();
        ctx.moveTo(-W * 0.4, 0);
        ctx.lineTo(L * 0.25, -W);
        ctx.lineTo(L * 0.45, -W * 0.25);
        ctx.lineTo(L, 0);
        ctx.lineTo(L * 0.45, W * 0.25);
        ctx.lineTo(L * 0.25, W);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffe680';
        ctx.beginPath();
        ctx.moveTo(-W * 0.2, 0);
        ctx.lineTo(L * 0.22, -W * 0.55);
        ctx.lineTo(L * 0.72, 0);
        ctx.lineTo(L * 0.22, W * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fffdf2';
        ctx.beginPath();
        ctx.ellipse(L * 0.18, 0, L * 0.2, W * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }
      default:
        break;
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

function drawCorpses() {
  for (const c of G.corpses) {
    const k = clamp(c.t / 4, 0, 1);
    ctx.save();
    ctx.globalAlpha = Math.min(1, c.t * 0.85);
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    // Spinning defeated sash-ribbon & dust swirl (no blood, no sci-fi visor)
    ctx.fillStyle = c.color || '#f4b938';
    ctx.strokeStyle = '#15171c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -3);
    ctx.quadraticCurveTo(0, -8, 10, -2);
    ctx.quadraticCurveTo(2, 6, -10, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    if (c.t > 2.8) {
      ctx.globalAlpha = ((c.t - 2.8) / 1.2) * 0.55;
      ctx.drawImage(softSprite('215,195,155', '215,195,155'), c.x - 18 * k, c.y - 26, 36 * k, 36 * k);
      ctx.globalAlpha = 1;
    }
  }
}

function drawAimGuide() {
  const p = G.player;
  if (!p || !p.alive) return;
  const w = curW(p);
  if (!w) return;
  const d = WEAPONS[w.key];
  const sh = shoulder(p);
  const dx = Math.cos(p.aim);
  const dy = Math.sin(p.aim);
  if (d.scope || d.hitscan) {
    const range = d.scope ? 1800 : d.range;
    const t = rayWall(sh.x, sh.y, dx * range, dy * range);
    const ex = sh.x + dx * range * t;
    const ey = sh.y + dy * range * t;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = d.scope ? 'rgba(255,60,50,0.5)' : 'rgba(120,240,255,0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sh.x + dx * (d.len + 12), sh.y + dy * (d.len + 12));
    ctx.lineTo(ex, ey);
    ctx.stroke();
    glow(d.scope ? '255,60,50' : '120,240,255', ex, ey, 14, 0.9);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (G.touch) {
    const dist = d.scope ? 360 : 150;
    const x = sh.x + dx * dist;
    const y = sh.y + dy * dist;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.moveTo(x - 15, y); ctx.lineTo(x - 5, y);
    ctx.moveTo(x + 5, y); ctx.lineTo(x + 15, y);
    ctx.moveTo(x, y - 15); ctx.lineTo(x, y - 5);
    ctx.moveTo(x, y + 5); ctx.lineTo(x, y + 15);
    ctx.stroke();
  }
}

function drawDamageNumbers() {
  for (const d of G.dmgNums) {
    ctx.globalAlpha = Math.min(1, d.t * 2);
    const pop = 1 + Math.max(0, d.t - 0.75) * 3;
    text(String(d.v), d.x, d.y, (d.head ? 15 : 12) * pop, d.head ? '#ff6b5a' : d.mine ? '#ffe08a' : '#ffffff', 'center', 800);
  }
  ctx.globalAlpha = 1;
}

function drawVignette() {
  const { W, H } = view;
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${G.map && G.map.theme && G.map.theme.vignette != null ? G.map.theme.vignette : 0.42})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

let lastT = 0;
export function renderWorld() {
  const { W, H } = view;
  const now = typeof performance !== 'undefined' ? performance.now() : 0;
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
  lastT = now;
  drawSky();
  drawBackdropLayers();
  drawDust(dt);
  ctx.save();
  const sx = (Math.random() - 0.5) * G.shake;
  const sy = (Math.random() - 0.5) * G.shake;
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.scale, cam.scale);
  ctx.translate(-cam.x + sx, -cam.y + sy);
  drawArena();
  drawItems();
  drawCorpses();
  for (const s of G.soldiers) if (s.alive && s !== G.player && inView(s.x, s.y, s.w, s.h)) drawSoldier(s);
  if (G.player && G.player.alive) drawSoldier(G.player);
  drawProjectiles();
  drawParticles();
  drawAimGuide();
  drawNadeArc();
  drawDamageNumbers();
  ctx.restore();
  drawVignette();
}

// Menu backdrop: slow pan across the first map with no players.
export function renderMenuScene(t, map) {
  const prevMap = G.map;
  const prevSolids = G.solids;
  const prevTime = G.time;
  G.map = map;
  G.solids = map.solids;
  G.time = t;
  cam.scale = Math.max(view.W / 1500, view.H / 860);
  cam.vw = view.W / cam.scale;
  cam.vh = view.H / cam.scale;
  const span = Math.max(1, map.w - cam.vw);
  cam.x = cam.vw / 2 + (Math.sin(t * 0.05) * 0.5 + 0.5) * span;
  // drift across the floating islands and open sky rather than the mountain's interior
  cam.y = clamp(map.h * 0.45, cam.vh / 2, map.h - cam.vh / 2);
  const { W, H } = view;
  drawSky();
  drawBackdropLayers();
  drawDust(0.016);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.scale, cam.scale);
  ctx.translate(-cam.x, -cam.y);
  drawArena();
  ctx.restore();
  drawVignette();
  G.map = prevMap;
  G.solids = prevSolids;
  G.time = prevTime;
}

// ---------- HUD ----------
function bar(x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(12,18,22,0.75)';
  rr(x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    rr(x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2);
    ctx.fill();
  }
  if (label) text(label, x + 6, y + h / 2, Math.max(9, h - 2), '#fff', 'left', 800, true);
}

function heartIcon(x, y, r, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.6, y - r * 1.2, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.6, y - r * 1.2, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
  ctx.fill();
}

function pranaIcon(x, y, r, col) {
  ctx.strokeStyle = col;
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.72, -Math.PI * 0.75, Math.PI * 0.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - r * 0.1, y + r * 0.1, r * 0.36, 0, Math.PI * 1.35);
  ctx.stroke();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(x + r * 0.45, y - r * 0.45, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

// Status panel, top-left corner: health and Prana, with the pause button at its right end.
function drawTopLeft(hud) {
  const p = G.player;
  const B = hudBoxes();
  const { T, h } = B;
  const x = B.healthX;
  const pw = B.healthW;
  hudPanel(x, T, pw, h, 7);
  const bx = x + 24;
  const bw = pw - 24 - 40;
  const hf = Math.max(0, p.hp / p.maxHp);
  heartIcon(x + 12, T + 15, 6, HP_RED);
  bar(bx, T + 9, bw, 12, hf, HP_RED, `${Math.ceil(Math.max(0, p.hp))}`);
  pranaIcon(x + 12, T + 33, 6.5, PRANA_GOLD);
  bar(bx, T + 28, bw, 10, p.fuel / 100, PRANA_GOLD, 'Prana');
  // Gold Bal meter under the health panel, beside the throwable selector
  if (!p.bot && p.skin === 'bali') {
    const mx = x + 80;
    const my = T + h + 5;
    const mw = Math.max(64, pw - 80);
    hudPanel(mx, my, mw, 24, 7);
    const active = p.balT > 0;
    const frac = active ? p.balT / BALI_BOON.duration : p.balCharge || 0;
    bar(mx + 6, my + 6, mw - 12, 12, frac, active ? '#ffe25a' : '#d89a28', active ? 'BAL +50%' : 'BAL');
  }
  const pcx = x + pw - 19;
  const pcy = T + h / 2;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.arc(pcx, pcy, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.fillRect(pcx - 5, pcy - 6, 3.5, 12);
  ctx.fillRect(pcx + 1.5, pcy - 6, 3.5, 12);
  hud.push({ id: 'pause', x: pcx - 18, y: pcy - 18, w: 36, h: 36 });

  // grenade type selector under the panel: grenade colour, count and type dots
  const ny = T + h + 5;
  const t = p.nadeType;
  const sw = 74;
  hudPanel(x, ny, sw, 24, 7);
  nadePic(t, x + 14, ny + 12, 18, 20);
  text(`${p.nades[t]}`, x + 34, ny + 12.5, 13, p.nades[t] ? '#ffffff' : '#9a9a9a', 'center', 900, true);
  NADE_TYPES.forEach((k, i) => {
    ctx.fillStyle = k === t ? '#ffffff' : p.nades[k] ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(x + 50 + i * 7, ny + 12, 2.4, 0, Math.PI * 2);
    ctx.fill();
  });
  hud.push({ id: 'ntype', x, y: ny, w: sw, h: 24 });

  if (G.mode === 'surv') {
    let lx = x + sw + 8;
    for (let i = 0; i < Math.min(p.lives, 8); i++) {
      heartIcon(lx + 5, ny + 12, 5, HP_RED);
      lx += 13;
    }
  }
}

// Centre box: only the match clock (the wave number in survival). Tap it for the scoreboard.
function drawTopCenter(hud) {
  const { W } = view;
  const B = hudBoxes();
  const T = B.T;
  const label = G.mode === 'surv' ? `Wave ${G.wave}` : G.mode === 'train' ? 'Training' : formatTime(G.clock);
  const pw = G.mode === 'surv' || G.mode === 'train' ? 96 : 76;
  // on phones the boxes fill the top centre, so the clock moves to the top-right corner
  const cx = G.touch ? W - view.safe.r - 14 - pw / 2 : W / 2;
  const ph = 28;
  hudPanel(cx - pw / 2, T, pw, ph, 7);
  hud.push({ id: 'board', x: cx - pw / 2, y: T, w: pw, h: ph });
  const urgent = G.mode !== 'surv' && G.mode !== 'train' && G.clock < 30;
  text(label, cx, T + ph / 2 + 1, 17, urgent ? HP_RED : '#ffffff', 'center', 900, true);
}

function feedLine(f) {
  // "Rook killed Vexa", with each name in its soldier's colour
  if (f.a) return [[f.a, f.ac], [f.head ? ' struck ' : ' defeated ', f.head ? '#ff9a6a' : '#ffffff'], [f.v, f.vc]];
  const how = f.w === 'Fell' ? ' fell off the map' : f.w === 'Sludge' ? ' sank in the sludge' : f.w === 'Flamer' ? ' burned up' : ' blew himself up';
  return [[f.v, f.vc], [how, '#ffffff']];
}

function drawFeed(y0) {
  const { W } = view;
  let y = y0;
  const size = Math.max(14, Math.min(19, W * 0.021));
  const lines = G.feed.slice(-3).reverse();
  for (const f of lines) {
    ctx.globalAlpha = Math.min(1, f.t * 1.5);
    const parts = feedLine(f);
    ctx.font = `600 ${Math.round(size * 1.12)}px ${BODY_FONT}`;
    const widths = parts.map(([t]) => ctx.measureText(t).width);
    let x = W / 2 - widths.reduce((a, b) => a + b, 0) / 2;
    parts.forEach(([t, c], i) => {
      text(t, x, y, size, c, 'left', 900, true);
      x += widths[i];
    });
    y += size + 8;
  }
  ctx.globalAlpha = 1;
}

// Gun box, top-right corner: tap it to swap guns; the round button at its right end reloads.
function drawWeaponPanel(hud) {
  const p = G.player;
  if (!p.alive) return;
  const w = curW(p);
  if (!w) return;
  const d = WEAPONS[w.key];
  const other = p.weapons[1 - p.cur];
  const B = hudBoxes();
  const { T, h } = B;
  const x = B.gunX;
  const pw = B.gunW;
  hudPanel(x, T, pw, h, 7);
  // reload button in the right corner
  const rcx = x + pw - 22;
  const rcy = T + h / 2;
  const reloading = p.reloadT > 0;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.arc(rcx, rcy, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (reloading) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(rcx, rcy, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p.reloadT / p.reloadDur));
    ctx.stroke();
  }
  icon('reload', rcx, rcy, 20, '#ffffff');
  hud.push({ id: 'reload', x: rcx - 22, y: T - 4, w: 44, h: h + 8 });
  hud.push({ id: 'swap', x, y: T, w: pw - 44, h });
  // current gun on the left
  const gw = (pw - 44) * 0.5;
  const sc = Math.min(1.4, gw / (d.len + 20));
  ctx.save();
  ctx.translate(x + 10 + 14 * sc, T + h * 0.44);
  drawGun(w.key, sc);
  ctx.restore();
  // zoom level of this gun, bright while zoomed in
  const zl = zoomOf(w.key);
  if (zl > 1) text(`${zl}x`, x + 12, T + h - 9, 11, cam.zoom ? '#ffd25a' : 'rgba(238,242,242,0.7)', 'left', 900, true);
  // ammo: magazine big, reserve small
  const res = w.res < 0 ? '\u221e' : String(w.res);
  const low = w.mag <= Math.ceil(d.mag * 0.25);
  const ax = rcx - 24;
  text(`${w.mag}`, ax - 30, T + 19, 21, low ? HP_RED : '#ffffff', 'right', 900, true);
  text(`/${res}`, ax, T + 21, 12, '#eef2f2', 'right', 800, true);
  // the other gun, small, under the ammo: what a tap swaps to
  if (other) {
    const od = WEAPONS[other.key];
    const os = 22 / (od.len + 14);
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.translate(ax - 40, T + 37);
    drawGun(other.key, os);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  if (!reloading && w.mag === 0 && w.res === 0) {
    ctx.fillStyle = 'rgba(229,52,61,0.25)';
    rr(x, T, pw, h, 7);
    ctx.fill();
  }
}

function drawCrosshair() {
  const p = G.player;
  if (G.touch || !p.alive || !mouseState.inside) return;
  const x = mouseState.x;
  const y = mouseState.y;
  const w = curW(p);
  const spread = w ? WEAPONS[w.key].spread : 0.03;
  const gap = 5 + spread * 120;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - gap - 7, y); ctx.lineTo(x - gap, y);
  ctx.moveTo(x + gap, y); ctx.lineTo(x + gap + 7, y);
  ctx.moveTo(x, y - gap - 7); ctx.lineTo(x, y - gap);
  ctx.moveTo(x, y + gap); ctx.lineTo(x, y + gap + 7);
  ctx.stroke();
  if (p.reloadT > 0) {
    ctx.strokeStyle = '#ffd25a';
    ctx.beginPath();
    ctx.arc(x, y, gap + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p.reloadT / p.reloadDur));
    ctx.stroke();
  }
}

function drawHitmarker() {
  if (G.hitMark <= 0) return;
  const { W, H } = view;
  const x = G.touch || !mouseState.inside ? W / 2 : mouseState.x;
  const y = G.touch || !mouseState.inside ? H / 2 : mouseState.y;
  ctx.strokeStyle = G.hitHead ? '#ff5a4a' : '#ffffff';
  ctx.globalAlpha = Math.min(1, G.hitMark * 6);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    ctx.moveTo(x + a * 6, y + b * 6);
    ctx.lineTo(x + a * 13, y + b * 13);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawHurt() {
  const { W, H } = view;
  if (G.hurtFlash > 0) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(255,0,0,0)');
    g.addColorStop(1, `rgba(200,0,0,${G.hurtFlash})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  const p = G.player;
  if (p.alive && p.hp < p.maxHp * 0.3) {
    ctx.fillStyle = `rgba(160,0,0,${0.12 + 0.08 * Math.sin(G.time * 6)})`;
    ctx.fillRect(0, 0, W, H);
  }
  for (const d of G.hurtDirs) {
    ctx.strokeStyle = `rgba(255,60,40,${d.t * 0.8})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, Math.min(W, H) * 0.28, d.ang - 0.3, d.ang + 0.3);
    ctx.stroke();
  }
}

function drawMessages() {
  const { W, H } = view;
  let y = H * 0.6;
  for (const m of G.msgs) {
    const k = m.t / m.dur;
    ctx.globalAlpha = Math.min(1, m.t * 3);
    const sc = 1 + Math.max(0, k - 0.85) * 2;
    text(m.text, W / 2, y, m.size * sc, m.color, 'center', 900);
    y += m.size + 10;
  }
  ctx.globalAlpha = 1;
  if (G.pickPrompt && G.player.alive && !G.touch) {
    // just the gun on offer, twice the old size
    const py = H - view.safe.b - 108;
    // soft shadow under the gun so it reads over any background, no box
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 2;
    drawGunFit(ctx, G.pickPrompt.key, W / 2, py, 184, 52);
    ctx.restore();
  }
}

function drawBlessing() {
  if (G.mode === 'train' || G.time > 2.6) return;
  const { W, H } = view;
  const a = G.time < 0.4 ? G.time / 0.4 : G.time > 1.8 ? Math.max(0, 1 - (G.time - 1.8) / 0.8) : 1;
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.globalCompositeOperation = 'lighter';
  glow('255,212,96', W / 2, H * 0.34, 150, 0.22 * a);
  ctx.globalCompositeOperation = 'source-over';
  text('JAI HANUMAN', W / 2, H * 0.34, 19, '#ffe37e', 'center', 900);
  ctx.restore();
}

function drawDeath() {
  const p = G.player;
  if (p.alive) return;
  const { W, H } = view;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, H * 0.42, W, 76);
  const by = G.killer ? `Defeated by ${G.killer.name}` : 'Defeated';
  text(by, W / 2, H * 0.42 + 24, 22, '#ff9a7a', 'center', 900);
  const sub = Number.isFinite(p.respawnT) ? `Back in the fight in ${Math.max(1, Math.ceil(p.respawnT))}s` : G.mode === 'surv' ? 'No lives left' : '';
  text(sub, W / 2, H * 0.42 + 54, 14, '#ddd', 'center', 700);
}

function drawBoard() {
  if (!G.showBoard || G.state !== 'play') return;
  const { W, H } = view;
  const rows = standings();
  const w = Math.min(520, W - 40);
  const rowH = 24;
  const h = 56 + rows.length * rowH;
  const x = (W - w) / 2;
  const y = Math.max(20, (H - h) / 2);
  ctx.fillStyle = 'rgba(10,14,20,0.88)';
  rr(x, y, w, h, 12);
  ctx.fill();
  text('SCOREBOARD', x + 16, y + 20, 14, '#ffd25a', 'left', 900, false);
  text('K', x + w - 150, y + 20, 12, '#aaa', 'center', 800, false);
  text('D', x + w - 100, y + 20, 12, '#aaa', 'center', 800, false);
  text('ACC', x + w - 45, y + 20, 12, '#aaa', 'center', 800, false);
  rows.forEach((s, i) => {
    const ry = y + 46 + i * rowH;
    if (s === G.player) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x + 6, ry - 11, w - 12, rowH - 2);
    }
    ctx.fillStyle = s.color;
    ctx.fillRect(x + 16, ry - 6, 10, 12);
    text(`${i + 1}. ${s.name}`, x + 34, ry, 13, '#fff', 'left', 700, false);
    text(String(s.kills), x + w - 150, ry, 13, '#fff', 'center', 800, false);
    text(String(s.deaths), x + w - 100, ry, 13, '#fff', 'center', 700, false);
    text(s.shots ? `${Math.round((100 * s.hits) / s.shots)}%` : '-', x + w - 45, ry, 12, '#ccc', 'center', 600, false);
  });
}

// ---------- touch control icons (original line-art symbols) ----------
function icon(id, x, y, size, col) {
  const k = size / 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  switch (id) {
    case 'jump': // stacked chevrons with a small flame
      ctx.moveTo(-8, -1); ctx.lineTo(0, -9); ctx.lineTo(8, -1);
      ctx.moveTo(-8, 6); ctx.lineTo(0, -2); ctx.lineTo(8, 6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-3, 9); ctx.quadraticCurveTo(0, 15, 3, 9); ctx.quadraticCurveTo(0, 11, -3, 9);
      ctx.fill();
      break;
    case 'nade': // clay pot / stone throwable glyph
      ctx.ellipse(0, 2.5, 7, 7.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-4, -5); ctx.lineTo(4, -5); ctx.lineTo(3, -8.5); ctx.lineTo(-3, -8.5); ctx.closePath();
      ctx.fill();
      break;
    case 'melee': { // gada mace glyph
      ctx.beginPath();
      ctx.arc(3.5, -3.5, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-9, 9);
      ctx.lineTo(-0.5, 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-9.5, 9.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'reload': // two circular arrows
      ctx.arc(0, 0, 8, -2.6, -0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0.55, 2.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(8.5, -6); ctx.lineTo(7.6, -1.6); ctx.lineTo(3.4, -3.2);
      ctx.moveTo(-8.5, 6); ctx.lineTo(-7.6, 1.6); ctx.lineTo(-3.4, 3.2);
      ctx.stroke();
      break;
    case 'swap': { // opposing arrows for weapon swap
      ctx.moveTo(-9, -4); ctx.lineTo(9, -4); ctx.lineTo(5, -8);
      ctx.moveTo(9, -4); ctx.lineTo(5, 0);
      ctx.moveTo(9, 4); ctx.lineTo(-9, 4); ctx.lineTo(-5, 8);
      ctx.moveTo(-9, 4); ctx.lineTo(-5, 0);
      ctx.stroke();
      break;
    }
    case 'zoom': // scope reticle
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.moveTo(0, -11); ctx.lineTo(0, -4); ctx.moveTo(0, 4); ctx.lineTo(0, 11);
      ctx.moveTo(-11, 0); ctx.lineTo(-4, 0); ctx.moveTo(4, 0); ctx.lineTo(11, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 1.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'pick': // arrow down into a tray
      ctx.moveTo(0, -10); ctx.lineTo(0, 3); ctx.moveTo(-5, -2); ctx.lineTo(0, 3); ctx.lineTo(5, -2);
      ctx.moveTo(-9, 2); ctx.lineTo(-9, 8); ctx.lineTo(9, 8); ctx.lineTo(9, 2);
      ctx.stroke();
      break;
    default:
      break;
  }
  ctx.restore();
}

function drawStick(home, st, isAim, alpha, selected) {
  const SR = home.r;
  const ox = st ? st.ox : home.x;
  const oy = st ? st.oy : home.y;
  ctx.globalAlpha = alpha;
  // one bold ring per stick, nothing else around it
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.strokeStyle = selected ? '#f2a93b' : 'rgba(255,255,255,0.5)';
  ctx.lineWidth = selected ? 6 : 5;
  ctx.beginPath();
  ctx.arc(ox, oy, SR - 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  let kx = ox;
  let ky = oy;
  if (st) {
    const dx = st.x - st.ox;
    const dy = st.y - st.oy;
    const d = Math.hypot(dx, dy);
    const m = Math.min(d, SR);
    if (d > 0) { kx = ox + (dx / d) * m; ky = oy + (dy / d) * m; }
  }
  ctx.fillStyle = st ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.32)';
  ctx.beginPath();
  ctx.arc(kx, ky, SR * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 3;
  ctx.stroke();
  // centre glyph: arrows for movement, reticle for aim
  if (isAim) icon('zoom', kx, ky, SR * 0.42, 'rgba(20,24,30,0.55)');
  else {
    ctx.strokeStyle = 'rgba(20,24,30,0.5)';
    ctx.lineWidth = 2.2;
    const a = SR * 0.2;
    ctx.beginPath();
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const cx = kx + dx * a * 1.15;
      const cy = ky + dy * a * 1.15;
      ctx.moveTo(cx - dy * a * 0.35 - dx * a * 0.3, cy - dx * a * 0.35 - dy * a * 0.3);
      ctx.lineTo(cx + dx * a * 0.25, cy + dy * a * 0.25);
      ctx.lineTo(cx + dy * a * 0.35 - dx * a * 0.3, cy + dx * a * 0.35 - dy * a * 0.3);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawControlButton(b, alpha, opts = {}) {
  const down = opts.down;
  ctx.globalAlpha = alpha;
  if (b.id === 'pick' && opts.gun && opts.selected == null) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 2;
    if (down) ctx.globalAlpha = alpha * 0.7;
    drawGunFit(ctx, opts.gun, b.x, b.y, b.r * 3, b.r * 1.9);
    ctx.restore();
    ctx.globalAlpha = 1;
    return;
  }
  ctx.fillStyle = down ? 'rgba(255,255,255,0.45)' : b.id === 'pick' ? 'rgba(60,140,220,0.75)' : 'rgba(10,14,20,0.42)';
  ctx.strokeStyle = opts.selected ? '#f2a93b' : 'rgba(255,255,255,0.5)';
  ctx.lineWidth = opts.selected ? 3 : 2;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const col = opts.disabled ? 'rgba(255,255,255,0.35)' : '#ffffff';
  if (b.id === 'pick' && opts.gun) {
    drawGunFit(ctx, opts.gun, b.x, b.y, b.r * 1.7, b.r * 1.1);
  } else if (b.id === 'nade' && opts.nade) {
    if (opts.aiming) {
      ctx.strokeStyle = '#ffd25a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    nadePic(opts.nade, b.x, b.y - b.r * 0.04, b.r * 1.3, b.r * 1.3, opts.disabled ? 0.4 : opts.cd > 0 ? 0.5 : 1);
    if (opts.cd > 0) {
      // recharge: a bright ring fills clockwise around the rim until the next throw is ready
      ctx.strokeStyle = '#ffd25a';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r - 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - opts.cd));
      ctx.stroke();
    }
    if (opts.badge != null) {
      const bx = b.x + b.r * 0.62;
      const by = b.y + b.r * 0.6;
      const br = Math.max(8, b.r * 0.32);
      ctx.fillStyle = 'rgba(16,20,26,0.9)';
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      text(String(opts.badge), bx, by + 0.5, Math.max(9, br * 1.2), opts.badge ? '#ffd25a' : '#9a9a9a', 'center', 900, true);
    }
  } else {
    icon(b.id, b.x, b.y - (opts.badge != null ? b.r * 0.08 : 0), b.r * 1.05, col);
    if (opts.badge != null) text(String(opts.badge), b.x + b.r * 0.55, b.y + b.r * 0.5, Math.max(9, b.r * 0.42), '#ffd25a', 'center', 900, true);
  }
  ctx.globalAlpha = 1;
}

function drawTouch() {
  if (!G.touch || G.state !== 'play') return;
  const btns = layoutButtons();
  const L = controlLayout();
  const C = controls();
  const p = G.player;
  // while waiting to respawn only faint sticks remain, like a spectator view
  const alpha = (C.opacity ?? 0.85) * (p && p.alive ? 1 : 0.35);
  drawStick(L.stickL, sticks.L, C.swap, alpha);
  drawStick(L.stickR, sticks.R, !C.swap, alpha);
  if (!p || !p.alive) { ctx.globalAlpha = 1; return; }
  for (const b of btns) {
    if (b.show === false) continue;
    const opts = { down: isBtnDown(b.id) };
    if (b.id === 'nade') {
      opts.disabled = !NADE_TYPES.some((t) => p.nades[t] > 0);
      opts.badge = p.nades[p.nadeType];
      opts.nade = p.nadeType;
      opts.cd = Math.max(0, p.nadeCD / 0.8);
      opts.aiming = G.nadeHold;
    }
    if (b.id === 'pick' && G.pickPrompt) opts.gun = G.pickPrompt.key;
    if (b.id === 'zoom' && curW(p)) opts.badge = `${zoomOf(curW(p).key)}x`;
    drawControlButton(b, alpha, opts);
  }
}

// Layout editor preview: every control visible, the selected one highlighted.
export function drawControlsEditor(work, selected) {
  const L = controlLayout(work);
  const alpha = work.opacity ?? 0.85;
  ctx.fillStyle = 'rgba(8,10,14,0.25)';
  ctx.fillRect(0, 0, view.W, view.H);
  drawStick(L.stickL, null, work.swap, alpha, selected === 'stickL');
  drawStick(L.stickR, null, !work.swap, alpha, selected === 'stickR');
  for (const id of ['nade', 'melee', 'zoom', 'pick']) {
    drawControlButton({ id, ...L[id] }, alpha, { selected: selected === id, gun: id === 'pick' ? 'assault' : null });
  }
}

// Edge arrows toward enemies that are off screen, so a fight is always easy to find.
// Closer enemies get bigger, brighter arrows; very distant ones fade out.
function drawEnemyArrows() {
  const p = G.player;
  if (!p || !p.alive || G.state !== 'play') return;
  const { W, H, safe } = view;
  const left = safe.l + 26;
  const right = W - safe.r - 26;
  // stay below the top buttons and any kill-feed lines
  const top = safe.t + Math.max(108, H * 0.27) + Math.min(3, G.feed.length) * 27;
  const bottom = H - safe.b - 26;
  const cx = W / 2 + (p.x + p.w / 2 - cam.x) * cam.scale;
  const cy = H / 2 + (p.y + p.h / 2 - cam.y) * cam.scale;
  const list = [];
  for (const e of G.soldiers) {
    if (!e.alive || e === p || !isEnemy(p, e)) continue;
    const sx = W / 2 + (e.x + e.w / 2 - cam.x) * cam.scale;
    const sy = H / 2 + (e.y + e.h / 2 - cam.y) * cam.scale;
    if (sx > 0 && sx < W && sy > 0 && sy < H) continue; // visible already
    const dist = Math.hypot(e.x - p.x, e.y - p.y);
    if (dist > 2400) continue;
    list.push({ e, sx, sy, dist });
  }
  list.sort((a, b) => a.dist - b.dist);
  for (const { e, sx, sy, dist } of list.slice(0, 5)) {
    const dx = sx - cx;
    const dy = sy - cy;
    // where the line from the player to the enemy leaves the safe frame
    let k = Infinity;
    if (dx > 0) k = Math.min(k, (right - cx) / dx);
    if (dx < 0) k = Math.min(k, (left - cx) / dx);
    if (dy > 0) k = Math.min(k, (bottom - cy) / dy);
    if (dy < 0) k = Math.min(k, (top - cy) / dy);
    if (!Number.isFinite(k) || k <= 0) continue;
    const ax = clamp(cx + dx * k, left, right);
    const ay = clamp(cy + dy * k, top, bottom);
    const ang = Math.atan2(dy, dx);
    const near = clamp(1 - dist / 2400, 0, 1);
    const size = 9 + 7 * near;
    const pulse = 0.85 + 0.15 * Math.sin(G.time * 8 + e.id);
    ctx.save();
    ctx.globalAlpha = (0.45 + 0.55 * near) * pulse;
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(size, 0);
    ctx.lineTo(-size * 0.7, -size * 0.75);
    ctx.lineTo(-size * 0.35, 0);
    ctx.lineTo(-size * 0.7, size * 0.75);
    ctx.closePath();
    ctx.fillStyle = e.color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(10,12,16,0.85)';
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 0.85 * (0.45 + 0.55 * near);
    const lx = ax - Math.cos(ang) * (size + 12);
    const ly = ay - Math.sin(ang) * (size + 10);
    text(`${Math.round(dist / 10)}m`, lx, ly, 10, '#ffffff', 'center', 800, true);
    ctx.globalAlpha = 1;
  }
}

export function renderHUD() {
  if (!G.player) return;
  const hud = [];
  drawHurt();
  if (G.mode !== 'train') drawEnemyArrows();
  drawTopLeft(hud);
  drawTopCenter(hud);
  if (G.mode !== 'train') drawFeed(view.safe.t + Math.max(104, view.H * 0.27));
  drawWeaponPanel(hud);
  if (G.mode === 'train') drawTraining(hud);
  drawMessages();
  drawBlessing();
  drawDeath();
  drawTouch();
  drawCrosshair();
  drawHitmarker();
  drawBoard();
  setHudButtons(hud);
}

// Training overlay: the lesson card, a bouncing marker on the goal and a ring on the control to use.
function wrapLines(str, size, maxW) {
  ctx.font = `600 ${Math.round(size * 1.12)}px ${BODY_FONT}`;
  const out = [];
  let line = '';
  for (const word of str.split(' ')) {
    const tryLine = line ? line + ' ' + word : word;
    if (ctx.measureText(tryLine).width > maxW && line) { out.push(line); line = word; } else line = tryLine;
  }
  if (line) out.push(line);
  return out;
}

function drawTraining(hud) {
  const tv = trainingView();
  if (!tv) return;
  const { W, H } = view;
  const B = hudBoxes();
  const pulse = 0.5 + 0.5 * Math.sin(G.time * 6);

  // lesson card under the top boxes
  const cw = Math.min(G.touch ? 430 : 520, W - 40);
  const lines = wrapLines(tv.hint, 15, cw - 28);
  const ch = 38 + lines.length * 20;
  const cx = W / 2 - cw / 2;
  const cy = B.T + B.h + (G.touch ? 40 : 14);
  ctx.fillStyle = 'rgba(20,26,32,0.78)';
  rr(cx, cy, cw, ch, 10);
  ctx.fill();
  ctx.strokeStyle = tv.passed ? '#7dff9a' : '#f2a93b';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  text(`${tv.n} / ${tv.of}`, cx + 14, cy + 17, 13, '#f2a93b', 'left', 800, 'none');
  text(tv.title, cx + 62, cy + 17, 18, '#ffffff', 'left', 900, 'none');
  lines.forEach((l, i) => text(l, cx + 14, cy + 40 + i * 20, 15, '#dfe6ec', 'left', 600, 'none'));
  // progress dots along the bottom edge of the card
  for (let i = 0; i < tv.of; i++) {
    ctx.fillStyle = i < tv.n - 1 || (i === tv.n - 1 && tv.passed) ? '#7dff9a' : i === tv.n - 1 ? '#f2a93b' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(cx + cw - 14 - (tv.of - 1 - i) * 11, cy + 17, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // goal marker in the world: a bouncing arrow, held inside the screen
  if (tv.mark) {
    let sx = W / 2 + (tv.mark.x - cam.x) * cam.scale;
    let sy = H / 2 + (tv.mark.y - cam.y) * cam.scale - 26 - pulse * 8;
    sx = clamp(sx, 30, W - 30);
    sy = clamp(sy, cy + ch + 24, H - 30);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.beginPath();
    ctx.moveTo(-13, -16);
    ctx.lineTo(13, -16);
    ctx.lineTo(13, -2);
    ctx.lineTo(22, -2);
    ctx.lineTo(0, 18);
    ctx.lineTo(-22, -2);
    ctx.lineTo(-13, -2);
    ctx.closePath();
    ctx.fillStyle = '#f2a93b';
    ctx.fill();
    ctx.strokeStyle = '#2e2f2e';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // ring the control the lesson is about
  if (!tv.ctrl) return;
  ctx.strokeStyle = `rgba(242,169,59,${0.55 + 0.45 * pulse})`;
  ctx.lineWidth = 4;
  const hb = hud.find((b) => b.id === tv.ctrl);
  if (hb) {
    rr(hb.x - 4, hb.y - 4, hb.w + 8, hb.h + 8, 10);
    ctx.stroke();
    return;
  }
  if (!G.touch) return;
  let id = tv.ctrl;
  if (controls().swap && (id === 'stickL' || id === 'stickR')) id = id === 'stickL' ? 'stickR' : 'stickL';
  const L = controlLayout();
  const c = L[id];
  if (!c || (id === 'pick' && !G.pickPrompt)) return;
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r + 8 + pulse * 6, 0, Math.PI * 2);
  ctx.stroke();
}

export { weaponLabel, BODY };

// Lobby hero: vanara champion standing on a mossy rock (or hovering in thumbnails).
const hero = {
  preview: true, name: '', x: -11, y: -8, w: 22, h: 42, vx: 0, vy: 0, facing: 1, crouch: false, onGround: true,
  walk: 0, spawnProt: 0, jetting: false, thrust: 0, thrustAng: 0, lean: 0, reloadT: 0, fireCD: 0, meleeAnim: 0,
  lastHurt: -9, burnT: 0, weapons: [{ key: 'assault', mag: 30, res: 120 }], cur: 0, aim: -0.12, maxHp: 300, hp: 300,
};
// A warm sandstone and mossy forest rock, drawn in hero-canvas units under the lobby hero.
const INK = '#2e2f2e';
function heroIsland(t) {
  const sway = Math.sin(t * 0.8) * 1.2;
  ctx.save();
  ctx.translate(0, 36 + sway);
  ctx.beginPath();
  ctx.moveTo(-46, 0);
  ctx.lineTo(46, 0);
  ctx.lineTo(38, 10);
  ctx.lineTo(22, 22);
  ctx.lineTo(6, 34);
  ctx.lineTo(-10, 28);
  ctx.lineTo(-28, 18);
  ctx.lineTo(-40, 8);
  ctx.closePath();
  ctx.fillStyle = '#a88456';
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (const [x, y, sz, lit] of [[-26, 8, 9, 1], [-4, 14, 11, 0], [18, 8, 9, 1], [6, 26, 7, 0], [-16, 20, 6, 1], [30, 6, 5, 0]]) {
    ctx.fillStyle = lit ? '#c8a675' : '#85653d';
    ctx.beginPath();
    ctx.moveTo(x - sz, y + sz * 0.3);
    ctx.lineTo(x - sz * 0.2, y - sz * 0.7);
    ctx.lineTo(x + sz, y - sz * 0.1);
    ctx.lineTo(x + sz * 0.3, y + sz * 0.7);
    ctx.closePath();
    ctx.fill();
  }
  const sh = ctx.createLinearGradient(0, 0, 0, 34);
  sh.addColorStop(0, 'rgba(0,0,0,0)');
  sh.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = sh;
  ctx.fillRect(-50, 0, 100, 36);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // Carved sandstone ledge with moss tufts
  const mg = ctx.createLinearGradient(0, -2, 0, 5);
  mg.addColorStop(0, '#d8b57e');
  mg.addColorStop(0.5, '#b68e58');
  mg.addColorStop(1, '#7c5c34');
  ctx.fillStyle = mg;
  rr(-47, -2, 94, 7, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#538a36';
  for (const gx of [-38, -22, 18, 34]) {
    ctx.beginPath();
    ctx.ellipse(gx, -2, 6, 2.2, 0, Math.PI, 0);
    ctx.fill();
  }
  // Small clay diya lamp on the rock
  ctx.fillStyle = '#9e4c24';
  ctx.beginPath();
  ctx.moveTo(26, -6); ctx.lineTo(35, -6); ctx.lineTo(33, -2); ctx.lineTo(28, -2); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#ffd55a';
  ctx.beginPath();
  ctx.ellipse(30.5, -8.5 + Math.sin(t * 7) * 0.4, 1.8, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  // vines
  ctx.strokeStyle = '#4f7c34';
  ctx.lineWidth = 1.4;
  for (const [vx, L] of [[-20, 22], [12, 30], [30, 16]]) {
    ctx.beginPath();
    ctx.moveTo(vx, 14);
    ctx.quadraticCurveTo(vx + 3, 14 + L * 0.6, vx + 1 + Math.sin(t + vx) * 2, 14 + L);
    ctx.stroke();
  }
  ctx.restore();
}

const heroSparks = [];
export function drawHero(c2d, w, h, color, t, scene = false) {
  const prev = ctx;
  const prevSolids = G.solids;
  ctx = c2d;
  G.solids = [];
  ctx.clearRect(0, 0, w, h);
  const sc = Math.min(w, h) / (scene ? 128 : 95);
  const bob = scene ? Math.sin(t * 0.8) * 1.2 : Math.sin(t * 2.2) * 3;
  hero.color = color;
  hero.skin = menuSkin;
  hero.weapons[0] = { key: (CHAR_PERKS[menuSkin] && CHAR_PERKS[menuSkin].starter) || 'assault', mag: 30, res: 120 };
  hero.lastShot = -9;
  hero.y = scene ? -8 : -42;
  hero.onGround = scene;
  hero.jetting = false;
  hero.thrust = 0;
  hero.thrustAng = 0;
  hero.lean = scene ? Math.sin(t * 1.4) * 0.025 : Math.sin(t * 0.9) * -0.05;
  hero.aim = -0.1 + Math.sin(t * 1.1) * 0.09;
  ctx.save();
  ctx.translate(w * 0.5, h * (scene ? 0.47 : 0.78));
  ctx.scale(sc, sc);
  if (scene) {
    heroIsland(t);
    ctx.globalCompositeOperation = 'lighter';
    glow('255,190,90', 30, 26, 26, 0.35 + 0.1 * Math.sin(t * 7));
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.translate(0, scene ? bob : bob / sc);
  ctx.globalCompositeOperation = 'lighter';
  glow('255,190,95', 0, scene ? 8 : -20, 70, scene ? 0.2 : 0.28);
  ctx.globalCompositeOperation = 'source-over';
  drawSoldier(hero);
  if (scene) {
    // Warm golden dust motes drifting gently upward around the rock
    if (heroSparks.length < 18 && Math.random() < 0.3) heroSparks.push({ x: (Math.random() - 0.5) * 76, y: 34, vx: (Math.random() - 0.5) * 8, vy: -12 - Math.random() * 14, life: 1.2 + Math.random() * 0.8, t: 0 });
    ctx.globalCompositeOperation = 'lighter';
    for (let i = heroSparks.length - 1; i >= 0; i--) {
      const p = heroSparks[i];
      p.t += 1 / 60;
      p.x += p.vx / 60;
      p.y += p.vy / 60;
      const k = 1 - p.t / p.life;
      if (k <= 0) { heroSparks.splice(i, 1); continue; }
      ctx.fillStyle = `rgba(255,${200 + 40 * k | 0},110,${k * 0.7})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 0.6 + k * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
  ctx = prev;
  G.solids = prevSolids;
}

// Weapon icon for menus, centred in its own canvas.
export function drawGunIcon(c2d, w, h, key) {
  const prev = ctx;
  ctx = c2d;
  ctx.clearRect(0, 0, w, h);
  const d = WEAPONS[key];
  const art = GUN_ART[key] || GUN_ART.pistol;
  const im = IMG[art.img];
  const fwd = d.len + 4;
  const total = fwd / (1 - art.grip[0]);
  const tall = im && im.width ? (total * im.height) / im.width : 22;
  const sc = Math.min((w * 0.9) / total, (h * 0.86) / tall);
  ctx.save();
  ctx.translate(w / 2 + (total / 2 - fwd) * sc, h / 2 + (art.grip[1] - 0.5) * tall * sc);
  drawGun(key, sc);
  ctx.restore();
  ctx = prev;
}
