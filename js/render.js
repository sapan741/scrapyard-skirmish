import { G, cam, view } from './state.js';
import { WEAPONS, NADES, NADE_TYPES, TEAM_COLORS, MATCH, BODY, MELEE, GUN_VIEW, WAVES, HEROES, heroOf, zoomOf } from './config.js';
import { formatTime, clamp } from './util.js';
import { rayWall, boxPhys } from './physics.js';
import { curW, shoulder, weaponLabel, jetNozzles, isEnemy, nadeLaunch, nadeToThrow, muzzleOf } from './combat.js';
import { standings } from './game.js';
import { trainingView } from './training.js';
import { catwalk } from './factory.js';
import { layoutButtons, sticks, STICK_R, aimIsFiring, isBtnDown, setHudButtons, mouseState, controlLayout, controls, hudBoxes } from './input.js';
import { drawTerrain, solidAt } from './terrain.js';
import { drawGunSprite, drawGunFit, GUN_ART } from './guns.js';
import { IMG, CHARS, BOT_SKINS, tilePattern, SMOKE_FRAMES } from './sprites.js';
import { glowSprite, softSprite, scorchSprite, metalPattern, cratePattern, sandbagPattern, hazardPattern, trussPattern, backdrop, solidDeco, hexA, RES } from './art.js';
import { drawWaterReflections, drawEmissiveBloom, drawAtmosphereParticles, drawGodRays, drawLightingPass } from './atmosphere.js';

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
const JET_BLUE = '#2f6fe0';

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
// The sky, the sun's glow and the sunset haze never change during a match, so they are painted
// once into a screen-sized picture and copied in a single draw each frame. Painting them live
// cost about three full screens of pixels every frame, which phones cannot afford at 60 fps.
const skyCache = { key: '', canvas: null };
function skyPicture(bd, W, H) {
  const key = `${G.map && G.map.name}|${W}|${H}`;
  if (skyCache.key === key && skyCache.canvas) return skyCache.canvas;
  const c = skyCache.canvas || document.createElement('canvas');
  // the sky is soft gradients only, so it is painted at screen size (not device pixels) and scaled up
  c.width = Math.max(1, Math.round(W));
  c.height = Math.max(1, Math.round(H));
  const g2 = c.getContext('2d');
  const [top, mid, low] = bd.sky;
  const g = g2.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, low);
  g2.fillStyle = g;
  g2.fillRect(0, 0, W, H);
  if (!bd.flat) {
    const sx = W * 0.7;
    const sy = H * 0.26;
    const R = Math.min(W, H);
    for (const [rgb, size, a] of [['255,200,140', R * 1.8, 0.3], ['255,225,185', R * 0.34, 0.55], ['255,245,225', R * 0.09, 0.9]]) {
      g2.globalAlpha = a;
      g2.drawImage(glowSprite(rgb), sx - size / 2, sy - size / 2, size, size);
    }
    g2.globalAlpha = 1;
  }
  // warm sunset haze over the whole scene
  const sun = g2.createLinearGradient(0, 0, 0, H);
  sun.addColorStop(0, 'rgba(70,32,68,0.34)');
  sun.addColorStop(0.55, 'rgba(218,98,42,0.22)');
  sun.addColorStop(1, 'rgba(255,180,75,0.24)');
  g2.fillStyle = sun;
  g2.fillRect(0, 0, W, H);
  skyCache.key = key;
  skyCache.canvas = c;
  return c;
}

