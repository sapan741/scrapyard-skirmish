import { G, cam, view } from './state.js';
import { WEAPONS, NADES, NADE_TYPES, TEAM_COLORS, MATCH, BODY, MELEE } from './config.js';
import { formatTime, clamp } from './util.js';
import { rayWall } from './physics.js';
import { curW, shoulder, weaponLabel, jetNozzles, isEnemy } from './combat.js';
import { standings } from './game.js';
import { layoutButtons, sticks, STICK_R, isBtnDown, setHudButtons, mouseState, controlLayout, controls } from './input.js';
import { drawTerrain } from './terrain.js';
import { drawGunSprite } from './guns.js';
import { glowSprite, softSprite, scorchSprite, metalPattern, cratePattern, sandbagPattern, hazardPattern, trussPattern, backdrop, solidDeco, hexA } from './art.js';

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

const DISPLAY_FONT = 'Lilita, "Arial Rounded MT Bold", ui-rounded, system-ui, sans-serif';
const BODY_FONT = '"Barlow C", "Arial Narrow", ui-sans-serif, system-ui, sans-serif';

// Text is drawn with a hard dark outline rather than a soft shadow, so it stays sharp
// and readable over any part of the map. Heavy weights use the chunky display face.
function text(str, x, y, size = 14, color = '#fff', align = 'left', weight = 700, shadow = true) {
  shadow = shadow !== 'none'; // every HUD label gets the outline; pass 'none' to skip it
  const display = weight >= 900;
  ctx.font = display ? `${Math.round(size * 1.05)}px ${DISPLAY_FONT}` : `${weight >= 800 ? 800 : 700} ${Math.round(size * 1.12)}px ${BODY_FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (shadow) {
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = Math.max(2.5, size * 0.22);
    ctx.strokeStyle = 'rgba(10,14,18,0.92)';
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// HUD panel: light glass with a crisp white rim, so nothing behind looks smeared.
function hudPanel(x, y, w, h, r = 9) {
  ctx.fillStyle = 'rgba(200,215,222,0.2)';
  rr(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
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
    const cw = L.canvas.width / 0.5;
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

function drawPlanks() {
  for (const r of G.solids) {
    if (!inView(r.x, r.y, r.w, r.h)) continue;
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

function drawTerrainArena() {
  const m = G.map;
  const hw = cam.vw / 2 + 40;
  const hh = cam.vh / 2 + 40;
  drawTerrain(ctx, m, { x0: cam.x - hw, x1: cam.x + hw, y0: cam.y - hh, y1: cam.y + hh }, makeCanvas, 3);
  drawPlanks();
  const sc = scorchSprite();
  for (const d of G.decals) {
    if (!inView(d.x - 40, d.y - 40, 80, 80)) continue;
    if (d.kind === 'scorch') ctx.drawImage(sc, d.x - d.size, d.y - d.size * 0.7, d.size * 2, d.size * 1.4);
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

  // decals: scorch marks and bullet holes
  const sc = scorchSprite();
  for (const d of G.decals) {
    if (!inView(d.x - 40, d.y - 40, 80, 80)) continue;
    if (d.kind === 'scorch') ctx.drawImage(sc, d.x - d.size, d.y - d.size * 0.7, d.size * 2, d.size * 1.4);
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
  // live parts layered over the cached sprite
  if (key === 'flamer') {
    ctx.globalCompositeOperation = 'lighter';
    glow('110,170,255', 30.5 * s, 2.4 * s, 7 * s, 0.6 + 0.4 * Math.sin(G.time * 18));
    ctx.globalCompositeOperation = 'source-over';
  } else if (key === 'rail') {
    const pulse = 0.55 + 0.45 * Math.sin(G.time * 10);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(110,235,255,${0.75 * pulse})`;
    ctx.fillRect(12.8 * s, -1.2 * s, 23.4 * s, 2.2 * s);
    for (let k = 0; k < 4; k++) glow('120,240,255', (15.8 + k * 5) * s, -0.1 * s, 6 * s, 0.6 * pulse);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ---------- soldier ----------
function groundBelow(x, feet) {
  if (!G.map) return Infinity;
  const t = rayWall(x, feet + 1, 0, 230);
  return t < 1 ? feet + 1 + 230 * t : Infinity;
}

const INK = '#1f1a14';

// Limbs are inked like the terrain: a dark outline stroke under the coloured one.
function limb(x0, y0, x1, y1, w, col) {
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = INK;
  ctx.lineWidth = w + 2.4;
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.stroke();
}

// leg in facing-right local space; returns nothing
function leg(hx, hy, thigh, knee, col, bootCol, pad) {
  const kx = hx + Math.sin(thigh) * 9.5;
  const ky = hy + Math.cos(thigh) * 9.5;
  const sa = thigh - knee;
  const fx = kx + Math.sin(sa) * 9.5;
  const fy = ky + Math.cos(sa) * 9.5;
  limb(hx, hy, kx, ky, 6, col);
  limb(kx, ky, fx, fy, 5.5, col);
  // knee pad (trooper) or joint cap (robot)
  if (pad) {
    ctx.fillStyle = pad;
    ctx.beginPath();
    ctx.arc(kx + 0.6, ky, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  // boot with a sole
  ctx.fillStyle = bootCol;
  rr(fx - 3.2, fy - 3.4, 8.6, 5.6, 2.2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(fx - 2, fy - 2.6, 5, 1);
}

// Gimballed nozzles with layered, throttle-driven exhaust.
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
      // outer cone
      const og = ctx.createLinearGradient(0, 3, 0, 3 + L * 1.7);
      og.addColorStop(0, `rgba(255,190,90,${0.95 * k})`);
      og.addColorStop(0.4, `rgba(255,110,40,${0.7 * k})`);
      og.addColorStop(1, 'rgba(200,40,10,0)');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.moveTo(-w, 3);
      ctx.quadraticCurveTo(-w * 1.25, 3 + L * 0.55, 0, 3 + L * 1.7);
      ctx.quadraticCurveTo(w * 1.25, 3 + L * 0.55, w, 3);
      ctx.closePath();
      ctx.fill();
      // hot core
      const cg = ctx.createLinearGradient(0, 3, 0, 3 + L * 0.8);
      cg.addColorStop(0, `rgba(255,255,240,${k})`);
      cg.addColorStop(0.45, `rgba(255,238,150,${0.85 * k})`);
      cg.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(-w * 0.5, 3);
      ctx.quadraticCurveTo(-w * 0.55, 3 + L * 0.35, 0, 3 + L * 0.8);
      ctx.quadraticCurveTo(w * 0.55, 3 + L * 0.35, w * 0.5, 3);
      ctx.closePath();
      ctx.fill();
      // shock diamonds at full throttle
      if (k > 0.8) {
        for (let d = 1; d <= 3; d++) {
          ctx.fillStyle = `rgba(255,240,210,${0.55 / d})`;
          ctx.beginPath();
          ctx.ellipse(0, 3 + L * 0.22 * d, w * 0.45, 1.4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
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
    const rg = ctx.createRadialGradient(cx, by, 2, cx, by, 30);
    rg.addColorStop(0, 'rgba(8,10,14,0.22)');
    rg.addColorStop(1, 'rgba(8,10,14,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(cx - 30, by - 30, 60, 60);
  }

  ctx.save();
  if (s.spawnProt > 0 && Math.floor(t * 12) % 2 === 0) ctx.globalAlpha = 0.5;

  const base = s.color;
  const light = shade(base, 40);
  const darkC = shade(base, -55);
  // bots are machines; the player is a bolder, outlined hero trooper
  const robot = !!s.bot;
  const hero = !robot;
  const pants = robot ? '#808a94' : '#1f2833';
  const pantsBack = robot ? '#5b646d' : '#171d25';
  const boots = robot ? '#2e3338' : '#0f1216';
  const edge = hero ? 2.2 : 1.8;

  // pose
  const moving = s.onGround && Math.abs(s.vx) > 20;
  const ph = s.walk;
  let thighs;
  if (crouch) thighs = [[0.95, 1.9], [0.6, 1.7]];
  else if (!s.onGround) thighs = [[0.35 + Math.sin(t * 6) * 0.05, 0.7], [-0.15, 0.45]];
  else if (moving) {
    const k = Math.min(1, Math.abs(s.vx) / 200);
    thighs = [0, Math.PI].map((o) => [Math.sin(ph + o) * 0.75 * k, Math.max(0, -Math.cos(ph + o)) * 1.1 * k + 0.1]);
  } else thighs = [[0.08, 0.15], [-0.08, 0.1]];
  const bob = moving ? Math.abs(Math.sin(ph)) * 1.5 : Math.sin(t * 2) * 0.4;
  const hipY = crouch ? -11 : -18 + bob * 0.3;
  const torsoTop = hipY - (crouch ? 14 : 16);
  const headY = torsoTop - 6;

  ctx.translate(cx, feet);
  const sz = hero ? 1.07 : 1;
  ctx.scale(f * sz, sz);
  // lean into the direction of flight (world tilt mapped into the mirrored frame)
  ctx.translate(0, hipY);
  ctx.rotate(s.lean * f);
  ctx.translate(0, -hipY);

  // back leg
  leg(-1.5, hipY, thighs[1][0], thighs[1][1], pantsBack, boots, robot ? '#9aa3ad' : '#2c3440');

  // jetpack: twin fuel tanks on a back frame
  const jx = -13;
  const jy = torsoTop + 1;
  for (const tx of [jx, jx + 4.5]) {
    const jg = ctx.createLinearGradient(tx, 0, tx + 4.5, 0);
    jg.addColorStop(0, '#4f5862');
    jg.addColorStop(0.45, '#a3adb8');
    jg.addColorStop(1, '#3a4149');
    ctx.fillStyle = jg;
    rr(tx, jy, 4.5, 18, 2.2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  ctx.fillStyle = '#2b3036';
  ctx.fillRect(jx - 0.5, jy + 5, 10, 2);
  ctx.fillRect(jx - 0.5, jy + 12, 10, 2);
  ctx.fillStyle = s.thrust > 0.1 ? `rgba(255,${150 + 80 * s.thrust | 0},70,1)` : '#c0392b';
  ctx.fillRect(jx + 3, jy + 2, 3, 1.6);
  // strap over the shoulder
  ctx.strokeStyle = '#23272d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(jx + 8, jy + 1);
  ctx.lineTo(3, hipY - 4);
  ctx.stroke();

  if (robot) {
    // torso: riveted steel chassis with a team-colour stripe and a core light
    const tg = ctx.createLinearGradient(-8, torsoTop, 8, hipY);
    tg.addColorStop(0, '#c9d0d7');
    tg.addColorStop(0.5, '#848e98');
    tg.addColorStop(1, '#4a525a');
    ctx.fillStyle = tg;
    rr(-7.5, torsoTop, 15, hipY - torsoTop + 2, 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = base;
    ctx.fillRect(-7.5, torsoTop + 3, 15, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(-7.5, hipY - 6, 15, 1);
    for (const [rx, ry] of [[-5.5, torsoTop + 8.5], [5.5, torsoTop + 8.5], [-5.5, hipY - 3], [5.5, hipY - 3]]) {
      ctx.fillStyle = '#e6ebf0';
      ctx.beginPath();
      ctx.arc(rx, ry, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    const pulse = 0.6 + 0.4 * Math.sin(t * 5 + s.x * 0.01);
    ctx.fillStyle = `rgba(255,${120 + 60 * pulse | 0},60,1)`;
    ctx.beginPath();
    ctx.arc(1, torsoTop + 10, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // torso: armoured vest, heavier outline and a bright chevron for the player
    const tg = ctx.createLinearGradient(-8, torsoTop, 8, hipY);
    tg.addColorStop(0, light);
    tg.addColorStop(1, darkC);
    ctx.fillStyle = tg;
    rr(-7.5, torsoTop, 15, hipY - torsoTop + 2, 4);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    // vest pouches
    for (const px of [-6.5, -1.5]) {
      ctx.fillStyle = shade(base, -35);
      rr(px, hipY - 9, 4.2, 5, 1.2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    rr(-4, torsoTop + 4, 10, 7, 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-2.5, torsoTop + 5.5); ctx.lineTo(1, torsoTop + 8.5); ctx.lineTo(4.5, torsoTop + 5.5);
    ctx.stroke();
    ctx.fillStyle = '#23272d';
    ctx.fillRect(-7.5, hipY - 3, 15, 3.5);
    ctx.fillStyle = '#3a4048';
    ctx.fillRect(1, hipY - 3.5, 4, 4.5);
    ctx.fillRect(-6, hipY - 3.5, 4, 4.5);
  }

  // front leg
  leg(1.5, hipY, thighs[0][0], thighs[0][1], pants, boots, robot ? '#b8c0c8' : '#39424e');

  if (robot) {
    // head: boxy sensor unit with an antenna and a glowing eye slit
    ctx.fillStyle = '#3a4047';
    ctx.fillRect(-2, headY + 4, 4, 4);
    const hg = ctx.createLinearGradient(0, headY - 8, 0, headY + 6);
    hg.addColorStop(0, '#d7dde3');
    hg.addColorStop(0.55, '#8a949e');
    hg.addColorStop(1, '#4c545c');
    ctx.fillStyle = hg;
    rr(-6.5, headY - 7.5, 14, 12.5, 2.5);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = edge;
    ctx.stroke();
    ctx.strokeStyle = '#2e3338';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-3, headY - 7.5); ctx.lineTo(-4.5, headY - 13);
    ctx.stroke();
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.arc(-4.5, headY - 13.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#12161a';
    rr(0.5, headY - 3.5, 7.5, 4, 1.6);
    ctx.fill();
    const eye = 0.7 + 0.3 * Math.sin(t * 7 + s.x);
    ctx.fillStyle = `rgba(255,${60 + 40 * eye | 0},40,1)`;
    rr(1.5, headY - 2.6, 5.5, 2.2, 1.1);
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    glow('255,70,40', 4.5, headY - 1.5, 7, 0.5 * eye);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    for (let k = 0; k < 3; k++) ctx.fillRect(1.5 + k * 2.2, headY + 2, 1.2, 2);
  } else {
    // bandana tails streaming behind the helmet
    const wave = Math.sin(t * 9) * 1.6;
    const drift = clamp(Math.abs(s.vx) / 200, 0, 1) * 3;
    ctx.fillStyle = '#d6372b';
    ctx.beginPath();
    ctx.moveTo(-6, headY - 1);
    ctx.quadraticCurveTo(-12, headY - 2 + wave, -17 - drift, headY - 4 + wave);
    ctx.lineTo(-15 - drift, headY + 1 + wave * 0.5);
    ctx.quadraticCurveTo(-11, headY + 2, -6, headY + 2);
    ctx.fill();
    // head: helmet with visor
    const hg = ctx.createRadialGradient(-2, headY - 4, 1, 0, headY, 9);
    hg.addColorStop(0, light);
    hg.addColorStop(1, darkC);
    ctx.fillStyle = '#2a2f36';
    ctx.fillRect(-2.5, headY + 4, 5, 4);
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(0.5, headY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = edge;
    ctx.stroke();
    ctx.fillStyle = '#d6372b';
    ctx.fillRect(-7.4, headY - 1.2, 15.5, 2.6);
    const vg = ctx.createLinearGradient(0, headY - 4, 0, headY + 3);
    vg.addColorStop(0, '#fff6d6');
    vg.addColorStop(0.45, '#ffb43a');
    vg.addColorStop(1, '#8a4a0c');
    ctx.fillStyle = vg;
    rr(1.5, headY - 3.5, 7.5, 6.5, 2.5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(8,10,14,0.8)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(3, headY - 2.5, 3, 1.2);
  }
  ctx.restore();

  // arms + weapon in world space (two-handed grip)
  const sh = shoulder(s);
  const w = curW(s);
  const a = s.aim + (s.reloadT > 0 ? f * 0.45 : 0);
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const recoil = s.fireCD > 0 && w ? Math.max(0, s.fireCD / WEAPONS[w.key].rate - 0.6) * 4 : 0;
  const gx = sh.x + dx * (9 - recoil);
  const gy2 = sh.y + 2 + dy * (9 - recoil);
  const len = w ? WEAPONS[w.key].len : 14;
  const fgx = gx + dx * len * 0.55;
  const fgy = gy2 + dy * len * 0.55;
  const sleeve = robot ? '#7a848e' : shade(base, -30);
  const backArm = robot ? '#555d66' : shade(base, -60);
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
    limb(sh.x - f * 3, sh.y, hx, hy, 4.5, backArm);
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(ga);
    if (Math.cos(ga) < 0) ctx.scale(1, -1);
    if (w) drawGun(w.key);
    ctx.restore();
    ctx.fillStyle = '#1d2126';
    ctx.beginPath();
    ctx.arc(hx, hy, 2.5, 0, Math.PI * 2);
    ctx.fill();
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
    limb(sh.x + f * 1, sh.y, fx2, fy2, 5.5, sleeve);
    // fist: glove with knuckles facing the punch
    ctx.save();
    ctx.translate(fx2, fy2);
    ctx.rotate(pa);
    ctx.fillStyle = '#1d2126';
    rr(-3, -3.6, 7.5, 7.2, 2.6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(8,10,14,0.9)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (const ky of [-2.2, 0, 2.2]) ctx.fillRect(3, ky - 0.7, 1.3, 1.4);
    ctx.restore();
  } else {
  if (offW) {
    // second gun held in the back hand, slightly lower
    const ogx = sh.x + dx * 8 - f * 2;
    const ogy = sh.y + 6 + dy * 8;
    limb(sh.x - f * 3, sh.y, ogx, ogy, 4.5, backArm);
    ctx.save();
    ctx.translate(ogx, ogy);
    ctx.rotate(a);
    if (dx < 0) ctx.scale(1, -1);
    drawGun(offW.key);
    ctx.restore();
    ctx.fillStyle = '#1d2126';
    ctx.beginPath();
    ctx.arc(ogx, ogy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // back arm to the foregrip
    limb(sh.x - f * 3, sh.y, fgx, fgy, 4.5, backArm);
  }
  ctx.save();
  ctx.translate(gx, gy2);
  ctx.rotate(a);
  if (dx < 0) ctx.scale(1, -1);
  if (w) drawGun(w.key);
  ctx.restore();
  // front arm to the grip, glove
  limb(sh.x + f * 1, sh.y, gx, gy2, 5, sleeve);
  ctx.fillStyle = '#1d2126';
  ctx.beginPath();
  ctx.arc(gx, gy2, 2.6, 0, Math.PI * 2);
  if (!offW) ctx.arc(fgx, fgy, 2.4, 0, Math.PI * 2);
  ctx.fill();
  }
  // shoulder pad
  ctx.fillStyle = robot ? '#9aa3ad' : darkC;
  ctx.beginPath();
  ctx.arc(sh.x + f, sh.y, 4.2, 0, Math.PI * 2);
  ctx.fill();
  if (hero) { ctx.strokeStyle = 'rgba(8,10,14,0.85)'; ctx.lineWidth = 1.4; ctx.stroke(); }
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

  if (s !== G.player && !s.preview) {
    const friendly = G.mode === 'tdm' && G.player && s.team === G.player.team;
    const top = s.y - (crouch ? 14 : 10);
    ctx.font = `700 11px ${BODY_FONT}`;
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
      ctx.translate(sp.x - WEAPONS[sp.key].len * 0.5, y);
      drawGun(sp.key, 1.15);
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
    ctx.translate(d.x - WEAPONS[d.key].len * 0.45, d.y);
    drawGun(d.key, 1);
    ctx.restore();
  }
}

// ---------- projectiles and effects ----------
function drawProjectiles() {
  ctx.globalCompositeOperation = 'lighter';
  for (const b of G.bullets) {
    if (b.kind === 'flame') {
      const k = b.life / WEAPONS.flamer.life;
      glow(k > 0.5 ? '255,200,90' : '255,110,40', b.x, b.y, 14 + (1 - k) * 34, 0.6 + 0.3 * k);
    } else if (b.kind === 'rocket') {
      glow('255,170,70', b.x, b.y, 40, 0.8);
    } else {
      const sp = Math.hypot(b.vx, b.vy) || 1;
      const len = b.key === 'sniper' ? 90 : b.key === 'shotgun' ? 16 : 32;
      const x1 = b.x - (b.vx / sp) * len;
      const y1 = b.y - (b.vy / sp) * len;
      const g = ctx.createLinearGradient(b.x, b.y, x1, y1);
      g.addColorStop(0, 'rgba(255,240,190,1)');
      g.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = b.key === 'sniper' ? 3 : 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,245,0.95)';
      ctx.lineWidth = b.key === 'sniper' ? 1.4 : 1;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - (b.vx / sp) * len * 0.45, b.y - (b.vy / sp) * len * 0.45);
      ctx.stroke();
      glow('255,210,120', b.x, b.y, b.key === 'sniper' ? 18 : 10, 0.8);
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
    if (b.kind !== 'rocket') continue;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.fillStyle = '#c9cbb8';
    ctx.fillRect(-9, -3, 14, 6);
    ctx.fillStyle = '#d8442f';
    ctx.beginPath();
    ctx.moveTo(5, -3);
    ctx.lineTo(10, 0);
    ctx.lineTo(5, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5b5f52';
    ctx.fillRect(-11, -5, 4, 10);
    ctx.restore();
  }

  for (const n of G.nades) {
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(n.spin);
    const g = ctx.createRadialGradient(-2, -2, 1, 0, 0, 6);
    const c0 = n.type === 'frag' ? '#6d8a55' : n.type === 'gas' ? '#c8d65a' : '#8e959e';
    g.addColorStop(0, c0);
    g.addColorStop(1, shade(c0.length === 7 ? c0 : '#888888', -60));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#25292e';
    ctx.fillRect(-2, -8, 4, 3);
    ctx.restore();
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
    ctx.globalAlpha = a * 0.55;
    ctx.drawImage(softSprite('150,200,80', 'gas'), c.x - c.r * 1.2, c.y - c.r * 0.9, c.r * 2.4, c.r * 1.8);
    ctx.globalAlpha = 1;
  }
}

function drawParticles() {
  const P = G.particles;
  // normal-blend pass: smoke, debris, shells
  for (const p of P) {
    const k = p.life / p.max;
    if (p.type === 'smoke') {
      const rgb = p.color.slice(5, -1);
      ctx.globalAlpha = Math.min(1, k * 1.4) * 0.8;
      const s = p.size * 2.4;
      ctx.drawImage(softSprite(rgb, rgb), p.x - s / 2, p.y - s / 2, s, s);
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
        glow('255,170,70', p.x, p.y, p.size * 5, 0.8 * k);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a || 0);
        const L = p.size * (1.1 + Math.random() * 0.4);
        ctx.fillStyle = '#ffb347';
        ctx.beginPath();
        ctx.moveTo(-2, -p.size * 0.5);
        ctx.lineTo(L * 1.45, 0);
        ctx.lineTo(-2, p.size * 0.5);
        ctx.lineTo(L * 0.2, 0);
        ctx.closePath();
        ctx.fill();
        // side petals
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(L * 0.15, 0);
          ctx.lineTo(L * 0.55, sgn * p.size * 0.8);
          ctx.lineTo(L * 0.5, 0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#fffbe6';
        ctx.beginPath();
        ctx.moveTo(-1, -p.size * 0.22);
        ctx.lineTo(L * 0.95, 0);
        ctx.lineTo(-1, p.size * 0.22);
        ctx.closePath();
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
  if (d.zoom || d.hitscan) {
    const range = d.zoom ? 1800 : d.range;
    const t = rayWall(sh.x, sh.y, dx * range, dy * range);
    const ex = sh.x + dx * range * t;
    const ey = sh.y + dy * range * t;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = d.zoom ? 'rgba(255,60,50,0.5)' : 'rgba(120,240,255,0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sh.x + dx * (d.len + 12), sh.y + dy * (d.len + 12));
    ctx.lineTo(ex, ey);
    ctx.stroke();
    glow(d.zoom ? '255,60,50' : '120,240,255', ex, ey, 14, 0.9);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (G.touch) {
    const dist = d.zoom ? 360 : 150;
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

// Status panel: health and jet fuel with the pause button, top centre-left.
function drawTopLeft(hud) {
  const p = G.player;
  const { W, safe } = view;
  const T = safe.t + 8;
  const x = W * 0.262;
  const pw = W * 0.42 - x;
  const h = 46;
  hudPanel(x, T, pw, h, 9);
  const bx = x + 24;
  const bw = pw - 24 - 40;
  const hf = Math.max(0, p.hp / p.maxHp);
  const hpCol = hf > 0.5 ? '#5fd67d' : hf > 0.25 ? '#ffd25a' : '#ff5a4a';
  heartIcon(x + 12, T + 14, 6, '#ff7a7a');
  bar(bx, T + 8, bw, 12, hf, hpCol, `${Math.ceil(Math.max(0, p.hp))}`);
  jetIcon(x + 12, T + 32, 7, '#9fdcff');
  bar(bx, T + 27, bw, 10, p.fuel / 100, '#4fc3f7', '');
  // pause button at the right end of the panel
  const pcx = x + pw - 19;
  const pcy = T + h / 2;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.arc(pcx, pcy, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.fillRect(pcx - 5, pcy - 6, 3.5, 12);
  ctx.fillRect(pcx + 1.5, pcy - 6, 3.5, 12);
  hud.push({ id: 'pause', x: pcx - 18, y: pcy - 18, w: 36, h: 36 });

  // grenade type selector under the panel: grenade colour, count and type dots
  const ny = T + h + 5;
  const t = p.nadeType;
  const sw = 74;
  hudPanel(x, ny, sw, 24, 8);
  const col = t === 'frag' ? '#6f9a5a' : t === 'gas' ? '#c8d65a' : '#9aa1aa';
  const gg = ctx.createRadialGradient(x + 11, ny + 10, 1, x + 13, ny + 12, 7);
  gg.addColorStop(0, '#ffffff');
  gg.addColorStop(0.3, col);
  gg.addColorStop(1, shade(col.length === 7 ? col : '#888888', -70));
  ctx.fillStyle = gg;
  ctx.beginPath();
  ctx.arc(x + 14, ny + 13, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#23272d';
  ctx.fillRect(x + 12, ny + 3.5, 4, 3);
  if (t === 'prox') { ctx.fillStyle = '#ff4a3a'; ctx.beginPath(); ctx.arc(x + 14, ny + 13, 2, 0, Math.PI * 2); ctx.fill(); }
  if (t === 'gas') { ctx.fillStyle = 'rgba(40,40,20,0.8)'; ctx.fillRect(x + 9, ny + 12, 10, 2); }
  text(`${p.nades[t]}`, x + 34, ny + 12.5, 12, p.nades[t] ? '#ffd25a' : '#888', 'center', 900, false);
  NADE_TYPES.forEach((k, i) => {
    ctx.fillStyle = k === t ? '#ffffff' : p.nades[k] ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(x + 50 + i * 7, ny + 12, 2.4, 0, Math.PI * 2);
    ctx.fill();
  });
  hud.push({ id: 'ntype', x, y: ny, w: sw, h: 24 });

  if (G.mode === 'surv') {
    let lx = x + sw + 8;
    for (let i = 0; i < Math.min(p.lives, 8); i++) {
      heartIcon(lx + 5, ny + 12, 5, '#ff6b6b');
      lx += 13;
    }
  }
}

// Compact score strip at the very top centre, above the swap and reload buttons.
function drawTopCenter(hud) {
  const { W, safe } = view;
  const cx = W / 2;
  const T = safe.t + 4;
  const pw = 128;
  hudPanel(cx - pw / 2, T, pw, 22, 8);
  hud.push({ id: 'board', x: cx - pw / 2, y: T, w: pw, h: 22 });
  const y = T + 11;
  if (G.mode === 'surv') {
    const alive = G.soldiers.filter((s) => s !== G.player && s.alive).length + G.waveQueue;
    text(`W${G.wave}`, cx - 44, y, 12, '#ffd25a', 'center', 900, false);
    text(`${alive} left`, cx, y, 11, '#ddd', 'center', 700, false);
    text(`${G.score}`, cx + 44, y, 12, '#fff', 'center', 800, false);
  } else if (G.mode === 'tdm') {
    text(String(G.teamScore.A), cx - 44, y, 14, TEAM_COLORS.A, 'center', 900, false);
    text(formatTime(G.clock), cx, y, 12, '#fff', 'center', 800, false);
    text(String(G.teamScore.B), cx + 44, y, 14, TEAM_COLORS.B, 'center', 900, false);
  } else {
    const st = standings();
    const rank = st.indexOf(G.player) + 1;
    text(`#${rank}`, cx - 44, y, 12, '#ffd25a', 'center', 900, false);
    text(formatTime(G.clock), cx, y, 12, '#fff', 'center', 800, false);
    text(`${G.player.kills}/${MATCH.ffaLimit}`, cx + 44, y, 12, '#ddd', 'center', 800, false);
  }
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
    ctx.font = `${Math.round(size * 1.05)}px ${DISPLAY_FONT}`;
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

// Weapon panel, top centre-right: current gun, ammo, and the holstered gun. No names.
function drawWeaponPanel() {
  const p = G.player;
  if (!p.alive) return;
  const { W, safe } = view;
  const w = curW(p);
  if (!w) return;
  const d = WEAPONS[w.key];
  const other = p.weapons[1 - p.cur];
  const T = safe.t + 8;
  const x = W * 0.57;
  const pw = W * 0.757 - x;
  const h = 46;
  hudPanel(x, T, pw, h, 9);
  // current weapon, scaled to fit the left part of the panel
  const gw = pw * 0.56;
  const sc = Math.min(1.5, gw / (d.len + 20));
  ctx.save();
  ctx.translate(x + 10 + 14 * sc, T + h * 0.46);
  drawGun(w.key, sc);
  ctx.restore();
  const res = w.res < 0 ? '\u221e' : String(w.res);
  const low = w.mag <= Math.ceil(d.mag * 0.25);
  const ax = x + pw - 10;
  text(`${w.mag}`, ax - 22, T + 17, 20, low ? '#ff7a6a' : '#fff', 'right', 900, false);
  text(res, ax, T + 19, 11, '#bbb', 'right', 700, false);
  // holstered weapon, small and faded
  if (other) {
    // second gun: in the other hand when dual wielding, otherwise holstered
    const od = WEAPONS[other.key];
    const os = 24 / (od.len + 14);
    ctx.save();
    ctx.globalAlpha = p.dual ? 0.95 : 0.55;
    ctx.translate(ax - 46, T + 36);
    drawGun(other.key, os);
    ctx.restore();
    ctx.globalAlpha = 1;
    if (p.dual) {
      const olow = other.mag <= Math.ceil(od.mag * 0.25);
      text(p.reloadT2 > 0 ? '..' : `${other.mag}`, ax, T + 36, 12, olow ? '#ff7a6a' : '#fff', 'right', 900, false);
    }
  }
  if (p.reloadT > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(x + 6, T + h - 5, pw - 12, 3);
    ctx.fillStyle = '#ffd25a';
    ctx.fillRect(x + 6, T + h - 5, (pw - 12) * (1 - p.reloadT / p.reloadDur), 3);
  } else if (w.mag === 0 && w.res === 0) {
    ctx.fillStyle = 'rgba(255,90,74,0.25)';
    rr(x, T, pw, h, 9);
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
    const py = H - view.safe.b - 92;
    hudPanel(W / 2 - 52, py - 16, 104, 32, 9);
    text('E', W / 2 - 38, py, 14, '#bfe9ff', 'center', 900, true);
    ctx.save();
    ctx.translate(W / 2 - 22, py + 2);
    drawGun(G.pickPrompt.key, 50 / (WEAPONS[G.pickPrompt.key].len + 14));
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
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.strokeStyle = selected ? '#f2a93b' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = selected ? 3 : 2;
  ctx.beginPath();
  ctx.arc(ox, oy, SR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (isAim) {
    ctx.strokeStyle = 'rgba(255,90,70,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ox, oy, SR * 0.55, 0, Math.PI * 2);
    ctx.stroke();
  }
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
  ctx.fillStyle = down ? 'rgba(255,255,255,0.45)' : b.id === 'pick' ? 'rgba(60,140,220,0.75)' : 'rgba(10,14,20,0.42)';
  ctx.strokeStyle = opts.selected ? '#f2a93b' : 'rgba(255,255,255,0.5)';
  ctx.lineWidth = opts.selected ? 3 : 2;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const col = opts.disabled ? 'rgba(255,255,255,0.35)' : '#ffffff';
  if (b.id === 'pick' && opts.gun) {
    const d = WEAPONS[opts.gun];
    const sc = (b.r * 1.5) / (d.len + 14);
    ctx.save();
    ctx.translate(b.x - (d.len * sc) / 2 + 2 * sc, b.y + 2 * sc);
    drawGun(opts.gun, sc);
    ctx.restore();
    icon('pick', b.x + b.r * 0.55, b.y + b.r * 0.55, b.r * 0.5, col);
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
    }
    if (b.id === 'pick' && G.pickPrompt) opts.gun = G.pickPrompt.key;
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
  for (const id of ['nade', 'melee', 'reload', 'swap', 'zoom', 'pick']) {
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
  drawEnemyArrows();
  drawTopLeft(hud);
  drawTopCenter(hud);
  drawFeed(view.safe.t + Math.max(104, view.H * 0.27));
  drawWeaponPanel();
  drawMessages();
  drawDeath();
  drawTouch();
  drawCrosshair();
  drawHitmarker();
  drawBoard();
  setHudButtons(hud);
}

export { weaponLabel, BODY };

// Lobby hero: an idle, hovering trooper drawn into its own canvas.
const hero = {
  preview: true, name: '', x: -11, y: -42, w: 22, h: 42, vx: 0, vy: 0, facing: 1, crouch: false, onGround: false,
  walk: 0, spawnProt: 0, jetting: true, thrust: 0.8, thrustAng: 0, lean: 0, reloadT: 0, fireCD: 0, meleeAnim: 0,
  lastHurt: -9, burnT: 0, weapons: [{ key: 'assault', mag: 30, res: 120 }], cur: 0, aim: -0.12, maxHp: 300, hp: 300,
};
// A small floating scrapyard island, drawn in hero-canvas units under the lobby hero.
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
  ctx.fillStyle = '#3B2D25';
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (const [x, y, sz, lit] of [[-26, 8, 9, 1], [-4, 14, 11, 0], [18, 8, 9, 1], [6, 26, 7, 0], [-16, 20, 6, 1], [30, 6, 5, 0]]) {
    ctx.fillStyle = lit ? '#806652' : '#2e231c';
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
  sh.addColorStop(1, 'rgba(0,0,0,0.4)');
  ctx.fillStyle = sh;
  ctx.fillRect(-50, 0, 100, 36);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // rusted plate along the top with rivets
  const mg = ctx.createLinearGradient(0, -2, 0, 5);
  mg.addColorStop(0, '#c98652');
  mg.addColorStop(0.4, '#8e4f2c');
  mg.addColorStop(1, '#5a2e19');
  ctx.fillStyle = mg;
  rr(-47, -2, 94, 7, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e0a271';
  for (let x = -40; x <= 40; x += 10) {
    ctx.beginPath();
    ctx.arc(x, 1.5, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // props: a barrel and a tire stack
  ctx.fillStyle = '#b0562a';
  rr(26, -14, 9, 12, 1.5);
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = 'rgba(30,14,6,0.5)';
  ctx.fillRect(26, -10, 9, 1);
  ctx.fillRect(26, -6, 9, 1);
  for (const [tx, ty] of [[-36, -5], [-28, -5], [-32, -11]]) {
    ctx.fillStyle = '#26252a';
    ctx.beginPath();
    ctx.ellipse(tx, ty, 4.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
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
  // idle hover: a slow bob with a little sway, like riding the jetpack in place
  const bob = Math.sin(t * 2.2) * 4 + Math.sin(t * 5.3) * 0.8;
  hero.color = color;
  hero.thrust = 0.7 + 0.15 * Math.sin(t * 7);
  hero.thrustAng = Math.sin(t * 0.9) * 0.18;
  hero.lean = Math.sin(t * 0.9) * -0.06;
  hero.aim = -0.12 + Math.sin(t * 0.7) * 0.08;
  ctx.save();
  ctx.translate(w * 0.5, h * (scene ? 0.47 : 0.62));
  ctx.scale(sc, sc);
  if (scene) {
    heroIsland(t);
    // warm light pool where the exhaust meets the island
    ctx.globalCompositeOperation = 'lighter';
    glow('255,150,60', -5, 33, 36, 0.35 + 0.1 * Math.sin(t * 9));
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.translate(0, bob / sc);
  ctx.globalCompositeOperation = 'lighter';
  glow('255,170,80', 0, 30, 70, scene ? 0.22 : 0.35);
  ctx.globalCompositeOperation = 'source-over';
  drawSoldier(hero);
  if (scene) {
    // glowing thruster sparks drifting down from the nozzles
    if (heroSparks.length < 26 && Math.random() < 0.6) heroSparks.push({ x: -11 + (Math.random() - 0.5) * 4, y: -4, vx: (Math.random() - 0.5) * 10, vy: 18 + Math.random() * 22, life: 0.6 + Math.random() * 0.5, t: 0 });
    ctx.globalCompositeOperation = 'lighter';
    for (let i = heroSparks.length - 1; i >= 0; i--) {
      const p = heroSparks[i];
      p.t += 1 / 60;
      p.x += p.vx / 60;
      p.y += p.vy / 60;
      const k = 1 - p.t / p.life;
      if (k <= 0) { heroSparks.splice(i, 1); continue; }
      ctx.fillStyle = `rgba(255,${170 + 70 * k | 0},90,${k})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 0.6 + k * 0.9, 0, Math.PI * 2);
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
  const span = d.len + 30;
  const sc = Math.min((w * 0.86) / span, (h * 0.8) / 22);
  ctx.save();
  ctx.translate(w / 2 - (d.len / 2 - 6) * sc, h / 2);
  drawGun(key, sc);
  ctx.restore();
  ctx = prev;
}
