import { G, cam, view } from './state.js';
import { WEAPONS, NADES, NADE_TYPES, TEAM_COLORS, MATCH, BODY } from './config.js';
import { formatTime, clamp } from './util.js';
import { rayWall } from './physics.js';
import { curW, shoulder, weaponLabel } from './combat.js';
import { standings } from './game.js';
import { layoutButtons, sticks, STICK_R, isBtnDown, setHudButtons, mouseState } from './input.js';

let ctx = null;
let bgCache = { map: null, layers: [] };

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

function text(str, x, y, size = 14, color = '#fff', align = 'left', weight = 700, shadow = true) {
  ctx.font = `${weight} ${size}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (shadow) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(str, x + 1, y + 1.5);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => clamp(Math.round(v + amt), 0, 255);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function genBackground(map) {
  const layers = [];
  for (const [f, col, amp, base] of [[0.25, 'rgba(29,26,34,0.55)', 260, 0.55], [0.5, 'rgba(38,42,49,0.45)', 200, 0.7]]) {
    const pts = [];
    let x = -1500;
    while (x < map.w + 1500) {
      const w = 60 + Math.random() * 180;
      const h = Math.random() * amp;
      pts.push([x, h]);
      if (Math.random() < 0.3) pts.push([x + w * 0.4, h + 40 + Math.random() * 60]);
      x += w;
    }
    layers.push({ f, col, pts, base: map.h * base });
  }
  bgCache = { map, layers };
}

// ---------- world ----------
function drawBackground() {
  const { W, H } = view;
  const m = G.map;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, m.sky[0]);
  g.addColorStop(0.55, m.sky[1]);
  g.addColorStop(1, m.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const sx = W * 0.72 - cam.x * 0.02;
  const sy = H * 0.3;
  const sr = Math.min(W, H) * 0.35;
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
  glow.addColorStop(0, 'rgba(255,225,180,0.22)');
  glow.addColorStop(1, 'rgba(255,225,180,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  if (bgCache.map !== m) genBackground(m);
  for (const L of bgCache.layers) {
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-cam.x * L.f, -cam.y * L.f * 0.5 - L.base * (1 - L.f) * 0.2);
    ctx.fillStyle = L.col;
    ctx.beginPath();
    ctx.moveTo(L.pts[0][0], L.base + 3000);
    for (const [x, h] of L.pts) ctx.lineTo(x, L.base - h);
    ctx.lineTo(L.pts[L.pts.length - 1][0], L.base + 3000);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function inView(x, y, w, h, pad = 60) {
  const hw = cam.vw / 2 + pad;
  const hh = cam.vh / 2 + pad;
  return x + w > cam.x - hw && x < cam.x + hw && y + h > cam.y - hh && y < cam.y + hh;
}

function drawArena() {
  const m = G.map;
  ctx.fillStyle = 'rgba(14,18,24,0.5)';
  ctx.fillRect(0, 0, m.w, m.h);
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let x = 120; x < m.w; x += 260) ctx.fillRect(x, 0, 14, m.h);
  for (let y = 200; y < m.h; y += 300) ctx.fillRect(0, y, m.w, 6);

  for (const r of G.solids) {
    if (!inView(r.x, r.y, r.w, r.h)) continue;
    const crate = r.s === 2;
    ctx.fillStyle = crate ? '#5b4a36' : '#3b434d';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = crate ? '#7a6449' : '#606c78';
    ctx.fillRect(r.x, r.y, r.w, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(r.x, r.y + r.h - 4, r.w, 4);
    if (r.s === 1) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(r.x, r.y, r.w, 6);
      ctx.clip();
      ctx.fillStyle = '#1b1b1b';
      ctx.fillRect(r.x, r.y, r.w, 6);
      ctx.fillStyle = '#e0b43a';
      for (let x = r.x - 10; x < r.x + r.w; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, r.y + 6);
        ctx.lineTo(x + 8, r.y + 6);
        ctx.lineTo(x + 14, r.y);
        ctx.lineTo(x + 6, r.y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    if (crate) {
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 3;
      ctx.strokeRect(r.x + 5, r.y + 7, r.w - 10, r.h - 12);
      if (r.h > 60) {
        ctx.beginPath();
        ctx.moveTo(r.x + 5, r.y + 7);
        ctx.lineTo(r.x + r.w - 5, r.y + r.h - 5);
        ctx.moveTo(r.x + r.w - 5, r.y + 7);
        ctx.lineTo(r.x + 5, r.y + r.h - 5);
        ctx.stroke();
      }
    } else if (r.w < 1200 && r.h < 1200 && r.h >= 20) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (let x = r.x + 10; x < r.x + r.w - 6; x += 40) ctx.fillRect(x, r.y + r.h / 2, 3, 3);
    }
  }
}

function drawWeaponShape(key, scale = 1) {
  const d = WEAPONS[key];
  const L = d.len * scale;
  ctx.fillStyle = d.color;
  switch (key) {
    case 'rocket':
      ctx.fillRect(-4 * scale, -5 * scale, L, 10 * scale);
      ctx.fillStyle = '#2b2f25';
      ctx.fillRect(L - 6 * scale, -6 * scale, 6 * scale, 12 * scale);
      break;
    case 'sniper':
      ctx.fillRect(0, -2.5 * scale, L, 5 * scale);
      ctx.fillStyle = '#1e2420';
      ctx.fillRect(8 * scale, -7 * scale, 14 * scale, 4 * scale);
      break;
    case 'shotgun':
      ctx.fillRect(0, -3.5 * scale, L, 7 * scale);
      ctx.fillStyle = '#3b2a1c';
      ctx.fillRect(6 * scale, 3 * scale, 10 * scale, 3 * scale);
      break;
    case 'flamer':
      ctx.fillRect(0, -3 * scale, L, 6 * scale);
      ctx.fillStyle = '#c9382b';
      ctx.fillRect(4 * scale, 2 * scale, 9 * scale, 7 * scale);
      break;
    case 'rail':
      ctx.fillRect(0, -3.5 * scale, L, 7 * scale);
      ctx.fillStyle = '#8ff3ff';
      ctx.fillRect(6 * scale, -1 * scale, L - 10 * scale, 2 * scale);
      break;
    default:
      ctx.fillRect(0, -3 * scale, L, 6 * scale);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(4 * scale, 2 * scale, 4 * scale, 6 * scale);
  }
}

function drawSoldier(s) {
  const cx = s.x + s.w / 2;
  const top = s.y;
  const f = s.facing;
  ctx.save();
  if (s.spawnProt > 0 && Math.floor(G.time * 12) % 2 === 0) ctx.globalAlpha = 0.45;

  // jetpack
  ctx.fillStyle = '#3a4048';
  rr(cx - f * 13 - 5, top + 13, 10, Math.min(18, s.h - 18), 3);
  ctx.fill();
  if (s.jetting) {
    const fl = 12 + Math.random() * 12;
    const g = ctx.createLinearGradient(0, top + 30, 0, top + 30 + fl);
    g.addColorStop(0, '#fff2b0');
    g.addColorStop(0.5, '#ff9a3c');
    g.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx - f * 13 - 4, top + 30);
    ctx.lineTo(cx - f * 13 + 4, top + 30);
    ctx.lineTo(cx - f * 13, top + 30 + fl);
    ctx.closePath();
    ctx.fill();
  }

  // legs
  const legH = s.crouch ? 7 : 12;
  const legY = top + s.h - legH;
  const moving = s.onGround && Math.abs(s.vx) > 20;
  const sw = moving ? Math.sin(s.walk) * 4 : s.onGround ? 0 : 2;
  ctx.fillStyle = shade(s.color, -70);
  ctx.fillRect(cx - 7 + sw, legY, 6, legH);
  ctx.fillRect(cx + 1 - sw, legY, 6, legH);

  // torso
  ctx.fillStyle = s.color;
  rr(cx - 9, top + 12, 18, s.h - 12 - legH + 2, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(cx - 9, top + s.h - legH - 4, 18, 3);

  // head: helmet + visor
  ctx.fillStyle = shade(s.color, -45);
  ctx.beginPath();
  ctx.arc(cx, top + 8, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9fe8ff';
  ctx.fillRect(f > 0 ? cx + 1 : cx - 8, top + 5, 7, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(cx - 6, top + 1, 6, 2);

  // arm + weapon
  const sh = shoulder(s);
  const w = curW(s);
  ctx.save();
  ctx.translate(sh.x, sh.y);
  ctx.rotate(s.aim);
  if (Math.cos(s.aim) < 0) ctx.scale(1, -1);
  if (s.reloadT > 0) ctx.rotate(0.5);
  if (w) {
    ctx.translate(6, 0);
    drawWeaponShape(w.key);
    ctx.translate(-6, 0);
  }
  ctx.fillStyle = shade(s.color, -20);
  ctx.fillRect(0, -2.5, 11, 5);
  ctx.restore();

  if (s.meleeAnim > 0) {
    const k = 1 - s.meleeAnim / 0.25;
    ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    const base = f > 0 ? -1.2 : Math.PI + 1.2;
    ctx.arc(sh.x, sh.y, 30, base, base + f * 2.4 * k, f < 0);
    ctx.stroke();
  }
  ctx.restore();

  if (s !== G.player) {
    const friendly = G.mode === 'tdm' && s.team === G.player.team;
    text(s.name, cx, top - 16, 11, friendly ? '#bfe0ff' : '#ffffff', 'center', 700);
    if (s.hp < s.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(cx - 16, top - 8, 32, 4);
      ctx.fillStyle = s.hp > 50 ? '#6fe08a' : s.hp > 25 ? '#ffd25a' : '#ff5a4a';
      ctx.fillRect(cx - 16, top - 8, 32 * clamp(s.hp / s.maxHp, 0, 1), 4);
    }
  }
}

function drawItems() {
  for (const sp of G.spots) {
    if (!inView(sp.x - 20, sp.y - 40, 40, 40)) continue;
    const bob = Math.sin(G.time * 3 + sp.x) * 3;
    const y = sp.y - 16 + bob;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(sp.x - 16, sp.y - 3, 32, 3);
    if (!sp.active) continue;
    if (sp.kind === 'weapon') {
      ctx.fillStyle = 'rgba(160,220,255,0.18)';
      ctx.beginPath();
      ctx.arc(sp.x, y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(sp.x - WEAPONS[sp.key].len * 0.45, y);
      drawWeaponShape(sp.key, 0.9);
      ctx.restore();
      text(WEAPONS[sp.key].name, sp.x, y - 22, 10, '#d7ecff', 'center', 700);
    } else if (sp.kind === 'health') {
      ctx.fillStyle = '#e9f2ee';
      rr(sp.x - 11, y - 9, 22, 18, 3);
      ctx.fill();
      ctx.fillStyle = '#2fa860';
      ctx.fillRect(sp.x - 2.5, y - 6, 5, 12);
      ctx.fillRect(sp.x - 6, y - 2.5, 12, 5);
    } else {
      ctx.fillStyle = '#6b6b3a';
      rr(sp.x - 12, y - 8, 24, 16, 2);
      ctx.fill();
      ctx.fillStyle = '#e0c45a';
      for (let i = 0; i < 3; i++) ctx.fillRect(sp.x - 7 + i * 5, y - 5, 3, 9);
    }
  }
  for (const d of G.drops) {
    if (!inView(d.x - 20, d.y - 20, 40, 40)) continue;
    ctx.save();
    ctx.translate(d.x - WEAPONS[d.key].len * 0.4, d.y);
    if (d.life < 4 && Math.floor(d.life * 8) % 2 === 0) ctx.globalAlpha = 0.4;
    drawWeaponShape(d.key, 0.85);
    ctx.restore();
  }
}

function drawProjectiles() {
  for (const b of G.bullets) {
    if (b.kind === 'flame') {
      const k = b.life / WEAPONS.flamer.life;
      ctx.fillStyle = `rgba(255,${120 + 100 * k | 0},50,${0.35 + 0.4 * k})`;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4 + (1 - k) * 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'rocket') {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(Math.atan2(b.vy, b.vx));
      ctx.fillStyle = '#c9c9b5';
      ctx.fillRect(-9, -3, 14, 6);
      ctx.fillStyle = '#d8442f';
      ctx.fillRect(5, -3, 4, 6);
      ctx.fillStyle = '#ffcf6b';
      ctx.fillRect(-14, -2, 5, 4);
      ctx.restore();
    } else {
      const sp = Math.hypot(b.vx, b.vy) || 1;
      const len = b.key === 'sniper' ? 40 : 14;
      ctx.strokeStyle = b.key === 'sniper' ? '#fff' : '#ffe39a';
      ctx.lineWidth = b.key === 'sniper' ? 2 : 1.6;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - (b.vx / sp) * len, b.y - (b.vy / sp) * len);
      ctx.stroke();
    }
  }
  for (const n of G.nades) {
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(n.spin);
    ctx.fillStyle = n.type === 'frag' ? '#3f5a34' : n.type === 'gas' ? '#9bb33a' : '#4a4f57';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.fillRect(-2, -8, 4, 3);
    ctx.restore();
    if (n.type === 'prox') {
      const blink = n.tripped ? Math.floor(G.time * 20) % 2 : n.stuck && n.arm <= 0 ? Math.floor(G.time * 2) % 2 : 0;
      if (blink) {
        ctx.fillStyle = '#ff3b2f';
        ctx.beginPath();
        ctx.arc(n.x, n.y - 2, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  for (const c of G.clouds) {
    const a = Math.min(1, c.t / 1.5) * 0.25;
    const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r);
    g.addColorStop(0, `rgba(170,210,80,${a})`);
    g.addColorStop(1, 'rgba(170,210,80,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const b of G.beams) {
    const k = b.t / b.max;
    ctx.strokeStyle = `rgba(143,243,255,${k})`;
    ctx.lineWidth = 1 + 5 * k;
    ctx.beginPath();
    ctx.moveTo(b.x0, b.y0);
    ctx.lineTo(b.x1, b.y1);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${k})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

function drawParticles() {
  for (const p of G.particles) {
    const k = p.life / p.max;
    switch (p.type) {
      case 'spark':
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = k;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
        ctx.stroke();
        break;
      case 'smoke':
        ctx.fillStyle = p.color + (0.35 * k).toFixed(3) + ')';
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'fire':
        ctx.globalAlpha = k;
        ctx.fillStyle = k > 0.6 ? '#ffe08a' : p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + k * 0.5), 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'ring':
        ctx.globalAlpha = k;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 6 * k;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.1 - k * 0.7), 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'flash':
        ctx.globalAlpha = 1;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
        break;
      default:
        ctx.globalAlpha = Math.min(1, k * 2);
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * (p.type === 'shell' ? 2 : 1));
        ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}

function drawCorpses() {
  for (const c of G.corpses) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, c.t);
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = shade(c.color, -30);
    rr(-9, -10, 18, 20, 4);
    ctx.fill();
    ctx.fillStyle = shade(c.color, -60);
    ctx.beginPath();
    ctx.arc(0, -15, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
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
    ctx.strokeStyle = d.zoom ? 'rgba(255,60,50,0.55)' : 'rgba(143,243,255,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sh.x + dx * (d.len + 10), sh.y + dy * (d.len + 10));
    ctx.lineTo(sh.x + dx * range * t, sh.y + dy * range * t);
    ctx.stroke();
  }
  if (G.touch) {
    const dist = d.zoom ? 360 : 150;
    const x = sh.x + dx * dist;
    const y = sh.y + dy * dist;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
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
    text(String(d.v), d.x, d.y, d.head ? 15 : 12, d.head ? '#ff6b5a' : d.mine ? '#ffe08a' : '#ffffff', 'center', 800);
  }
  ctx.globalAlpha = 1;
}

export function renderWorld() {
  const { W, H } = view;
  drawBackground();
  ctx.save();
  const sx = (Math.random() - 0.5) * G.shake;
  const sy = (Math.random() - 0.5) * G.shake;
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.scale, cam.scale);
  ctx.translate(-cam.x + sx, -cam.y + sy);
  drawArena();
  drawItems();
  drawCorpses();
  for (const s of G.soldiers) if (s.alive && inView(s.x, s.y, s.w, s.h) && s !== G.player) drawSoldier(s);
  if (G.player && G.player.alive) drawSoldier(G.player);
  drawProjectiles();
  drawParticles();
  drawAimGuide();
  drawDamageNumbers();
  ctx.restore();
}

// ---------- HUD ----------
function bar(x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  rr(x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    rr(x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2);
    ctx.fill();
  }
  if (label) text(label, x + 6, y + h / 2, Math.max(9, h - 3), '#fff', 'left', 800, false);
}

function drawTopLeft(hud) {
  const p = G.player;
  const { safe } = view;
  const L = safe.l + 12;
  const T = safe.t + 10;
  // pause button
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rr(L, T, 34, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(L + 11, T + 10, 4, 14);
  ctx.fillRect(L + 19, T + 10, 4, 14);
  hud.push({ id: 'pause', x: L, y: T, w: 34, h: 34 });

  const x = L + 44;
  const hpCol = p.hp > 50 ? '#5fd67d' : p.hp > 25 ? '#ffd25a' : '#ff5a4a';
  bar(x, T, 180, 14, p.hp / p.maxHp, hpCol, `${Math.ceil(Math.max(0, p.hp))}`);
  bar(x, T + 19, 180, 9, p.fuel / 100, '#4fc3f7', '');
  text('JET', x + 186, T + 23.5, 10, '#9fdcff', 'left', 800);

  // grenades
  const ny = T + 36;
  let nx = x;
  for (const t of NADE_TYPES) {
    const sel = p.nadeType === t;
    ctx.fillStyle = sel ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.4)';
    rr(nx, ny, 52, 20, 6);
    ctx.fill();
    ctx.fillStyle = t === 'frag' ? '#6f9a5a' : t === 'gas' ? '#b8d24a' : '#9aa1aa';
    ctx.beginPath();
    ctx.arc(nx + 10, ny + 10, 5, 0, Math.PI * 2);
    ctx.fill();
    text(`${NADES[t].name} ${p.nades[t]}`, nx + 18, ny + 10.5, 10, p.nades[t] ? '#fff' : '#888', 'left', 700, false);
    nx += 56;
  }
  hud.push({ id: 'ntype', x, y: ny, w: 164, h: 22 });

  if (G.mode === 'surv') {
    let lx = x;
    for (let i = 0; i < Math.min(p.lives, 8); i++) {
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.arc(lx + 6, ny + 32, 5, 0, Math.PI * 2);
      ctx.fill();
      lx += 14;
    }
  }
}

function drawTopCenter(hud) {
  const { W, safe } = view;
  const cx = W / 2;
  const T = safe.t + 10;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rr(cx - 110, T, 220, 40, 10);
  ctx.fill();
  hud.push({ id: 'board', x: cx - 110, y: T, w: 220, h: 40 });
  if (G.mode === 'surv') {
    const alive = G.soldiers.filter((s) => s !== G.player && s.alive).length + G.waveQueue;
    text(`WAVE ${G.wave}`, cx, T + 13, 15, '#ffd25a', 'center', 800, false);
    text(`Enemies ${alive}   Score ${G.score}`, cx, T + 29, 11, '#ddd', 'center', 600, false);
  } else if (G.mode === 'tdm') {
    text(String(G.teamScore.A), cx - 70, T + 20, 20, TEAM_COLORS.A, 'center', 900, false);
    text(String(G.teamScore.B), cx + 70, T + 20, 20, TEAM_COLORS.B, 'center', 900, false);
    text(formatTime(G.clock), cx, T + 14, 15, '#fff', 'center', 800, false);
    text(`to ${MATCH.tdmLimit}`, cx, T + 30, 10, '#aaa', 'center', 600, false);
  } else {
    const st = standings();
    const lead = st[0];
    const rank = st.indexOf(G.player) + 1;
    text(formatTime(G.clock), cx, T + 13, 15, '#fff', 'center', 800, false);
    text(`#${rank}  ${G.player.kills} kills   Lead ${lead.kills}/${MATCH.ffaLimit}`, cx, T + 29, 11, '#ddd', 'center', 600, false);
  }
}