function drawSky() {
  const { W, H } = view;
  const bd = backdrop(G.map);
  ctx.drawImage(skyPicture(bd, W, H), 0, 0, W, H);
  if (bd.flat || G.lowFx) return;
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

// Small live touches over the painted map art: flickering torches and lamps, shimmering
// water, waving flags and drifting kites (their positions come from the map's decor list).
const flick = (t, k) => 0.75 + 0.15 * Math.sin(t * 9.1 + k * 3.7) + 0.1 * Math.sin(t * 23.3 + k * 1.3);
function drawLive(m) {
  if (!m.live || !m.live.length) return;
  const t = G.time;
  ctx.save();
  for (let i = 0; i < m.live.length; i++) {
    const d = m.live[i];
    if (d.k === 'torch') {
      if (!inView(d.x - 60, d.y - 60, 120, 120)) continue;
      ctx.globalCompositeOperation = 'lighter';
      glow('255,170,70', d.x, d.y - 6, 120 * flick(t, i), 0.35 * flick(t * 1.3, i + 1));
      ctx.globalCompositeOperation = 'source-over';
      // the flame itself
      const h = 15 * flick(t * 1.7, i);
      ctx.fillStyle = '#ffd25a';
      ctx.beginPath();
      ctx.moveTo(d.x, d.y - h);
      ctx.quadraticCurveTo(d.x + 7, d.y - 3, d.x, d.y + 2);
      ctx.quadraticCurveTo(d.x - 7, d.y - 3, d.x, d.y - h);
      ctx.fill();
    } else if (d.k === 'lamp' || d.k === 'lantern') {
      const y = d.ly != null ? d.ly : (d.ly = d.k === 'lantern' ? ceilY(m, d.x, d.y) + 26 : d.y + 21);
      if (!inView(d.x - 50, y - 50, 100, 100)) continue;
      ctx.globalCompositeOperation = 'lighter';
      glow('255,200,120', d.x, y, 90, 0.18 + 0.08 * flick(t * 0.7, i));
      ctx.globalCompositeOperation = 'source-over';
    } else if (d.k === 'waterfall') {
      if (!inView(d.x0, d.y0, d.x1 - d.x0, d.y1 - d.y0)) continue;
      // falling streaks and spray where it lands
      ctx.fillStyle = 'rgba(235,250,255,0.6)';
      const span = d.y1 - d.y0;
      for (let k = 0; k < (d.x1 - d.x0) / 7; k++) {
        const x = d.x0 + 4 + ((k * 7.3) % (d.x1 - d.x0 - 8));
        const y = d.y0 + ((t * (260 + (k % 4) * 40) + k * 97) % span);
        ctx.fillRect(x, y, 2.2, 26 + (k % 3) * 10);
      }
      ctx.fillStyle = 'rgba(240,252,255,0.45)';
      for (let k = 0; k < 9; k++) {
        const a = t * 3 + k * 1.7;
        ctx.beginPath();
        ctx.arc(d.x0 + ((k * 23 + t * 30) % (d.x1 - d.x0 + 40)) - 20, d.y1 - 8 - Math.abs(Math.sin(a)) * 18, 7 + (k % 3) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (d.k === 'water') {
      if (!inView(d.x0, d.y - 10, d.x1 - d.x0, 140)) continue;
      ctx.strokeStyle = d.murky ? 'rgba(200,196,140,0.5)' : 'rgba(190,240,235,0.55)';
      ctx.lineWidth = 2.2;
      for (let k = 0; k < (d.x1 - d.x0) / 50; k++) {
        const x = d.x0 + ((k * 53 + t * (14 + (k % 3) * 6)) % (d.x1 - d.x0 - 40));
        const y = d.y + (d.h ? 6 + ((k * 37) % Math.max(4, d.h - 14)) : 18 + ((k * 37) % 90));
        const a = 0.5 + 0.5 * Math.sin(t * 2 + k);
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 10, y - 4, x + 20, y);
        ctx.quadraticCurveTo(x + 30, y + 4, x + 40, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (d.k === 'flag') {
      const top = d.y - d.h;
      if (!inView(d.x - 10, top - 10, 70, d.h + 20)) continue;
      ctx.strokeStyle = '#5a3a20';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x, top);
      ctx.stroke();
      ctx.fillStyle = '#e8762b';
      ctx.strokeStyle = '#2b1d14';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(d.x, top + 2);
      for (let k = 1; k <= 6; k++) ctx.lineTo(d.x + k * 8, top + 2 + Math.sin(t * 5 - k * 0.9 + i) * 2.5 * (k / 6));
      ctx.lineTo(d.x + 40 + Math.sin(t * 5 + i) * 2, top + 16);
      for (let k = 6; k >= 0; k--) ctx.lineTo(d.x + k * 8, top + 30 + Math.sin(t * 5 - k * 0.9 + i) * 2.5 * (k / 6));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (d.k === 'kite') {
      const x = d.x + Math.sin(t * 0.35 + i) * 60;
      const y = d.y + Math.sin(t * 0.8 + i * 2) * 22;
      if (!inView(x - 30, y - 30, 60, 120)) continue;
      const a = Math.sin(t * 1.3 + i) * 0.25;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.fillStyle = d.c;
      ctx.strokeStyle = '#2b1d14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(18, 0);
      ctx.lineTo(0, 22);
      ctx.lineTo(-18, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = d.c;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 22);
      ctx.quadraticCurveTo(-10 + Math.sin(t * 3) * 6, 36, 0, 48);
      ctx.quadraticCurveTo(10 - Math.sin(t * 3) * 6, 60, -2, 72);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 140, y + 200, x + 220, y + 520);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// the front of a shallow pool's water, drawn over soldiers so they look like they are wading
function drawPoolFront() {
  const t = G.time;
  for (const P of (G.map && G.map.pools) || []) {
    if (!inView(P[0], P[2] - 10, P[1] - P[0], P[3] - P[2] + 20)) continue;
    ctx.fillStyle = 'rgba(52,150,160,0.55)';
    ctx.fillRect(P[0], P[2], P[1] - P[0], P[3] - P[2]);
    ctx.fillStyle = 'rgba(190,240,235,0.7)';
    for (let x = P[0]; x < P[1]; x += 24) ctx.fillRect(x + Math.sin(t * 2 + x * 0.05) * 3, P[2] + Math.sin(t * 3 + x * 0.1) * 1.2, 14, 2.4);
  }
}

function ceilY(m, x, y) {
  let yy = y;
  while (yy > 0 && !solidAt(m.terrain, x, yy)) yy -= 2;
  return yy;
}

function drawPlanks() {
  if (G.map && G.map.art) return; // painted into the map art
  const city = G.map && G.map.style === 'city';
  const factory = G.map && G.map.style === 'factory';
  for (const r of G.solids) {
    if (!inView(r.x, r.y, r.w, r.h)) continue;
    if (city) { drawGirder(r); continue; }
    if (factory) { catwalk(ctx, r); continue; }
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
  // toxic sludge
  for (const hz of m.hazards || []) {
    if (!inView(hz.x, hz.y, hz.w, hz.h)) continue;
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

function drawTerrainArena() {
  const m = G.map;
  const hw = cam.vw / 2 + 40;
  const hh = cam.vh / 2 + 40;
  drawTerrain(ctx, m, { x0: cam.x - hw, x1: cam.x + hw, y0: cam.y - hh, y1: cam.y + hh }, makeCanvas, 3);
  drawLive(m);
  drawPlanks();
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

let menuSkin = CHARS[0];
export function setMenuSkin(k) { if (CHARS.includes(k) || (HEROES[k] && HEROES[k].built)) menuSkin = k; }
function skinOf(s) {
  if (s.hero && HEROES[s.hero] && HEROES[s.hero].built) return s.hero;
  if (s.preview) return menuSkin;
  if (!s.bot) return CHARS.includes(s.skin) ? s.skin : CHARS[0];
  if (CHARS.includes(s.skin)) return s.skin;
  let h = 0;
  for (const ch of s.name || '') h = (h * 31 + ch.charCodeAt(0)) | 0;
  return CHARS[Math.abs(h) % CHARS.length];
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

// Twin-tank jetpack on the back, in rig pixels.
function drawJetpack(s, lift) {
  const top = -44 + lift;
  return; // everyone flies on jet boots now (see jetNozzles); the back pack is no longer drawn
  for (const x of [-30, -21]) {
    const jg = ctx.createLinearGradient(x, 0, x + 9, 0);
    jg.addColorStop(0, '#5d6874');
    jg.addColorStop(0.45, '#c3ccd6');
    jg.addColorStop(1, '#46505a');
    ctx.fillStyle = jg;
    rr(x, top, 9, 30, 4);
    ctx.fill();
    ctx.strokeStyle = '#363645';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.fillStyle = s.thrust > 0.1 ? '#ffb347' : '#d94e4e';
  ctx.fillRect(-26, top + 5, 4, 3);
}

function drawThrusters(s) {
  const nz = jetNozzles(s);
  const a = s.thrustAng;
  const k = s.thrust;
  const ex = Math.sin(a);
  const ey = Math.cos(a);
  // warm light pool where the blast hits a surface
  if (k > 0.2) {
    const mx = (nz[0].x + nz[1].x) / 2;
    const my = (nz[0].y + nz[1].y) / 2;
    const reach = 140;
    const t = rayWall(mx, my, ex * reach, ey * reach);
    if (t < 1) {
      const hx = mx + ex * reach * t;
      const hy = my + ey * reach * t;
      ctx.globalCompositeOperation = 'lighter';
      ctx.save();
      ctx.translate(hx, hy);
      ctx.scale(1, 0.35);
      glow('255,150,70', 0, 0, 120 * k * (1 - t * 0.7), 0.55 * (1 - t * 0.6));
      ctx.restore();
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  {
    bootFlames(s, nz, a, k);
    return;
  }
  for (let i = 0; i < 2; i++) {
    const n = nz[i];
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(-a);
    // nozzle bell
    const bg = ctx.createLinearGradient(-3, 0, 3, 0);
    bg.addColorStop(0, '#2a2f35');
    bg.addColorStop(0.5, '#6d7681');
    bg.addColorStop(1, '#22262b');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-1.6, -1.5);
    ctx.lineTo(1.6, -1.5);
    ctx.lineTo(2.8, 3.5);
    ctx.lineTo(-2.8, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    if (k > 0.03) {
      const flick = 0.85 + Math.random() * 0.3;
      const speedStretch = 1 + Math.min(0.6, Math.abs(s.vy) / 1500);
      const L = (17 + i * 2) * k * flick * speedStretch;
      const w = 2.9 * (0.65 + 0.35 * k);
      const fl = IMG.flame;
      if (fl && !fl.stub && fl.width) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(fl, -w * 1.6, 2, w * 3.2, L * 1.9);
        ctx.globalCompositeOperation = 'lighter';
      }
      glow('255,130,40', 0, 3 + L * 0.45, 42 * k, 0.55);
      glow('255,240,190', 0, 4, 13 * k, 0.95);
    } else if (!s.onGround) {
      // pilot light while gliding
      glow('110,170,255', 0, 4.5, 9, 0.7);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }
}

// Jet-boot exhaust: a short, sharp layered cone from each heel nozzle (the bell is in the leg art).
function bootFlames(s, nz, a, k) {
  for (let i = 0; i < 2; i++) {
    const n = nz[i];
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(-a);
    if (k > 0.03) {
      const flick = 0.9 + Math.random() * 0.2;
      const L = (8 + i * 0.8) * (0.55 + 0.45 * k) * flick;
      const w = 1.9;
      const cone = (len, wid, col) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(-wid, 0);
        ctx.quadraticCurveTo(-wid * 0.9, len * 0.45, 0, len);
        ctx.quadraticCurveTo(wid * 0.9, len * 0.45, wid, 0);
        ctx.closePath();
        ctx.fill();
      };
      cone(L, w, 'rgba(240,90,20,0.95)');
      cone(L * 0.72, w * 0.68, 'rgba(255,190,50,1)');
      cone(L * 0.42, w * 0.38, 'rgba(255,250,225,1)');
      ctx.globalCompositeOperation = 'lighter';
      glow('255,140,50', 0, 2, 10 * k, 0.35);
    } else if (!s.onGround) {
      ctx.globalCompositeOperation = 'lighter';
      glow('110,170,255', 0, 1, 5, 0.6);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }
}

function drawSoldier(s) {
  const cx = s.x + s.w / 2;
  const feet = s.y + s.h;
  const f = s.facing;
  const crouch = s.crouch;
  const t = G.time;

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
    ctx.globalAlpha = 0.22;
    ctx.drawImage(glowSprite('8,10,14'), cx - 30, by - 30, 60, 60);
    ctx.globalAlpha = 1;
  }

  ctx.save();
  if (s.spawnProt > 0 && Math.floor(t * 12) % 2 === 0) ctx.globalAlpha = 0.5;
  const skin = skinOf(s);
  const part = (k) => IMG[`${skin}.${k}`];

  // pose, in sprite pixels: feet at 0, up is negative
  const moving = s.onGround && Math.abs(s.vx) > 20;
  const ph = s.walk;
  let legs;
  if (crouch) legs = [1.1, 0.7];
  else if (!s.onGround) legs = [0.45 + Math.sin(t * 6) * 0.06, -0.25];
  else if (moving) {
    const k = Math.min(1, Math.abs(s.vx) / 200);
    legs = [Math.sin(ph) * 0.7 * k, Math.sin(ph + Math.PI) * 0.7 * k];
  } else legs = [0.06, -0.06];
  const bob = moving ? Math.abs(Math.sin(ph)) * 3 : Math.sin(t * 2) * 0.8;
  const drop = crouch ? 22 : 0;
  const hipY = -21 + drop * 0.45;

  const h = HEROES[s.hero || skin] || HEROES[skin];
  const rig = (h && h.rig) || { scale: 1, bodyW: 1 };
  ctx.translate(cx, feet);
  ctx.scale(f * RIG * rig.scale, RIG * rig.scale);
  ctx.translate(0, hipY);
  ctx.rotate(s.lean * f);
  ctx.translate(0, -hipY);

  drawJetpack(s, -drop - bob);
  const body = part('body_front');
  const wings = part('wings');
  const horse = part('horse');
  const by = -46 + drop - bob * 0.5 - (horse && horse.width ? 4 : 0);
  const phaseId = (s.id || 1) * 1.7;
  if (wings && wings.width) {
    const flap = !s.onGround
      ? Math.sin(t * 14 + phaseId) * 0.35 - 0.16
      : Math.sin(t * 2.4 + phaseId) * 0.08;
    ctx.save();
    ctx.translate(-body.width / 2 + 5, by + 10);
    ctx.rotate(flap);
    ctx.drawImage(wings, -wings.width + 6, -wings.height * 0.72, wings.width, wings.height);
    ctx.restore();
  }
  const tail = part('tail');
  if (tail && tail.width) {
    const speedK = Math.min(1, Math.hypot(s.vx, s.vy) / 260);
    const isStinger = skin === 'scorpion';
    const wag = isStinger
      ? Math.sin(t * 3.8 + phaseId) * 0.11 - (s.fireCD > 0 ? 0.12 : 0)
      : !s.onGround
        ? -0.5 - Math.min(0.45, (s.thrust || 0) * 0.35) + Math.sin(t * 10 + phaseId) * 0.14
        : moving
          ? -0.25 + Math.sin(ph * 1.2) * 0.22 * speedK
          : Math.sin(t * 2.6 + phaseId) * 0.18 + Math.sin(t * 5.2 + phaseId) * 0.05;
    ctx.save();
    if (horse && horse.width) {
      ctx.translate(-horse.width * 0.45, hipY - 5 + drop * 0.3);
    } else if (isStinger) {
      ctx.translate(-body.width / 2 + 4, by + body.height - 8);
    } else {
      ctx.translate(-body.width / 2 + 5, by + body.height - 6);
    }
    ctx.rotate(wag);
    if (isStinger) {
      ctx.drawImage(tail, -tail.width * 0.78, -tail.height * 0.82, tail.width, tail.height);
    } else {
      ctx.drawImage(tail, -tail.width * 0.78, -tail.height * 0.54, tail.width, tail.height);
    }
    ctx.restore();
  }
  if (horse && horse.width) {
    const leg = part('leg');
    for (const [ang, hx] of [[legs[1], -14], [-legs[0] * 0.7, -9], [legs[0], 9], [-legs[1] * 0.7, 14]]) {
      ctx.save();
      ctx.translate(hx, hipY + 1);
      ctx.rotate(-ang);
      ctx.drawImage(leg, -leg.width / 2, -2, leg.width, leg.height);
      ctx.restore();
    }
    ctx.drawImage(horse, -horse.width * 0.5, hipY - 12 + drop * 0.3, horse.width, horse.height);
  } else {
    for (const [i, hx] of [[1, -7], [0, 7]]) {
      const leg = part('leg');
      ctx.save();
      ctx.translate(hx, hipY);
      ctx.rotate(-legs[i]);
      ctx.drawImage(leg, -leg.width / 2, -2, leg.width, leg.height);
      ctx.restore();
    }
  }
  const bxOff = horse && horse.width ? 2 : 0;
  ctx.drawImage(body, -body.width / 2 + bxOff, by, body.width, body.height);
  // belt in the soldier's own colour, so teams and FFA colours stay readable
  ctx.fillStyle = s.color;
  ctx.fillRect(-body.width / 2 + 2 + bxOff, by + body.height - 9, body.width - 4, 5);
  ctx.fillStyle = 'rgba(54,54,69,0.9)';
  ctx.fillRect(-body.width / 2 + 2 + bxOff, by + body.height - 4, body.width - 4, 1.5);
  const hurtNow = G.time - s.lastHurt < 0.3;
  const head = part(hurtNow ? 'head_hurt' : s.fireCD > 0 ? 'head_focus' : 'head');
  ctx.drawImage(head, -head.width / 2 + 2 + bxOff, by - head.height + 11 - bob * 0.3, head.width, head.height);
  ctx.restore();

  if (s.braceT > 0) {
    // Earthen Brace fortified bronze-amber dome around Bear
    ctx.save();
    ctx.strokeStyle = 'rgba(244,180,56,0.9)';
    ctx.fillStyle = 'rgba(216,140,62,0.14)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, s.y + s.h * 0.5, 29, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (s.bulwarkT > 0) {
    // Bulwark Rush forward bronze shield arc
    ctx.save();
    ctx.strokeStyle = 'rgba(235,172,72,0.95)';
    ctx.fillStyle = 'rgba(222,150,68,0.22)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    const ang0 = f > 0 ? -Math.PI * 0.42 : Math.PI * 0.58;
    const ang1 = f > 0 ? Math.PI * 0.42 : Math.PI * 1.42;
    ctx.arc(cx + f * 6, s.y + s.h * 0.52, 26, ang0, ang1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + f * 6, s.y + s.h * 0.52, 24, ang0, ang1);
    ctx.fill();
    ctx.restore();
  }
  if (s.stampedeT > 0) {
    ctx.globalCompositeOperation = 'lighter';
    glow('235,180,75', cx + f * 12, s.y + s.h * 0.55, 42, 0.45);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (s.pounceT > 0 || s.swoopT > 0) {
    ctx.globalCompositeOperation = 'lighter';
    glow(s.swoopT > 0 ? '255,110,45' : '255,170,65', cx, s.y + s.h * 0.55, 44, 0.55);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (s.venomT > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(124,255,74,0.75)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, s.y + s.h * 0.5, 19, t * 5, t * 5 + Math.PI * 1.3);
    ctx.stroke();
    ctx.restore();
  }
  if (s.dazzleT > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(255,235,120,${0.4 + 0.3 * Math.sin(t * 20)})`;
    ctx.beginPath();
    ctx.arc(cx, s.y + 8, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (s.slamming) {
    // Vault Slam energetic golden trail
    ctx.globalCompositeOperation = 'lighter';
    glow('255,212,72', cx, s.y + s.h * 0.6, 52, 0.55);
    ctx.globalCompositeOperation = 'source-over';
  }

  // arms + weapon in world space (two-handed grip); the sprite shoulder sits on the body,
  // a little below the gameplay shoulder that bullets come from
  const gs = shoulder(s);
  const sh = { x: gs.x, y: gs.y + ARM_DROP };
  const w = curW(s);
  const a = s.aim;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const recoil = s.fireCD > 0 && w ? Math.max(0, s.fireCD / WEAPONS[w.key].rate - 0.6) * 4 : 0;
  const reloadDip = s.reloadT > 0 ? 1.5 : 0;
  const gx = sh.x + dx * (9 - recoil);
  const gy2 = sh.y + 2 + reloadDip + dy * (9 - recoil);
  const len = (w ? WEAPONS[w.key].len : 14) * GUN_HELD;
  const fgx = gx + dx * len * 0.55;
  const fgy = gy2 + dy * len * 0.55;
  const offW = s.dual ? s.weapons[1 - s.cur] : null;
  ctx.save();
  if (s.spawnProt > 0 && Math.floor(t * 12) % 2 === 0) ctx.globalAlpha = 0.5;
  if (s.meleeAnim > 0) {
    // punch: the gun drops into the back hand while the front fist jabs straight out
    const k = 1 - s.meleeAnim / MELEE.anim;
    // snap out fast, hold a moment at full reach, then pull back
    const ext = k < 0.25 ? k / 0.25 : k < 0.5 ? 1 : Math.max(0, 1 - (k - 0.5) / 0.5);
    const am = Math.atan2(Math.sin(s.aim), Math.cos(s.aim));
    const pa = f > 0 ? clamp(am, -0.35, 0.35) : am > 0 ? Math.max(am, Math.PI - 0.35) : Math.min(am, -Math.PI + 0.35);
    const hx = sh.x - f * 2 - Math.cos(a) * ext * 4;
    const hy = sh.y + 5;
    const ga = a + f * (0.45 * ext + 0.12);
    spriteArm(skin, sh.x - f * 3, sh.y, hx, hy);
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(ga);
    if (Math.cos(ga) < 0) ctx.scale(1, -1);
    if (w) drawGun(w.key, GUN_HELD);
    ctx.restore();
    const reach = 7 + 19 * ext;
    const fx2 = sh.x + Math.cos(pa) * reach;
    const fy2 = sh.y + 1 + Math.sin(pa) * reach;
    // speed streaks behind the fist at full stretch
    if (ext > 0.55) {
      ctx.strokeStyle = `rgba(255,255,255,${0.7 * ext})`;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const o of [-4, 0, 4]) {
        ctx.moveTo(fx2 - Math.cos(pa) * 8, fy2 + o - Math.sin(pa) * 8);
        ctx.lineTo(fx2 - Math.cos(pa) * (18 + Math.abs(o) * -1), fy2 + o * 1.3 - Math.sin(pa) * 18);
      }
      ctx.stroke();
    }
    spriteArm(skin, sh.x + f * 1, sh.y, fx2, fy2, 1.35);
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
    // back arm to the foregrip
    spriteArm(skin, sh.x - f * 3, sh.y, fgx, fgy);
  }
  ctx.save();
  ctx.translate(gx, gy2);
  ctx.rotate(a);
  if (dx < 0) ctx.scale(1, -1);
  if (w) drawGun(w.key, GUN_HELD);
  ctx.restore();
  spriteArm(skin, sh.x + f * 1, sh.y, gx, gy2);
  }
  ctx.restore();

  drawThrusters(s);

  // hit flash
  if (G.time - s.lastHurt < 0.08) {
    ctx.globalCompositeOperation = 'lighter';
    glow('255,255,255', cx, s.y + s.h / 2, 46, 0.5);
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

  if (s !== G.player && !s.preview && !G.noHud) {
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
// Where to draw a projectile along its true barrel path without sideways deflection.
function seen(b) {
  const sp = Math.hypot(b.vx, b.vy) || 1;
  const ux = b.vx / sp;
  const uy = b.vy / sp;
  if (b.mx == null) return { x: b.x, y: b.y, ux, uy, out: Infinity };
  const rx = b.mx - b.x;
  const ry = b.my - b.y;
  const out = -(rx * ux + ry * uy);
  if (out < 0 && Math.hypot(rx, ry) > 2) return null;
  return { x: b.x, y: b.y, ux, uy, out: Math.max(0, out) };
}
// Flamethrower: a stream of cartoon flame tongues that grow, redden and turn to smoke as
// they age, plus a bright jet at the nozzle while the trigger is held. Drawn normally (not
// additive), so the fire reads on light skies as well as in dark tunnels.
const FLAME_STOPS = [
  [0, [255, 236, 150]],
  [0.2, [255, 196, 60]],
  [0.45, [255, 128, 30]],
  [0.7, [226, 66, 28]],
  [1, [150, 40, 24]],
];
function flameCol(t, a = 1) {
  let i = 0;
  while (i < FLAME_STOPS.length - 2 && t > FLAME_STOPS[i + 1][0]) i++;
  const [t0, c0] = FLAME_STOPS[i];
  const [t1, c1] = FLAME_STOPS[i + 1];
  const k = clamp((t - t0) / (t1 - t0), 0, 1);
  const c = c0.map((v, j) => Math.round(v + (c1[j] - v) * k));
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}
// one upright flame tongue: a round base and a flickering tip
function tongue(x, y, r, tip, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.bezierCurveTo(x - r, y + r * 1.2, x + r, y + r * 1.2, x + r, y);
  ctx.bezierCurveTo(x + r, y - r * 0.6, x + r * 0.3, y - tip * 0.6, x + r * 0.15, y - tip);
  ctx.bezierCurveTo(x - r * 0.2, y - tip * 0.55, x - r, y - r * 0.5, x - r, y);
  ctx.closePath();
  ctx.fill();
}
function drawFlames() {
  const life = WEAPONS.flamer.life;
  const list = [];
  for (const b of G.bullets) {
    if (b.kind !== 'flame') continue;
    const v = seen(b);
    if (v && inView(v.x - 45, v.y - 45, 90, 90)) list.push([b, v]);
  }
  // oldest first, so smoke sits behind and the hot new flame on top
  list.sort((a, b) => a[0].life - b[0].life);
  for (const [b, v] of list) {
    const age = 1 - clamp(b.life / life, 0, 1);
    const sd = b.sd ?? ((Math.abs(b.vx * 13 + b.vy * 7) % 100) / 100);
    const flick = 0.82 + 0.18 * Math.sin(G.time * 34 + sd * 40);
    const r = (5 + age * 17) * flick;
    if (age > 0.8) {
      // burnt out: a fading puff of dark smoke drifting up
      const a = (1 - age) / 0.2;
      ctx.fillStyle = `rgba(74,66,62,${(0.35 * a).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(v.x, v.y - (age - 0.8) * 60, r * 1.25, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    const tip = r * (1.7 + 0.6 * Math.sin(G.time * 22 + sd * 17));
    // a second tongue just behind fills the gap to the previous one, so the stream is solid
    tongue(v.x - v.ux * r * 0.9, v.y - v.uy * r * 0.9, r * 0.8, tip * 0.8, flameCol(Math.min(1, age + 0.2), 0.9));
    tongue(v.x, v.y, r, tip, flameCol(Math.min(1, age + 0.25), 0.92));
    tongue(v.x + r * 0.08, v.y + r * 0.15, r * 0.62, tip * 0.62, flameCol(Math.max(0, age - 0.25), 0.95));
    if (age < 0.35) tongue(v.x + r * 0.1, v.y + r * 0.25, r * 0.3, tip * 0.35, 'rgba(255,252,230,0.95)');
  }
  // heat glow around the young flame
  ctx.globalCompositeOperation = 'lighter';
  for (const [b, v] of list) {
    const age = 1 - clamp(b.life / life, 0, 1);
    if (age < 0.45) glow('255,150,50', v.x, v.y, 10 + age * 40, 0.28);
  }
  ctx.globalCompositeOperation = 'source-over';
  // the jet leaving the nozzle while the trigger is held
  for (const s of G.soldiers) {
    if (!s.alive || G.time - s.lastShot > 0.07) continue;
    const w = curW(s);
    if (!w || WEAPONS[w.key].proj !== 'flame') continue;
    const m = muzzleOf(s);
    if (!inView(m.x - 40, m.y - 40, 80, 80)) continue;
    const ux = Math.cos(s.aim);
    const uy = Math.sin(s.aim);
    const len = 30 + 8 * Math.sin(G.time * 40);
    const ex = m.x + ux * len;
    const ey = m.y + uy * len;
    ctx.globalAlpha = 0.65;
    ctx.fillStyle = '#ff9a32';
    ctx.beginPath();
    ctx.moveTo(m.x - uy * 2.5, m.y + ux * 2.5);
    ctx.lineTo(ex - uy * 9, ey + ux * 9);
    ctx.lineTo(ex + uy * 9, ey - ux * 9);
    ctx.lineTo(m.x + uy * 2.5, m.y - ux * 2.5);
    ctx.closePath();
    ctx.fill();
    const mx = m.x + ux * len * 0.55;
    const my = m.y + uy * len * 0.55;
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = '#fff5cc';
    ctx.beginPath();
    ctx.moveTo(m.x - uy * 1.6, m.y + ux * 1.6);
    ctx.lineTo(mx - uy * 5, my + ux * 5);
    ctx.lineTo(mx + uy * 5, my - ux * 5);
    ctx.lineTo(m.x + uy * 1.6, m.y - ux * 1.6);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighter';
    glow('255,190,90', m.x + ux * 6, m.y + uy * 6, 16, 0.7);
    ctx.globalCompositeOperation = 'source-over';
  }
}

function drawProjectiles() {
  ctx.globalCompositeOperation = 'lighter';
  for (const b0 of G.bullets) {
    if (b0.kind === 'flame') continue; // drawn by drawFlames
    const v = seen(b0);
    if (!v) continue;
    const bx = v.x;
    const by = v.y;
    if (!inView(bx - 150, by - 150, 300, 300)) continue;
    if (b0.kind === 'rocket') {
      glow('255,170,70', bx, by, 40, 0.8);
    } else if (b0.kind === 'chakra') {
      glow('255,212,80', bx, by, 34, 0.72);
      ctx.strokeStyle = 'rgba(255,236,140,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, 13, G.time * 24, G.time * 24 + Math.PI * 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bx, by, 13, G.time * 24 + Math.PI, G.time * 24 + Math.PI * 1.85);
      ctx.stroke();
    } else if (b0.kind === 'gada') {
      const ang = Math.atan2(b0.vy, b0.vx);
      glow('255,210,75', bx, by, 44, 0.72);
      ctx.save();
      ctx.translate(bx, by);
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
    } else if (b0.kind === 'trishul' || b0.kind === 'warbow') {
      glow(b0.kind === 'warbow' ? '255,212,110' : '190,235,255', bx, by, 26, 0.55);
      const ang = Math.atan2(b0.vy, b0.vx);
      ctx.strokeStyle = b0.kind === 'warbow' ? 'rgba(255,220,120,0.75)' : 'rgba(180,235,255,0.55)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - Math.cos(ang) * (b0.kind === 'warbow' ? 28 : 44), by - Math.sin(ang) * (b0.kind === 'warbow' ? 28 : 44));
      ctx.stroke();
    } else if (b0.kind === 'katar') {
      const ang = Math.atan2(b0.vy, b0.vx);
      glow('255,190,85', bx, by, 28, 0.65);
      ctx.strokeStyle = 'rgba(255,232,160,0.95)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - Math.cos(ang) * 24, by - Math.sin(ang) * 24);
      ctx.stroke();
    } else if (b0.kind === 'mortar') {
      glow('255,165,65', bx, by, 38, 0.8);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#c88224';
      ctx.strokeStyle = '#141216';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
    } else if (b0.kind === 'stinger') {
      const ang = Math.atan2(b0.vy, b0.vx);
      glow('124,255,74', bx, by, 20, 0.6);
      ctx.strokeStyle = '#7cff4a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - Math.cos(ang) * 20, by - Math.sin(ang) * 20);
      ctx.stroke();
    } else if (b0.kind === 'horncannon') {
      const ang = Math.atan2(b0.vy, b0.vx);
      glow('255,180,85', bx, by, 24, 0.65);
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = '#f0b868';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - Math.cos(ang) * 22, by - Math.sin(ang) * 22);
      ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
    } else {
      const len = Math.min(TRACER_LEN[b0.key] || 40, v.out);
      const ux = v.ux;
      const uy = v.uy;
      const tx = bx - ux * len;
      const ty = by - uy * len;
      const heavy = b0.key === 'sniper';
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineCap = 'round';
      // Fast two-segment tapered strokes replace per-bullet linear gradients (zero GC).
      const mx = bx - ux * len * 0.5;
      const my = by - uy * len * 0.5;
      ctx.strokeStyle = '#ff8814';
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = heavy ? 3.8 : 2.8;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.strokeStyle = '#ffaa28';
      ctx.globalAlpha = 0.92;
      ctx.lineWidth = heavy ? 4.2 : 3.1;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(mx, my);
      ctx.stroke();
      ctx.strokeStyle = '#fffbe0';
      ctx.globalAlpha = 0.95;
      ctx.lineWidth = heavy ? 1.8 : 1.3;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - ux * len * 0.48, by - uy * len * 0.48);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'lighter';
      glow('255,200,110', bx, by, heavy ? 14 : 8, 0.6);
    }
  }
  for (const b of G.beams) {
    const bx0 = Math.min(b.x0, b.x1) - 30;
    const by0 = Math.min(b.y0, b.y1) - 30;
    if (!inView(bx0, by0, Math.abs(b.x1 - b.x0) + 60, Math.abs(b.y1 - b.y0) + 60)) continue;
    const k = b.t / b.max;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#50dcff';
    ctx.globalAlpha = 0.35 * k;
    ctx.lineWidth = 12 * k + 2;
    ctx.beginPath();
    ctx.moveTo(b.x0, b.y0);
    ctx.lineTo(b.x1, b.y1);
    ctx.stroke();
    ctx.strokeStyle = '#e6ffff';
    ctx.globalAlpha = k;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = 1;
    glow('120,240,255', b.x1, b.y1, 50 * k, k);
  }
  ctx.globalCompositeOperation = 'source-over';

  for (const b of G.bullets) {
    if (b.kind !== 'rocket' && b.kind !== 'chakra' && b.kind !== 'trishul') continue;
    const v = seen(b);
    if (!v || !inView(v.x - 40, v.y - 40, 80, 80)) continue;
    ctx.save();
    ctx.translate(v.x, v.y);
    if (b.kind === 'chakra') {
      ctx.rotate(G.time * 24);
      const im = IMG.gun_chakra;
      if (im && !im.stub && im.width) ctx.drawImage(im, -12, -12, 24, 24);
      ctx.restore();
      continue;
    }
    if (b.kind === 'trishul') {
      ctx.rotate(Math.atan2(b.vy, b.vx));
      const im = IMG.gun_trishul;
      if (im && !im.stub && im.width) ctx.drawImage(im, -28, -6.5, 36, 13);
      ctx.restore();
      continue;
    }
    ctx.rotate(Math.atan2(b.vy, b.vx));
    // the same warhead that sits in the launcher: tail tube with fins, olive body, brass tip
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#07080a';
    ctx.lineWidth = 1.2;
    ctx.fillStyle = '#3a3f47';
    ctx.beginPath();
    ctx.moveTo(-15, -5); ctx.lineTo(-10, -1.6); ctx.lineTo(-10, 1.6); ctx.lineTo(-15, 5); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillRect(-13, -1.6, 9, 3.2);
    ctx.strokeRect(-13, -1.6, 9, 3.2);
    ctx.fillStyle = '#6b7a3c';
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.quadraticCurveTo(-5, -5.5, 1, -5.5);
    ctx.lineTo(11, -1.4); ctx.lineTo(11, 1.4);
    ctx.lineTo(1, 5.5);
    ctx.quadraticCurveTo(-5, 5.5, -5, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c8a24a';
    ctx.fillRect(-1.5, -5.2, 2.4, 10.4);
    ctx.fillStyle = '#e0c070';
    ctx.beginPath();
    ctx.moveTo(11, -1.4); ctx.lineTo(15, 0); ctx.lineTo(11, 1.4); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  for (const n of G.nades) {
    if (!inView(n.x - 50, n.y - 50, 100, 100)) continue;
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
      const nh = n.type === 'prox' ? 7 : 9.5; // half size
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
  for (const tr of G.traps || []) {
    if (!inView(tr.x - 24, tr.y - 24, 48, 48)) continue;
    ctx.save();
    ctx.translate(tr.x, tr.y);
    ctx.fillStyle = tr.arm <= 0 ? '#4d385e' : '#32253e';
    ctx.strokeStyle = '#141216';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 10, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (tr.arm <= 0 && Math.floor(G.time * 4) % 2 === 0) {
      ctx.fillStyle = '#7cff4a';
      ctx.beginPath();
      ctx.arc(0, -4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  for (const c of G.clouds) {
    if (!inView(c.x - c.r * 1.6, c.y - c.r * 1.6, c.r * 3.2, c.r * 3.2)) continue;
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

const smokeColorCache = new Map();
function smokeMeta(color) {
  let info = smokeColorCache.get(color);
  if (!info) {
    const rgb = color.slice(5, -1);
    const parts = rgb.split(',');
    const sum = (+parts[0] || 0) + (+parts[1] || 0) + (+parts[2] || 0);
    info = { rgb, dark: sum < 330 };
    smokeColorCache.set(color, info);
  }
  return info;
}

function drawParticles() {
  const P = G.particles;
  // normal-blend pass: smoke, debris, shells
  for (let i = 0; i < P.length; i++) {
    const p = P[i];
    const pad = Math.max(48, (p.size || 10) * 3);
    if (!inView(p.x - pad, p.y - pad, pad * 2, pad * 2)) continue;
    const k = p.life / p.max;
    if (p.type === 'smoke') {
      const { rgb, dark } = smokeMeta(p.color);
      ctx.globalAlpha = Math.min(1, k * 1.4) * 0.8;
      const s = p.size * (dark ? 3 : 2.4);
      const im = dark && IMG[`smoke${(p.seed * SMOKE_FRAMES) | 0}`];
      if (im && !im.stub && im.width) spriteAt(im, p.x, p.y, (p.seed || 0) * 6.28, s, s);
      else ctx.drawImage(softSprite(rgb, rgb), p.x - s / 2, p.y - s / 2, s, s);
    } else if (p.type === 'dirt') {
      // dirt and smoke cloud: swells as it rises, darker in the middle, then thins out
      const age = 1 - k;
      const rad = p.size * (0.7 + age * 1.3);
      const a = Math.min(1, k * 1.8) * 0.85;
      const soft = softSprite(p.rgb, 'dirt' + p.rgb);
      ctx.globalAlpha = a;
      ctx.drawImage(soft, p.x - rad, p.y - rad, rad * 2, rad * 2);
      ctx.drawImage(soft, p.x - rad * 0.7, p.y - rad * 0.7, rad * 1.4, rad * 1.4);
      const im = IMG[`smoke${((p.seed || 0) * SMOKE_FRAMES) | 0}`];
      if (im && !im.stub && im.width) {
        ctx.globalAlpha = a * 0.3;
        spriteAt(im, p.x, p.y, (p.seed || 0) * 6.28 + age * 0.6, rad * 1.7, rad * 1.7);
      }
      ctx.globalAlpha = 1;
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
      ctx.fillStyle = '#c99b38';
      ctx.fillRect(-1.6, -2.6, 3.2, 5.2);
      ctx.fillStyle = '#f6d77a';
      ctx.fillRect(-0.5, -2.4, 1.1, 4.8);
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
  for (let i = 0; i < P.length; i++) {
    const p = P[i];
    const pad = Math.max(48, (p.size || 10) * 3);
    if (!inView(p.x - pad, p.y - pad, pad * 2, pad * 2)) continue;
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
    if (!inView(c.x - 36, c.y - 48, 72, 84)) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, c.t);
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    const g = ctx.createLinearGradient(-9, -10, 9, 10);
    g.addColorStop(0, shade(c.color, 10));
    g.addColorStop(1, shade(c.color, -70));
    ctx.fillStyle = g;
    rr(-7.5, -9, 15, 18, 4);
    ctx.fill();
    ctx.fillStyle = shade(c.color, -50);
    ctx.beginPath();
    ctx.arc(0, -15, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e5f7a';
    ctx.fillRect(1, -17, 6, 4);
    ctx.fillStyle = '#2c3138';
    ctx.fillRect(-6, 9, 5, 8);
    ctx.fillRect(1, 9, 5, 8);
    ctx.restore();
    if (c.t > 3) {
      ctx.globalAlpha = (c.t - 3) * 0.6;
      ctx.drawImage(softSprite('90,90,90', '90,90,90'), c.x - 20, c.y - 40, 40, 40);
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
  const m = muzzleOf(p);
  const wallT = rayWall(sh.x, sh.y, m.x - sh.x, m.y - sh.y);
  const ox = wallT < 1 ? sh.x + (m.x - sh.x) * Math.max(0, wallT - 0.05) : m.x;
  const oy = wallT < 1 ? sh.y + (m.y - sh.y) * Math.max(0, wallT - 0.05) : m.y;
  if (d.scope || d.hitscan) {
    const range = d.scope ? 1800 : d.range;
    const t = rayWall(ox, oy, dx * range, dy * range);
    const ex = ox + dx * range * t;
    const ey = oy + dy * range * t;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = d.scope ? 'rgba(255,60,50,0.5)' : 'rgba(120,240,255,0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    glow(d.scope ? '255,60,50' : '120,240,255', ex, ey, 14, 0.9);
    ctx.globalCompositeOperation = 'source-over';
  }
  // six short dashes a little ahead of the gun show where it points (the only aim mark)
  const DASHES = 6;
  const reach = 64 + (DASHES - 1) * 22 + 12;
  const tw = rayWall(ox, oy, dx * reach, dy * reach);
  ctx.lineCap = 'round';
  for (let i = 0; i < DASHES; i++) {
    const a = 64 + i * 22;
    const b = a + 12;
    if (b > reach * tw) break;
    const x0 = ox + dx * a;
    const y0 = oy + dy * a;
    const x1 = ox + dx * b;
    const y1 = oy + dy * b;
    ctx.globalAlpha = 1 - i * 0.09;
    ctx.strokeStyle = 'rgba(20,24,28,0.6)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineCap = 'butt';
}

function drawDamageNumbers() {
  if (G.noHud) return;
  for (const d of G.dmgNums) {
    ctx.globalAlpha = Math.min(1, d.t * 2);
    const pop = 1 + Math.max(0, d.t - 0.75) * 3;
    text(String(d.v), d.x, d.y, (d.head ? 15 : 12) * pop, d.head ? '#ff6b5a' : d.mine ? '#ffe08a' : '#ffffff', 'center', 800);
  }
  ctx.globalAlpha = 1;
}

// Dark edges, painted once per screen size at quarter resolution (a soft gradient scales up cleanly).
const vigCache = { key: '', canvas: null };
function drawVignette() {
  const { W, H } = view;
  const a = G.map && G.map.theme && G.map.theme.vignette != null ? G.map.theme.vignette : 0.42;
  const key = `${W}|${H}|${a}`;
  if (vigCache.key !== key) {
    const c = vigCache.canvas || document.createElement('canvas');
    const q = 4;
    c.width = Math.max(1, Math.round(W / q));
    c.height = Math.max(1, Math.round(H / q));
    const g2 = c.getContext('2d');
    g2.clearRect(0, 0, c.width, c.height);
    const w = c.width, h = c.height;
    const g = g2.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${a})`);
    g2.fillStyle = g;
    g2.fillRect(0, 0, w, h);
    vigCache.canvas = c;
    vigCache.key = key;
  }
  ctx.drawImage(vigCache.canvas, 0, 0, W, H);
}

let lastT = 0;
export function renderWorld() {
  const { W, H } = view;
  const now = typeof performance !== 'undefined' ? performance.now() : 0;
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
  lastT = now;
  drawSky();
  // (the sunset haze is part of the cached sky picture)
  drawBackdropLayers();
  drawDust(dt);
  ctx.save();
  // shake as a quick smooth wobble rather than a random jump every frame, clamped within map edges
  const m = G.map;
  let sx = Math.sin(now * 0.052) * G.shake * 0.45;
  let sy = Math.cos(now * 0.043) * G.shake * 0.45;
  if (m) {
    const cx = clamp(cam.x - sx, cam.vw / 2, Math.max(cam.vw / 2, m.w - cam.vw / 2));
    const cy = clamp(cam.y - sy, cam.vh / 2, Math.max(cam.vh / 2, m.h - cam.vh / 2));
    sx = cam.x - cx;
    sy = cam.y - cy;
  }
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.scale, cam.scale);
  ctx.translate(-cam.x + sx, -cam.y + sy);
  drawArena();
  drawWaterReflections(ctx, m, inView);
  drawOutOfBounds();
  drawItems();
  drawCorpses();
  for (const s of G.soldiers) if (s.alive && s !== G.player && inView(s.x, s.y, s.w, s.h)) drawSoldier(s);
  if (G.player && G.player.alive) drawSoldier(G.player);
  drawPoolFront();
  drawFlames();
  drawProjectiles();
  drawEmissiveBloom(ctx, m, inView);
  drawParticles();
  drawAtmosphereParticles(ctx, m, inView);
  ctx.restore();
  drawLightingPass(ctx, m);
  drawGodRays(ctx, m);
  // Draw aiming guides and damage numbers above the lightmap so they stay crisp at night.
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.scale, cam.scale);
  ctx.translate(-cam.x + sx, -cam.y + sy);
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
  cam.scale = Math.max(view.W / 1500, view.H / 860, view.W / map.w, view.H / map.h);
  cam.vw = view.W / cam.scale;
  cam.vh = view.H / cam.scale;
  const span = Math.max(1, map.w - cam.vw);
  cam.x = cam.vw / 2 + (Math.sin(t * 0.05) * 0.5 + 0.5) * span;
  // drift across the floating islands and open sky rather than the mountain's interior
  cam.y = clamp(map.h * 0.5, cam.vh / 2, map.h - cam.vh / 2);
  const { W, H } = view;
  drawSky();
  // (the sunset haze is part of the cached sky picture)
  drawBackdropLayers();
  drawDust(0.016);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.scale, cam.scale);
  ctx.translate(-cam.x, -cam.y);
  drawArena();
  drawWaterReflections(ctx, map, inView);
  drawAtmosphereParticles(ctx, map, inView);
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

function jetIcon(x, y, r, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.55, y - r * 0.1); ctx.lineTo(x + r * 0.2, y - r * 0.1);
  ctx.lineTo(x + r * 0.2, y + r * 0.5); ctx.lineTo(x - r * 0.2, y + r * 0.5); ctx.lineTo(x - r * 0.2, y - r * 0.1);
  ctx.lineTo(x - r * 0.55, y - r * 0.1); ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.2, y + r * 0.6); ctx.quadraticCurveTo(x, y + r * 1.2, x + r * 0.2, y + r * 0.6);
  ctx.fill();
}

// Status panel, top-left corner: health and jet fuel, with the pause button at its right end.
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
  jetIcon(x + 12, T + 33, 7, JET_BLUE);
  bar(bx, T + 28, bw, 10, p.fuel / (p.maxFuel || 100), JET_BLUE, '');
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
  const ph = p.hero ? HEROES[p.hero] : null;
  if (ph && ph.ability) {
    const abY = ny + 29;
    const aw = Math.max(120, Math.min(168, pw));
    const ready = (p.abilityCD || 0) <= 0;
    const active = p.braceT > 0 || p.slamming || p.pounceT > 0 || p.stampedeT > 0 || p.swoopT > 0 || p.bulwarkT > 0;
    const frac = active ? 1 : ready ? 1 : 1 - p.abilityCD / ph.ability.cd;
    hudPanel(x, abY, aw, 24, 7);
    bar(x + 6, abY + 5, aw - 12, 14, frac, active ? '#ffd25a' : ready ? '#48c88a' : '#8a6d38', '');
    const lbl = active ? `${ph.ability.name}` : ready ? (G.touch ? ph.ability.name : `[SHIFT] ${ph.ability.name}`) : `${ph.ability.name} ${Math.ceil(p.abilityCD)}s`;
    text(lbl, x + aw / 2, abY + 12, 10.5, '#ffffff', 'center', 800, true);
  }
}

// Centre box: only the match clock (the wave number in survival). Tap it for the scoreboard.
function drawTopCenter(hud) {
  const { W } = view;
  const B = hudBoxes();
  const T = B.T;
  const label = G.mode === 'surv' ? `Wave ${G.wave}/${WAVES.length}` : G.mode === 'train' ? 'Training' : formatTime(G.clock);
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
  if (f.a) return [[f.a, f.ac], [f.head ? ' headshot ' : ' killed ', f.head ? '#ff8a6a' : '#ffffff'], [f.v, f.vc]];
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

const hurtCache = { key: '', canvas: null };
function drawHurt() {
  const { W, H } = view;
  if (G.hurtFlash > 0) {
    const key = `${W}|${H}`;
    if (hurtCache.key !== key || !hurtCache.canvas) {
      const c = hurtCache.canvas || document.createElement('canvas');
      c.width = Math.max(1, Math.round(W * 0.25));
      c.height = Math.max(1, Math.round(H * 0.25));
      const g2 = c.getContext('2d');
      const g = g2.createRadialGradient(c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.3, c.width / 2, c.height / 2, Math.max(c.width, c.height) * 0.75);
      g.addColorStop(0, 'rgba(255,0,0,0)');
      g.addColorStop(1, 'rgba(200,0,0,1)');
      g2.fillStyle = g;
      g2.fillRect(0, 0, c.width, c.height);
      hurtCache.key = key;
      hurtCache.canvas = c;
    }
    ctx.globalAlpha = Math.min(1, G.hurtFlash);
    ctx.drawImage(hurtCache.canvas, 0, 0, W, H);
    ctx.globalAlpha = 1;
  }
  const p = G.player;
  if (p.alive && p.dazzleT > 0) {
    const a = Math.min(0.68, p.dazzleT * 0.55);
    ctx.fillStyle = `rgba(255,244,185,${a})`;
    ctx.fillRect(0, 0, W, H);
  }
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
  // below the hero's feet, clear of the aim line; a little smaller on phones
  const fs = G.touch ? 0.85 : 1;
  let y = H * 0.64;
  for (const m of G.msgs) {
    const k = m.t / m.dur;
    ctx.globalAlpha = Math.min(1, m.t * 3);
    const sc = 1 + Math.max(0, k - 0.85) * 2;
    text(m.text, W / 2, y, m.size * sc * fs, m.color, 'center', 900);
    y += m.size * fs + 9;
  }
  ctx.globalAlpha = 1;
  if (G.pickPrompt && G.player && G.player.alive && !G.touch) {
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

function drawDeath() {
  const p = G.player;
  if (p.alive) return;
  const { W, H } = view;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, H * 0.42, W, 76);
  const by = G.killer ? `Eliminated by ${G.killer.name}` : 'Eliminated';
  text(by, W / 2, H * 0.42 + 24, 22, '#ff8a7a', 'center', 900);
  const sub = Number.isFinite(p.respawnT) ? `Respawning in ${Math.max(1, Math.ceil(p.respawnT))}s` : G.mode === 'surv' ? 'No lives left' : '';
  text(sub, W / 2, H * 0.42 + 54, 14, '#ddd', 'center', 700);
}

function drawBoard() {
  if (!G.showBoard || G.state !== 'play') return;
  const { W, H } = view;
  const rows = standings();
  const w = Math.min(520, W - 40);
  const rowH = Math.max(15, Math.min(24, Math.floor((H - 40 - 56) / Math.max(1, rows.length)))); // always fits the screen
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
    case 'nade': // grenade body, lever and pin ring
      ctx.ellipse(0, 3, 7, 8.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-3, -6); ctx.lineTo(3, -6); ctx.lineTo(3, -9); ctx.lineTo(-3, -9); ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(3, -8); ctx.lineTo(9, -4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-6, -9, 2.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-6, 3); ctx.lineTo(6, 3);
      ctx.stroke();
      break;
    case 'melee': { // clenched fist, knuckles forward
      ctx.closePath();
      const finger = (fx, fy, fw) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(fx, fy, fw, 4.6, 2.3) : ctx.rect(fx, fy, fw, 4.6); ctx.fill(); };
      finger(-9, -11, 9);
      finger(-10, -6, 10);
      finger(-10, -1, 10);
      finger(-8.6, 4, 8.4);
      ctx.beginPath();
      ctx.moveTo(-1, -11); ctx.lineTo(5, -10); ctx.lineTo(10, -3); ctx.lineTo(10, 6);
      ctx.lineTo(5, 12); ctx.lineTo(-2, 10); ctx.lineTo(-1, -11);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-1, -6.3); ctx.lineTo(4, -5.6);
      ctx.moveTo(-1, -1.3); ctx.lineTo(3.5, -1.4);
      ctx.moveTo(-1, 3.8); ctx.lineTo(4.5, 3.6);
      ctx.moveTo(1, -9); ctx.quadraticCurveTo(7, -7, 6.5, 1); // thumb over the fingers
      ctx.stroke();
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
    case 'swap': { // two pistols, one behind the other
      const pistol = (ox, oy, al) => {
        ctx.globalAlpha *= al;
        ctx.beginPath();
        ctx.moveTo(ox - 9, oy - 6); ctx.lineTo(ox + 9, oy - 6); ctx.lineTo(ox + 9, oy - 1.5);
        ctx.lineTo(ox - 2, oy - 1.5); ctx.lineTo(ox - 3.5, oy + 7); ctx.lineTo(ox - 8.5, oy + 7);
        ctx.lineTo(ox - 7, oy - 1.5); ctx.lineTo(ox - 9, oy - 1.5); ctx.closePath();
        ctx.fill();
        ctx.globalAlpha /= al;
      };
      pistol(3, -4.5, 1);
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 3;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.moveTo(-11, -2.5); ctx.lineTo(8, -2.5); ctx.lineTo(8, 3); ctx.lineTo(-4, 3); ctx.lineTo(-6, 11); ctx.lineTo(-11, 11); ctx.closePath();
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      pistol(-2, 4.5, 1);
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
    case 'ability': // upward lightning diamond
      ctx.beginPath();
      ctx.moveTo(1, -10); ctx.lineTo(-7, 1); ctx.lineTo(-1, 1); ctx.lineTo(-3, 10);
      ctx.lineTo(7, -1); ctx.lineTo(1, -1); ctx.closePath();
      ctx.fill();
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
  // the aim knob turns amber while the gun is firing, so the player can feel where the trigger is
  ctx.fillStyle = st && isAim && aimIsFiring() ? 'rgba(242,169,59,0.85)' : st ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.32)';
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
    if (b.id === 'ability') {
      const cd = p.abilityCD || 0;
      const maxCd = p.abilityMaxCD || 8;
      opts.disabled = cd > 0;
      if (cd > 0) opts.badge = `${Math.ceil(cd)}s`;
      else if (p.braceT > 0 || p.slamming || p.pounceT > 0 || p.stampedeT > 0 || p.swoopT > 0 || p.bulwarkT > 0) opts.badge = 'ON';
    }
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
  for (const id of ['nade', 'melee', 'ability', 'zoom', 'pick']) {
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

// Big-screen spectator overlay: room code, clock, live standings, kill feed and who the camera follows.
function drawSpectate() {
  const { W, H } = view;
  const u = Math.max(1, Math.min(W / 1280, H / 720));
  // top left: live tag and room
  ctx.fillStyle = '#e5343d';
  rr(18 * u, 16 * u, 64 * u, 30 * u, 7 * u);
  ctx.fill();
  text('LIVE', 50 * u, 31 * u, 17 * u, '#ffffff', 'center', 800, 'none');
  text(`Room ${G.watchCode || ''}`, 94 * u, 31 * u, 19 * u, '#ffffff', 'left', 800);
  // top centre: time left
  const secs = Math.max(0, Math.ceil(G.clock || 0));
  const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  hudPanel(W / 2 - 62 * u, 12 * u, 124 * u, 42 * u, 10 * u);
  text(clock, W / 2, 33 * u, 28 * u, secs <= 30 ? '#ff8a6b' : '#ffffff', 'center', 800, 'none');
  if (G.mode === 'tdm' && G.teamScore) {
    text(`Red ${G.teamScore.A}`, W / 2 - 80 * u, 33 * u, 22 * u, '#ff6b5f', 'right', 800);
    text(`${G.teamScore.B} Blue`, W / 2 + 80 * u, 33 * u, 22 * u, '#5ab0ff', 'left', 800);
  }
  // right: standings by kills
  const rows = G.soldiers.slice().sort((a, b) => (b.kills || 0) - (a.kills || 0) || (a.deaths || 0) - (b.deaths || 0)).slice(0, 10);
  const bw = 280 * u;
  const rh = 30 * u;
  const bx = W - bw - 18 * u;
  const by = 16 * u;
  hudPanel(bx, by, bw, rh * (rows.length + 1) + 10 * u, 12 * u);
  text('Player', bx + 44 * u, by + rh * 0.65, 14 * u, '#c9d3da', 'left', 700, 'none');
  text('Kills', bx + bw - 78 * u, by + rh * 0.65, 14 * u, '#c9d3da', 'center', 700, 'none');
  text('Deaths', bx + bw - 30 * u, by + rh * 0.65, 14 * u, '#c9d3da', 'center', 700, 'none');
  rows.forEach((s, i) => {
    const y = by + rh * (i + 1.65);
    if (s === G.specTarget) {
      ctx.fillStyle = 'rgba(242,169,59,0.25)';
      rr(bx + 5 * u, y - rh / 2, bw - 10 * u, rh, 6 * u);
      ctx.fill();
    }
    ctx.globalAlpha = s.alive ? 1 : 0.55;
    text(String(i + 1), bx + 20 * u, y, 18 * u, '#f2a93b', 'center', 800, 'none');
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(bx + 36 * u, y, 5 * u, 0, Math.PI * 2);
    ctx.fill();
    text(s.name, bx + 46 * u, y, 18 * u, '#ffffff', 'left', 700, 'none');
    text(String(s.kills || 0), bx + bw - 78 * u, y, 19 * u, '#ffe08a', 'center', 800, 'none');
    text(String(s.deaths || 0), bx + bw - 30 * u, y, 17 * u, '#dfe6ec', 'center', 700, 'none');
    ctx.globalAlpha = 1;
  });
  drawFeed(70 * u);
  drawMessages();
  if (G.specTarget) {
    const name = `Watching ${G.specTarget.name}`;
    ctx.font = `600 ${Math.round(20 * u * 1.12)}px ${BODY_FONT}`;
    const w = ctx.measureText(name).width + 36 * u;
    hudPanel(W / 2 - w / 2, H - 58 * u, w, 40 * u, 10 * u);
    text(name, W / 2, H - 38 * u, 20 * u, '#ffffff', 'center', 800, 'none');
  }
}

// Phones let the camera run a little past the map's sides and bottom (to keep the hero clear of
// the thumb controls). Whatever lies outside the map is drawn as solid rock, not open sky.
function drawOutOfBounds() {
  const m = G.map;
  if (!m) return;
  const x0 = cam.x - cam.vw / 2 - 20;
  const x1 = cam.x + cam.vw / 2 + 20;
  const y0 = cam.y - cam.vh / 2 - 20;
  const y1 = cam.y + cam.vh / 2 + 20;
  if (x0 >= 0 && x1 <= m.w && y1 <= m.h) return;
  ctx.fillStyle = '#34302b';
  if (x0 < 0) ctx.fillRect(x0, y0, -x0, y1 - y0);
  if (x1 > m.w) ctx.fillRect(m.w, y0, x1 - m.w, y1 - y0);
  if (y1 > m.h) ctx.fillRect(Math.max(0, x0), m.h, Math.min(m.w, x1) - Math.max(0, x0), y1 - m.h);
  // a dark rim so the edge reads as the end of the world
  ctx.strokeStyle = 'rgba(12,10,8,0.85)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  if (x0 < 0) { ctx.moveTo(0, y0); ctx.lineTo(0, Math.min(y1, m.h)); }
  if (x1 > m.w) { ctx.moveTo(m.w, y0); ctx.lineTo(m.w, Math.min(y1, m.h)); }
  if (y1 > m.h) { ctx.moveTo(Math.max(0, x0), m.h); ctx.lineTo(Math.min(m.w, x1), m.h); }
  ctx.stroke();
}

export function renderHUD() {
  if (!G.player && G.spectate && !G.noHud) { drawSpectate(); return; }
  if (!G.player || G.noHud) return; // noHud: clean frames for store screenshots
  const hud = [];
  drawHurt();
  if (G.mode !== 'train') drawEnemyArrows();
  drawTopLeft(hud);
  drawTopCenter(hud);
  if (G.mode !== 'train') drawFeed(view.safe.t + Math.max(104, view.H * 0.27));
  drawWeaponPanel(hud);
  if (G.mode === 'train') drawTraining(hud);
  drawMessages();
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

  // lesson card: placed cleanly below the left HUD + ability bar (never overlapping controls on 844x390 phones)
  const p = G.player;
  const ph = p && p.hero ? HEROES[p.hero] : null;
  const cw = Math.min(G.touch ? 450 : 520, W - 40);
  const lines = wrapLines(tv.hint, 14.5, cw - 28);
  const ch = 36 + lines.length * 19;
  const cx = W / 2 - cw / 2;
  const topClear = B.T + B.h + (ph && ph.ability ? 64 : 34);
  const overlapsLeft = cx < B.healthX + Math.max(B.healthW, ph && ph.ability ? 172 : 82);
  const cy = (G.touch || overlapsLeft) ? topClear : B.T + B.h + 14;
  ctx.fillStyle = 'rgba(20,26,32,0.82)';
  rr(cx, cy, cw, ch, 10);
  ctx.fill();
  ctx.strokeStyle = tv.passed ? '#7dff9a' : '#f2a93b';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  text(`${tv.n} / ${tv.of}`, cx + 14, cy + 17, 13, '#f2a93b', 'left', 800, 'none');
  text(tv.title, cx + 62, cy + 17, 18, '#ffffff', 'left', 900, 'none');
  lines.forEach((l, i) => text(l, cx + 14, cy + 38 + i * 19, 14.5, '#dfe6ec', 'left', 600, 'none'));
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

// Lobby hero: an idle, hovering trooper drawn into its own canvas.
const hero = {
  preview: true, name: '', x: -11, y: -42, w: 22, h: 42, vx: 0, vy: 0, facing: 1, crouch: false, onGround: false,
  walk: 0, spawnProt: 0, jetting: true, thrust: 0.8, thrustAng: 0, lean: 0, reloadT: 0, fireCD: 0, meleeAnim: 0,
  lastHurt: -9, burnT: 0, weapons: [{ key: 'assault', mag: 30, res: 120 }], cur: 0, aim: -0.12, maxHp: 300, hp: 300,
};
// A small floating scrapyard island, drawn in hero-canvas units under the lobby hero.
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
  const sc = scene ? Math.min(w / 162, h / 118) : Math.min(w, h) / 92;
  const bob = scene ? Math.sin(t * 0.9) * 1.1 : Math.sin(t * 2.2) * 3;
  const activeHero = heroOf(menuSkin);
  hero.color = color;
  hero.hero = activeHero.id;
  hero.skin = activeHero.id;
  hero.weapons[0] = { key: activeHero.weapon, mag: 8, res: 36 };
  hero.y = scene ? -8 : -42;
  hero.onGround = scene;
  hero.jetting = !scene;
  hero.thrust = scene ? 0 : 0.7 + 0.15 * Math.sin(t * 7);
  hero.thrustAng = Math.sin(t * 0.9) * 0.18;
  hero.lean = scene ? Math.sin(t * 1.4) * 0.025 : Math.sin(t * 0.9) * -0.06;
  hero.aim = -0.12 + Math.sin(t * 0.7) * 0.08;
  ctx.save();
  ctx.translate(w * (scene ? 0.48 : 0.5), h * (scene ? 0.61 : 0.64));
  ctx.scale(sc, sc);
  if (scene) {
    ctx.save();
    ctx.translate(0, 35);
    ctx.scale(1.22, 0.68);
    ctx.translate(0, -35);
    heroIsland(t);
    ctx.restore();
    ctx.globalCompositeOperation = 'lighter';
    glow('255,180,85', 0, 26, 56, 0.25 + 0.08 * Math.sin(t * 5));
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.translate(0, scene ? bob : bob / sc);
  ctx.globalCompositeOperation = 'lighter';
  glow('255,170,80', 0, scene ? -16 : 22, scene ? 90 : 70, scene ? 0.22 : 0.35);
  ctx.globalCompositeOperation = 'source-over';
  if (scene) {
    ctx.save();
    ctx.translate(0, 34);
    ctx.scale(1.85, 1.85);
    ctx.translate(0, -34);
    drawSoldier(hero);
    ctx.restore();
  } else {
    drawSoldier(hero);
  }
  if (scene) {
    if (heroSparks.length < 18 && Math.random() < 0.35) heroSparks.push({ x: (Math.random() - 0.5) * 76, y: 32, vx: (Math.random() - 0.5) * 8, vy: -12 - Math.random() * 14, life: 1.2 + Math.random() * 0.8, t: 0 });
    ctx.globalCompositeOperation = 'lighter';
    for (let i = heroSparks.length - 1; i >= 0; i--) {
      const p = heroSparks[i];
      p.t += 1 / 60;
      p.x += p.vx / 60;
      p.y += p.vy / 60;
      const k = 1 - p.t / p.life;
      if (k <= 0) { heroSparks.splice(i, 1); continue; }
      ctx.fillStyle = `rgba(255,${195 + 45 * k | 0},95,${k * 0.65})`;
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

const SHOWCASE_H = {
  preview: true, name: '', x: -58, y: -42, w: 22, h: 42, vx: 0, vy: 0, facing: 1, crouch: false, onGround: true,
  walk: 0, spawnProt: 0, jetting: false, thrust: 0, thrustAng: 0, lean: 0, reloadT: 0, fireCD: 0, meleeAnim: 0,
  lastHurt: -9, burnT: 0, braceT: 0, slamming: false, bulwarkT: 0, stampedeT: 0, pounceT: 0, swoopT: 0, venomT: 0, dazzleT: 0,
  weapons: [{ key: 'gada', mag: 8, res: 36 }], cur: 0, aim: -0.04, maxHp: 300, hp: 300,
};
const SHOWCASE_FOE = {
  preview: true, name: 'Rival', color: '#3d8bf0', skin: 'robo_cyan', hero: null, x: 34, y: -42, w: 22, h: 42,
  vx: 0, vy: 0, facing: -1, crouch: false, onGround: true, walk: 0, spawnProt: 0, jetting: false, thrust: 0, thrustAng: 0,
  lean: 0, reloadT: 0, fireCD: 0, meleeAnim: 0, lastHurt: -9, burnT: 0, braceT: 0, slamming: false, bulwarkT: 0,
  stampedeT: 0, pounceT: 0, swoopT: 0, venomT: 0, dazzleT: 0, slowT: 0,
  weapons: [{ key: 'assault', mag: 30, res: 90 }], cur: 0, aim: Math.PI + 0.04, maxHp: 120, hp: 120,
};
const scState = {
  id: 'langur', kind: 'auto', age: 0, dur: 4.5, subT: 0, foeT: 0, foeFireT: 0, phase: 'weapon',
  projs: [], rings: [], dust: [], pops: [], trap: null, abilityFired: false, foeHitFlag: false,
  fx: 42, fy: 0, fvx: 0, fvy: 0,
};

function resetShowcaseFoe() {
  scState.fx = 42;
  scState.fy = 0;
  scState.fvx = 0;
  scState.fvy = 0;
  scState.abilityFired = false;
  scState.foeHitFlag = false;
  scState.trap = null;
  SHOWCASE_FOE.hp = 120;
  SHOWCASE_FOE.lastHurt = -9;
  SHOWCASE_FOE.burnT = 0;
  SHOWCASE_FOE.venomT = 0;
  SHOWCASE_FOE.dazzleT = 0;
  SHOWCASE_FOE.slowT = 0;
}

export function triggerShowcase(kind, heroId) {
  const h = heroOf(heroId);
  scState.id = h.id;
  scState.kind = kind === 'idle' ? 'auto' : kind;
  scState.age = 0;
  scState.subT = 0;
  scState.foeFireT = 0.15;
  scState.projs = [];
  scState.rings = [];
  scState.dust = [];
  scState.pops = [];
  resetShowcaseFoe();
  if (scState.kind === 'weapon') {
    scState.dur = 2.0;
    scState.phase = 'weapon';
  } else if (scState.kind === 'ability') {
    scState.dur = 2.6;
    scState.phase = 'ability';
  } else {
    scState.dur = 4.6;
    scState.phase = 'weapon';
  }
}

function addShowcasePop(x, y, textStr, col = '#ffffff') {
  scState.pops.push({ x, y, text: textStr, col, t: 0, max: 0.75 });
}

function hurtShowcaseFoe(dmg, kx, ky, label, col = '#ffec85') {
  const f = SHOWCASE_FOE;
  f.hp = Math.max(12, f.hp - dmg);
  f.lastHurt = G.time;
  scState.fvx = kx;
  scState.fvy = ky;
  addShowcasePop(scState.fx, scState.fy - 48, label || `-${Math.round(dmg)}`, col);
  for (let i = 0; i < 6; i++) {
    scState.dust.push({ x: scState.fx, y: scState.fy - 24, vx: (Math.random() - 0.5) * 90 + kx * 0.25, vy: -25 - Math.random() * 45, t: 0, max: 0.35, col: '255,216,105' });
  }
}

function spawnShowcaseWeaponShot(h, sx, sy) {
  const w = h.weapon;
  if (w === 'gada') {
    scState.rings.push({ x: sx + 12, y: sy, r: 8, max: 32, t: 0, dur: 0.25, col: '255,212,72' });
    scState.projs.push({ kind: 'gada', x: sx + 10, y: sy, vx: 195, vy: 0, dmg: 48, t: 0, max: 0.5 });
  } else if (w === 'chakra') {
    scState.projs.push({ kind: 'chakra', x: sx + 8, y: sy, vx: 190, vy: 0, dmg: 29, hitOut: false, hitIn: false, t: 0, max: 1.4, ret: false });
  } else if (w === 'katar') {
    scState.projs.push({ kind: 'katar', x: sx + 8, y: sy - 3, vx: 260, vy: -6, dmg: 28, t: 0, max: 0.45 });
    scState.projs.push({ kind: 'katar', x: sx + 8, y: sy + 3, vx: 260, vy: 6, dmg: 28, t: 0, max: 0.45 });
  } else if (w === 'mortar') {
    scState.projs.push({ kind: 'mortar', x: sx + 8, y: sy - 4, vx: 108, vy: -84, grav: 168, dmg: 80, t: 0, max: 1.35 });
  } else if (w === 'dragonfire') {
    for (let i = 0; i < 2; i++) scState.projs.push({ kind: 'flame', x: sx + 8, y: sy + (Math.random() - 0.5) * 4, vx: 165 + Math.random() * 45, vy: (Math.random() - 0.5) * 28, dmg: 9, t: 0, max: 0.52 });
  } else if (w === 'stinger') {
    scState.projs.push({ kind: 'stinger', x: sx + 8, y: sy + (Math.random() - 0.5) * 3, vx: 265, vy: (Math.random() - 0.5) * 10, dmg: 21, t: 0, max: 0.5 });
  } else if (w === 'warbow') {
    scState.projs.push({ kind: 'warbow', x: sx + 8, y: sy - 3, vx: 255, vy: -3, dmg: 22, t: 0, max: 0.52 });
    scState.projs.push({ kind: 'warbow', x: sx + 8, y: sy + 3, vx: 255, vy: 3, dmg: 22, t: 0, max: 0.52 });
  } else if (w === 'horncannon') {
    scState.projs.push({ kind: 'horncannon', x: sx + 8, y: sy + (Math.random() - 0.5) * 3, vx: 265, vy: (Math.random() - 0.5) * 8, dmg: 26, t: 0, max: 0.45 });
  }
}

export function drawHeroShowcase(c2d, w, h, heroId, color, t, dt = 1 / 60) {
  const prev = ctx;
  const prevSolids = G.solids;
  const prevTime = G.time;
  ctx = c2d;
  G.solids = [];
  G.time = t;
  const ah = heroOf(heroId);
  if (scState.id !== ah.id) triggerShowcase('auto', ah.id);
  const s = SHOWCASE_H;
  const f = SHOWCASE_FOE;
  s.hero = ah.id;
  s.skin = ah.id;
  s.color = color;
  s.weapons[0] = { key: ah.weapon, mag: 10, res: 60 };
  // the sparring partner is always a different warrior, so the two never look the same
  const foeId = ah.id === 'rhino' ? 'bear' : 'rhino';
  f.hero = foeId;
  f.skin = foeId;
  f.weapons[0].key = HEROES[foeId].weapon;
  s.braceT = 0; s.slamming = false; s.bulwarkT = 0; s.stampedeT = 0; s.pounceT = 0; s.swoopT = 0; s.fireCD = 0; s.meleeAnim = 0;
  s.vx = 0; s.facing = 1; s.aim = -0.04; s.crouch = false;

  scState.age += dt;
  scState.subT -= dt;
  if (scState.age >= scState.dur) {
    if (scState.kind === 'auto') {
      scState.age = 0;
      scState.subT = 0;
      scState.projs = [];
      scState.rings = [];
      resetShowcaseFoe();
    } else {
      triggerShowcase('auto', ah.id);
    }
  }
  const activeMode = scState.kind === 'auto' ? (scState.age < 2.0 ? 'weapon' : 'ability') : scState.kind;
  const phaseAge = scState.kind === 'auto' ? (scState.age < 2.0 ? scState.age : scState.age - 2.0) : scState.age;
  if (scState.kind === 'auto' && scState.phase !== activeMode) {
    scState.phase = activeMode;
    scState.subT = 0;
    scState.abilityFired = false;
    scState.foeHitFlag = false;
    scState.fx = 42;
    scState.fy = 0;
    scState.fvx = 0;
    scState.fvy = 0;
    f.hp = 120;
  }

  let hx = -54;
  let hy = 0;
  let onGround = ah.moveType !== 'fly';
  let jetting = ah.moveType === 'fly';
  let thrust = jetting ? 0.68 + Math.sin(t * 7) * 0.14 : 0;
  let walk = 0;
  let lean = Math.sin(t * 1.3) * 0.02;

  if (activeMode === 'weapon') {
    const rate = ah.id === 'dragon' ? 0.06 : ah.id === 'elephant' ? 0.9 : ah.id === 'bear' ? 1.5 : ah.id === 'scorpion' || ah.id === 'rhino' ? 0.3 : 0.48;
    if (scState.subT <= 0 && phaseAge < 1.55) {
      scState.subT = rate;
      spawnShowcaseWeaponShot(ah, hx + 16, hy - 26);
    }
    s.fireCD = scState.subT > 0 ? 0.08 : 0;
    if (ah.id === 'langur' && phaseAge < 0.28) { s.meleeAnim = 0.14; lean = 0.12; }
    if (ah.moveType === 'fly') hy = -12 + Math.sin(t * 3) * 3;
  } else if (activeMode === 'ability') {
    const u = phaseAge;
    if (ah.id === 'langur') {
      if (u < 0.65) {
        const k = Math.sin((u / 0.65) * Math.PI);
        hx = -54 + (u / 0.65) * 66;
        hy = -k * 44;
        onGround = false;
        s.slamming = true;
      } else {
        hx = 12;
        if (!scState.abilityFired) {
          scState.abilityFired = true;
          scState.rings.push({ x: hx, y: 0, r: 8, max: 66, t: 0, dur: 0.45, col: '255,212,72' });
          for (let i = 0; i < 6; i++) scState.dust.push({ x: hx + (i - 2.5) * 8, y: -2, vx: (i - 2.5) * 48, vy: -22 - Math.random() * 20, t: 0, max: 0.45, col: '215,190,145' });
          hurtShowcaseFoe(48, 130, -145, 'SLAM -48', '#ffd25a');
        }
      }
    } else if (ah.id === 'bear') {
      s.braceT = 1;
      s.crouch = true;
      scState.foeFireT -= dt;
      if (scState.foeFireT <= 0 && u < 1.8) {
        scState.foeFireT = 0.28;
        scState.projs.push({ kind: 'foe', x: scState.fx - 12, y: scState.fy - 25, vx: -250, vy: (Math.random() - 0.5) * 14, t: 0, max: 0.6 });
      }
    } else if (ah.id === 'tiger') {
      s.pounceT = 1;
      onGround = false;
      const p = Math.min(1, u / 0.48);
      hx = -54 + p * 84;
      hy = -Math.sin(p * Math.PI) * 16;
      lean = 0.24;
      if (p > 0.7 && !scState.abilityFired) {
        scState.abilityFired = true;
        scState.rings.push({ x: scState.fx, y: -22, r: 8, max: 44, t: 0, dur: 0.35, col: '255,160,60' });
        hurtShowcaseFoe(34, 95, -90, 'POUNCE -34', '#ffaa44');
      }
    } else if (ah.id === 'elephant') {
      s.stampedeT = 1;
      const p = Math.min(1, u / 0.9);
      hx = -58 + p * 78;
      walk = u * 18;
      s.vx = 280;
      lean = 0.14;
      if (p < 0.95 && Math.random() < 0.45) scState.dust.push({ x: hx - 8, y: -2, vx: -40 - Math.random() * 30, vy: -22, t: 0, max: 0.5, col: '200,180,145' });
      if (p > 0.72 && !scState.abilityFired) {
        scState.abilityFired = true;
        scState.rings.push({ x: scState.fx, y: -18, r: 10, max: 48, t: 0, dur: 0.4, col: '235,180,75' });
        hurtShowcaseFoe(78, 175, -120, 'WALL SLAM -78', '#ffd25a');
      }
    } else if (ah.id === 'dragon') {
      s.swoopT = 1;
      onGround = false;
      jetting = true;
      thrust = 1;
      const p = Math.min(1, u / 0.9);
      hx = -52 + Math.sin(p * Math.PI * 0.5) * 68;
      hy = -18 - Math.sin(p * Math.PI) * 14;
      if (Math.random() < 0.65) scState.dust.push({ x: hx + (Math.random() - 0.5) * 34, y: hy - 20 + (Math.random() - 0.5) * 22, vx: (Math.random() - 0.5) * 70, vy: -35 - Math.random() * 25, t: 0, max: 0.4, col: '255,115,40' });
      if (p > 0.6 && !scState.abilityFired) {
        scState.abilityFired = true;
        scState.rings.push({ x: hx + 12, y: hy - 18, r: 10, max: 66, t: 0, dur: 0.45, col: '255,115,40' });
        f.burnT = 2.0;
        hurtShowcaseFoe(40, 80, -90, 'IGNITE -40', '#ff7b3b');
      }
    } else if (ah.id === 'scorpion') {
      if (!scState.trap) scState.trap = { x: 18, y: 0, t: 0, popped: false };
      scState.trap.t += dt;
      if (scState.trap.t < 0.55) scState.fx = 42 - scState.trap.t * 36;
      if (!scState.trap.popped && scState.trap.t >= 0.55) {
        scState.trap.popped = true;
        f.slowT = 1.4;
        f.venomT = 1.8;
        scState.rings.push({ x: scState.trap.x, y: -8, r: 8, max: 48, t: 0, dur: 0.5, col: '124,255,74' });
        for (let i = 0; i < 14; i++) scState.dust.push({ x: scState.trap.x + (Math.random() - 0.5) * 36, y: -8 - Math.random() * 26, vx: (Math.random() - 0.5) * 26, vy: -14 - Math.random() * 14, t: 0, max: 1.4, col: '124,255,74' });
        hurtShowcaseFoe(16, 15, -40, 'SNARE SLOWED', '#7cff4a');
      }
    } else if (ah.id === 'centaur') {
      hy = -Math.sin(Math.min(1, u / 0.5) * Math.PI) * 8;
      walk = u * 10;
      s.fireCD = 0.05;
      if (!scState.abilityFired) {
        scState.abilityFired = true;
        scState.rings.push({ x: hx, y: -22, r: 8, max: 34, t: 0, dur: 0.55, col: '125,255,154' });
        addShowcasePop(hx, -52, '+20 HP', '#7dff9a');
        for (let i = 0; i < 3; i++) scState.rings.push({ x: hx + 16 + i * 24, y: -24, r: 10, max: 44 + i * 16, t: -i * 0.12, dur: 0.55, col: '255,222,110' });
        f.dazzleT = 1.6;
        hurtShowcaseFoe(14, 55, -55, 'DAZZLED!', '#ffe885');
      }
    } else if (ah.id === 'rhino') {
      s.bulwarkT = 1;
      const p = Math.min(1, u / 0.9);
      hx = -54 + p * 68;
      walk = u * 14;
      s.vx = 240;
      scState.foeFireT -= dt;
      if (scState.foeFireT <= 0 && p < 0.65) {
        scState.foeFireT = 0.25;
        scState.projs.push({ kind: 'foe', x: scState.fx - 12, y: scState.fy - 25, vx: -250, vy: 0, t: 0, max: 0.5 });
      }
      if (p > 0.72 && !scState.abilityFired) {
        scState.abilityFired = true;
        scState.rings.push({ x: scState.fx, y: -20, r: 8, max: 44, t: 0, dur: 0.35, col: '235,172,72' });
        hurtShowcaseFoe(44, 150, -100, 'BASH -44', '#ffd27a');
      }
    }
  }

  // Update Enemy physics against sandstone wall on right
  scState.fvy += 420 * dt;
  scState.fx += scState.fvx * dt;
  scState.fy += scState.fvy * dt;
  scState.fvx *= 1 - Math.min(1, dt * 6);
  if (scState.fy >= 0) { scState.fy = 0; scState.fvy = 0; }
  if (scState.fx > 64) { scState.fx = 64; scState.fvx = -Math.abs(scState.fvx) * 0.3; }
  if (f.burnT > 0) { f.burnT = Math.max(0, f.burnT - dt); if (Math.random() < 0.45) scState.dust.push({ x: scState.fx + (Math.random() - 0.5) * 14, y: scState.fy - 18, vx: 0, vy: -35, t: 0, max: 0.32, col: '255,120,40' }); }
  if (f.venomT > 0) f.venomT = Math.max(0, f.venomT - dt);
  if (f.dazzleT > 0) f.dazzleT = Math.max(0, f.dazzleT - dt);
  f.x = scState.fx - f.w / 2;
  f.y = scState.fy - f.h;
  f.onGround = scState.fy >= -0.5;
  f.aim = f.dazzleT > 0 ? Math.PI - 0.8 + Math.sin(t * 14) * 0.5 : Math.PI + 0.04;

  s.x = hx - s.w / 2;
  s.y = hy - s.h;
  s.onGround = onGround;
  s.jetting = jetting;
  s.thrust = thrust;
  s.walk = walk;
  s.lean = lean;

  // Render full arena backdrop inside card
  ctx.clearRect(0, 0, w, h);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#2a223a');
  sky.addColorStop(0.48, '#7a4432');
  sky.addColorStop(0.84, '#d98a4a');
  sky.addColorStop(1, '#5a3a24');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const sc = Math.min(w / 188, h / 114);
  ctx.save();
  ctx.translate(w * 0.46, h * 0.74);
  ctx.scale(sc, sc);

  // Distant sandstone temple arch & pillar silhouette behind arena
  ctx.fillStyle = 'rgba(40, 24, 22, 0.42)';
  ctx.fillRect(-84, -80, 26, 80);
  ctx.fillRect(-20, -72, 18, 72);
  ctx.fillRect(68, -96, 36, 96);
  ctx.beginPath(); ctx.arc(-44, -44, 24, Math.PI, 0); ctx.lineTo(-20, 0); ctx.lineTo(-68, 0); ctx.closePath(); ctx.fill();

  // Warm torch flame on temple pillar
  const flH = 10 + Math.sin(t * 9) * 2;
  ctx.globalCompositeOperation = 'lighter';
  glow('255,170,65', -11, -54, 42, 0.32);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ffd25a';
  ctx.beginPath(); ctx.moveTo(-11, -54 - flH); ctx.quadraticCurveTo(-6, -54, -11, -50); ctx.quadraticCurveTo(-16, -54, -11, -54 - flH); ctx.fill();

  // Sandstone combat floor & right fortress wall
  const pg = ctx.createLinearGradient(0, 0, 0, 24);
  pg.addColorStop(0, '#c8a675');
  pg.addColorStop(0.35, '#8f6c40');
  pg.addColorStop(1, '#4b3620');
  ctx.fillStyle = pg;
  rr(-96, 0, 198, 28, 3);
  ctx.fill();
  ctx.strokeStyle = '#241c14';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const wg = ctx.createLinearGradient(76, 0, 102, 0);
  wg.addColorStop(0, '#9c784a');
  wg.addColorStop(1, '#5e4428');
  ctx.fillStyle = wg;
  rr(76, -84, 26, 86, 3);
  ctx.fill();
  ctx.stroke();

  ctx.globalCompositeOperation = 'lighter';
  glow('255,175,85', hx, hy - 18, 42, 0.22);
  ctx.globalCompositeOperation = 'source-over';

  drawSoldier(s);
  drawSoldier(f);

  // Overhead Enemy health bar in stage coords
  const bw = 24;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(scState.fx - bw / 2, scState.fy - f.h - 14, bw, 3.5);
  ctx.fillStyle = '#e8564a';
  ctx.fillRect(scState.fx - bw / 2, scState.fy - f.h - 14, bw * (f.hp / f.maxHp), 3.5);

  if (scState.trap && !scState.trap.popped) {
    ctx.save();
    ctx.translate(scState.trap.x, scState.trap.y);
    ctx.fillStyle = '#4d385e';
    ctx.strokeStyle = '#141216';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7cff4a';
    ctx.beginPath(); ctx.arc(0, -3, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  for (let i = scState.dust.length - 1; i >= 0; i--) {
    const p = scState.dust[i];
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const k = 1 - p.t / p.max;
    if (k <= 0) { scState.dust.splice(i, 1); continue; }
    ctx.fillStyle = `rgba(${p.col},${k * 0.72})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 4 + (1 - k) * 6, 0, Math.PI * 2); ctx.fill();
  }

  for (let i = scState.rings.length - 1; i >= 0; i--) {
    const r = scState.rings[i];
    r.t += dt;
    if (r.t < 0) continue;
    const k = r.t / r.dur;
    if (k >= 1) { scState.rings.splice(i, 1); continue; }
    ctx.strokeStyle = `rgba(${r.col},${(1 - k) * 0.85})`;
    ctx.lineWidth = 3 * (1 - k) + 1;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r + (r.max - r.r) * k, 0, Math.PI * 2); ctx.stroke();
  }

  for (let i = scState.projs.length - 1; i >= 0; i--) {
    const p = scState.projs[i];
    p.t += dt;
    if (p.grav) p.vy += p.grav * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'foe' && p.x <= hx + 14) {
      scState.rings.push({ x: hx + 14, y: p.y, r: 3, max: 14, t: 0, dur: 0.22, col: '255,212,90' });
      addShowcasePop(hx + 10, -48, 'BLOCKED', '#ffd25a');
      scState.projs.splice(i, 1);
      continue;
    }
    if (p.kind === 'chakra') {
      if (!p.hitOut && !p.ret && p.x >= scState.fx - 8) { p.hitOut = true; hurtShowcaseFoe(p.dmg, 40, -35, `-${p.dmg}`); }
      if (!p.ret && p.x >= 72) { p.ret = true; p.vx = -p.vx; scState.rings.push({ x: 74, y: p.y, r: 4, max: 18, t: 0, dur: 0.25, col: '255,220,90' }); }
      if (p.ret && !p.hitIn && p.x <= scState.fx + 8) { p.hitIn = true; hurtShowcaseFoe(p.dmg, -20, -35, `-${p.dmg}`); }
      if (p.ret && p.x <= hx + 6) { scState.projs.splice(i, 1); continue; }
    } else if (p.kind === 'mortar' && (p.y >= 0 || p.x >= scState.fx - 8)) {
      scState.rings.push({ x: p.x, y: -4, r: 8, max: 42, t: 0, dur: 0.4, col: '255,140,45' });
      for (let j = 0; j < 7; j++) scState.dust.push({ x: p.x, y: -4, vx: (Math.random() - 0.5) * 90, vy: -30 - Math.random() * 45, t: 0, max: 0.45, col: '255,165,65' });
      hurtShowcaseFoe(p.dmg, 110, -135, `-${p.dmg}`, '#ff944d');
      scState.projs.splice(i, 1);
      continue;
    } else if (p.kind !== 'mortar' && p.kind !== 'foe' && p.x >= scState.fx - 8 && p.x <= scState.fx + 14) {
      if (p.kind === 'flame') {
        f.burnT = 2.0;
        if (Math.random() < 0.22) hurtShowcaseFoe(9, 12, -10, 'BURN', '#ff7b3b');
      } else if (p.kind === 'stinger') {
        f.venomT = 2.0;
        hurtShowcaseFoe(p.dmg, 24, -20, `-${p.dmg} VENOM`, '#7cff4a');
        scState.projs.splice(i, 1);
        continue;
      } else {
        hurtShowcaseFoe(p.dmg, 48, -35, `-${p.dmg}`);
        scState.projs.splice(i, 1);
        continue;
      }
    }
    if (p.t >= p.max || p.x > 76) { scState.projs.splice(i, 1); continue; }
    if (p.kind === 'flame') {
      const k = 1 - p.t / p.max;
      ctx.fillStyle = `rgba(255,${Math.round(90 + 130 * k)},30,${k * 0.8})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, 4 + (1 - k) * 9, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'chakra') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(t * 22);
      const im = IMG.gun_chakra;
      if (im && !im.stub && im.width) ctx.drawImage(im, -10, -10, 20, 20);
      ctx.restore();
    } else if (p.kind === 'stinger') {
      ctx.strokeStyle = '#7cff4a'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 14, p.y); ctx.stroke();
    } else if (p.kind === 'foe') {
      ctx.strokeStyle = '#ff6b5a'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 12, p.y); ctx.stroke();
    } else if (p.kind === 'warbow' || p.kind === 'katar' || p.kind === 'gada' || p.kind === 'horncannon') {
      ctx.strokeStyle = p.kind === 'horncannon' ? '#f0b868' : '#ffe278';
      ctx.lineWidth = p.kind === 'gada' ? 4 : 2.6;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - (p.kind === 'gada' ? 18 : 15), p.y); ctx.stroke();
    } else if (p.kind === 'mortar') {
      ctx.fillStyle = '#c88224'; ctx.strokeStyle = '#141216'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }

  for (let i = scState.pops.length - 1; i >= 0; i--) {
    const p = scState.pops[i];
    p.t += dt;
    if (p.t >= p.max) { scState.pops.splice(i, 1); continue; }
    ctx.globalAlpha = 1 - p.t / p.max;
    text(p.text, p.x, p.y - p.t * 24, 9.5, p.col, 'center', 800, true);
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // Top-left live gameplay banner inside canvas
  const wName = WEAPONS[ah.weapon].name.toUpperCase();
  const abName = ah.ability.name.toUpperCase();
  const tag = activeMode === 'weapon' ? `WEAPON DEMO: ${wName}` : `ABILITY DEMO: ${abName}`;
  ctx.fillStyle = 'rgba(14, 18, 22, 0.72)';
  rr(10, 10, Math.min(w - 20, tag.length * 7.5 + 22), 24, 7);
  ctx.fill();
  ctx.fillStyle = activeMode === 'weapon' ? '#7dff9a' : '#ffd25a';
  ctx.beginPath(); ctx.arc(22, 22, 4, 0, Math.PI * 2); ctx.fill();
  text(tag, 32, 22.5, 11.5, '#ffffff', 'left', 800, false);

  ctx = prev;
  G.solids = prevSolids;
  G.time = prevTime;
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