function drawMinimap() {
  const { W, safe } = view;
  const m = G.map;
  const mw = 160;
  let mh = (mw * m.h) / m.w;
  let sc = mw / m.w;
  if (mh > 100) { mh = 100; sc = 100 / m.h; }
  const w = m.w * sc;
  const x = W - safe.r - 12 - w;
  const y = safe.t + 10;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rr(x - 4, y - 4, w + 8, mh + 8, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(200,210,220,0.35)';
  for (const r of G.solids) {
    if (r.w > m.w * 0.9 || r.h > m.h * 0.9) continue;
    ctx.fillRect(x + r.x * sc, y + r.y * sc, Math.max(1, r.w * sc), Math.max(1, r.h * sc));
  }
  const p = G.player;
  for (const s of G.soldiers) {
    if (!s.alive || s === p) continue;
    const friend = G.mode === 'tdm' && s.team === p.team;
    const near = p.alive && Math.hypot(s.x - p.x, s.y - p.y) < 550;
    if (!friend && !near && G.time - s.lastShot > 1.5) continue;
    ctx.fillStyle = friend ? '#7fbfff' : '#ff5a4a';
    ctx.fillRect(x + s.x * sc - 2, y + s.y * sc - 2, 4, 4);
  }
  if (p.alive) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + p.x * sc - 2.5, y + p.y * sc - 2.5, 5, 5);
  }
  return y + mh + 10;
}

function drawFeed(y0) {
  const { W, safe } = view;
  let y = y0 + 8;
  const R = W - safe.r - 12;
  ctx.font = '700 11px ui-sans-serif, system-ui, sans-serif';
  for (const f of G.feed) {
    ctx.globalAlpha = Math.min(1, f.t);
    const tag = `[${f.w}${f.head ? ' HS' : ''}]`;
    const vw = ctx.measureText(f.v).width;
    const tw = ctx.measureText(tag).width;
    const aw = f.a ? ctx.measureText(f.a).width : 0;
    const total = aw + tw + vw + (f.a ? 12 : 6);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    rr(R - total - 8, y - 9, total + 8, 18, 5);
    ctx.fill();
    let x = R - 4;
    text(f.v, x, y, 11, f.vc, 'right', 700, false);
    x -= vw + 4;
    text(tag, x, y, 11, f.head ? '#ff8a7a' : '#cfcfcf', 'right', 700, false);
    x -= tw + 4;
    if (f.a) text(f.a, x, y, 11, f.ac, 'right', 700, false);
    y += 21;
  }
  ctx.globalAlpha = 1;
}

function drawWeaponPanel() {
  const p = G.player;
  if (!p.alive) return;
  const { W, H, safe } = view;
  const w = curW(p);
  if (!w) return;
  const d = WEAPONS[w.key];
  const other = p.weapons[1 - p.cur];
  const cx = W / 2;
  const y = H - safe.b - 34;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  rr(cx - 120, y - 22, 240, 44, 12);
  ctx.fill();
  ctx.save();
  ctx.translate(cx - 104, y);
  drawWeaponShape(w.key, 1.1);
  ctx.restore();
  text(d.name, cx - 40, y - 8, 13, '#fff', 'left', 800, false);
  const res = w.res < 0 ? 'INF' : String(w.res);
  const low = w.mag <= Math.ceil(d.mag * 0.25);
  text(`${w.mag}`, cx + 54, y + 1, 22, low ? '#ff7a6a' : '#fff', 'right', 900, false);
  text(`/ ${res}`, cx + 58, y + 4, 12, '#bbb', 'left', 700, false);
  if (other) text(`${G.touch ? 'SWAP' : 'Q'}: ${WEAPONS[other.key].name}`, cx - 40, y + 10, 10, '#9fb3c4', 'left', 600, false);
  if (p.reloadT > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(cx - 120, y + 18, 240, 4);
    ctx.fillStyle = '#ffd25a';
    ctx.fillRect(cx - 120, y + 18, 240 * (1 - p.reloadT / p.reloadDur), 4);
    text('RELOADING', cx, y - 32, 12, '#ffd25a', 'center', 800);
  } else if (w.mag === 0 && w.res === 0) text('OUT OF AMMO', cx, y - 32, 12, '#ff7a6a', 'center', 800);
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
  if (p.alive && p.hp < 30) {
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
  let y = H * 0.3;
  for (const m of G.msgs) {
    const k = m.t / m.dur;
    ctx.globalAlpha = Math.min(1, m.t * 3);
    const sc = 1 + Math.max(0, k - 0.85) * 2;
    text(m.text, W / 2, y, m.size * sc, m.color, 'center', 900);
    y += m.size + 10;
  }
  ctx.globalAlpha = 1;
  if (G.pickPrompt && G.player.alive && !G.touch) {
    text(`E  pick up ${WEAPONS[G.pickPrompt.key].name}`, W / 2, H - view.safe.b - 92, 13, '#bfe9ff', 'center', 800);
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
  const sub = Number.isFinite(p.respawnT) ? `Respawning in ${Math.max(0, p.respawnT).toFixed(1)}` : G.mode === 'surv' ? 'No lives left' : '';
  text(sub, W / 2, H * 0.42 + 54, 14, '#ddd', 'center', 700);
}

function drawBoard() {
  if (!G.showBoard && G.state === 'play') return;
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

function drawTouch() {
  if (!G.touch) return;
  const btns = layoutButtons();
  for (const k of ['L', 'R']) {
    const st = sticks[k];
    const { W, H, safe } = view;
    const ox = st ? st.ox : k === 'L' ? safe.l + 130 : W - safe.r - 150;
    const oy = st ? st.oy : H - safe.b - 130;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ox, oy, STICK_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (k === 'R') {
      ctx.strokeStyle = 'rgba(255,90,70,0.35)';
      ctx.beginPath();
      ctx.arc(ox, oy, STICK_R * 0.55, 0, Math.PI * 2);
      ctx.stroke();
    }
    let kx = ox;
    let ky = oy;
    if (st) {
      const dx = st.x - st.ox;
      const dy = st.y - st.oy;
      const d = Math.hypot(dx, dy);
      const m = Math.min(d, STICK_R);
      if (d > 0) { kx = ox + (dx / d) * m; ky = oy + (dy / d) * m; }
    }
    ctx.fillStyle = st ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(kx, ky, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  const p = G.player;
  for (const b of btns) {
    if (b.show === false) continue;
    const down = isBtnDown(b.id);
    const disabled = b.id === 'nade' && !NADE_TYPES.some((t) => p.nades[t] > 0);
    ctx.fillStyle = down ? 'rgba(255,255,255,0.45)' : b.id === 'pick' ? 'rgba(60,140,220,0.7)' : 'rgba(0,0,0,0.38)';
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    if (b.wide) {
      rr(b.x - b.r * 2.4, b.y - b.r * 0.7, b.r * 4.8, b.r * 1.4, b.r * 0.7);
    } else {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();
    let label = b.label;
    if (b.id === 'pick' && G.pickPrompt) label = `PICK ${WEAPONS[G.pickPrompt.key].name.toUpperCase()}`;
    if (b.id === 'nade') label = NADES[p.nadeType].name.toUpperCase();
    if (b.id === 'zoom' && cam.zoom) label = 'UNZOOM';
    text(label, b.x, b.y, b.r > 35 ? 13 : 9.5, disabled ? '#888' : '#fff', 'center', 800, false);
  }
}

export function renderHUD() {
  if (!G.player) return;
  const hud = [];
  drawHurt();
  drawTopLeft(hud);
  drawTopCenter(hud);
  const fy = drawMinimap();
  drawFeed(fy);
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
