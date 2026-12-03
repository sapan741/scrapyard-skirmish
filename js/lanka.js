// Sone ki Lanka (Golden Citadel) look:
// burnished gold masonry, dark carved basalt trim, ornate palace archways,
// crimson royal banners, golden kalash spires, and flaming bronze braziers.
import { rng } from './art.js';

const INK = '#2e2f2e';
const GOLD = ['#f5cc5c', '#d89d2c', '#9e6516'];

function rect(g, x, y, w, h, fill, line, lw = 1.5) {
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
  if (line) {
    g.strokeStyle = line;
    g.lineWidth = lw;
    g.strokeRect(x, y, w, h);
  }
}

// Golden fortress ashlar masonry with gleaming trim bands and carved reliefs.
export function wall(g, s) {
  const [x0, y0, x1, y1] = s.bb;
  const w = x1 - x0;
  const h = y1 - y0;
  const r = rng(s.seed * 19 + 3);
  const grad = g.createLinearGradient(0, y0, 0, y1);
  grad.addColorStop(0, GOLD[0]);
  grad.addColorStop(0.5, GOLD[1]);
  grad.addColorStop(1, GOLD[2]);
  g.fillStyle = grad;
  g.fillRect(x0, y0, w, h);

  // Golden block courses
  g.fillStyle = 'rgba(92,46,8,0.24)';
  for (let y = y0 + 24, row = 0; y < y1; y += 24, row++) {
    g.fillRect(x0, y, w, 1.6);
    for (let x = x0 + (row % 2 ? 24 : 0); x < x1; x += 48) g.fillRect(x, y - 24, 1.6, 24);
  }
  for (let k = 0; k < (w * h) / 2200; k++) {
    const bx = x0 + Math.floor(r() * (w / 48)) * 48 + 2;
    const by = y0 + Math.floor(r() * (h / 24)) * 24 + 2;
    g.fillStyle = r() < 0.5 ? 'rgba(255,248,200,0.22)' : 'rgba(84,42,6,0.14)';
    g.fillRect(bx, by, 44, 20);
  }

  // Ornate crimson-and-gold relief band near the top
  if (h > 52) {
    rect(g, x0, y0 + 12, w, 10, '#8d2a24', '#4d1814', 1.2);
    g.fillStyle = '#ffe17a';
    for (let x = x0 + 10; x < x1 - 10; x += 20) g.fillRect(x, y0 + 14.5, 9, 5);
  }

  // Specular golden edge highlights
  g.fillStyle = 'rgba(255,248,205,0.28)';
  g.fillRect(x0, y0, 6, h);
  g.fillStyle = 'rgba(40,18,4,0.22)';
  g.fillRect(x1 - 8, y0, 8, h);
}

// Palace interior chamber inside golden walls: dark maroon stone, gilded pillars,
// cusped archway ceiling and hanging golden bells.
export function interior(g, s, r0, r1) {
  const [, y0, , y1] = s.bb;
  const w = r1 - r0;
  const bg = g.createLinearGradient(0, y0, 0, y1);
  bg.addColorStop(0, '#3a1a22');
  bg.addColorStop(0.55, '#52252e');
  bg.addColorStop(1, '#683238');
  g.fillStyle = bg;
  g.fillRect(r0, y0, w, y1 - y0);

  // Gilded pillars framing doorways
  for (const px of [r0 + 16, r1 - 30]) {
    rect(g, px, y0, 14, y1 - y0, '#c88e28', '#3c2208', 1.4);
    rect(g, px + 3, y0, 4, y1 - y0, 'rgba(255,242,175,0.35)');
    rect(g, px - 3, y0 + 4, 20, 10, '#e5b242', '#3c2208', 1.2);
  }

  // Cusped royal archway silhouette
  g.fillStyle = '#2a1218';
  g.beginPath();
  g.moveTo(r0, y0);
  g.lineTo(r1, y0);
  g.lineTo(r1, y0 + 34);
  g.quadraticCurveTo((r0 + r1) / 2, y0 + 4, r0, y0 + 34);
  g.closePath();
  g.fill();

  // Warm ambient palace sconce glow along back wall
  for (let gx = r0 + 90; gx < r1 - 70; gx += 160) {
    const sg = g.createRadialGradient(gx, (y0 + y1) * 0.48, 4, gx, (y0 + y1) * 0.48, 68);
    sg.addColorStop(0, 'rgba(255,190,85,0.22)');
    sg.addColorStop(1, 'rgba(255,140,40,0)');
    g.fillStyle = sg;
    g.fillRect(gx - 68, y0, 136, y1 - y0);
  }

  // Hanging golden bell
  const bx = (r0 + r1) / 2;
  g.strokeStyle = '#ffd662';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(bx, y0 + 10);
  g.lineTo(bx, y0 + 26);
  g.stroke();
  g.fillStyle = '#ffcf4d';
  g.beginPath();
  g.moveTo(bx - 8, y0 + 37);
  g.quadraticCurveTo(bx, y0 + 23, bx + 8, y0 + 37);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 1.4;
  g.stroke();

  const ao = g.createLinearGradient(0, y0, 0, y0 + 36);
  ao.addColorStop(0, 'rgba(14,4,8,0.55)');
  ao.addColorStop(1, 'rgba(14,4,8,0)');
  g.fillStyle = ao;
  g.fillRect(r0, y0, w, 36);
}

// Golden battlement parapet cap along the top of fortress walls.
export function cap(g, x0, x1, top) {
  rect(g, x0 - 4, top - 2, x1 - x0 + 8, 11, '#f8d268', INK, 2.8);
  g.fillStyle = 'rgba(255,252,220,0.55)';
  g.fillRect(x0 - 2, top, x1 - x0 + 4, 2.5);
  g.fillStyle = '#a22c24';
  for (let x = x0 + 14; x < x1 - 14; x += 32) g.fillRect(x, top + 3, 12, 4);
}

export function floor(g, ax, ay, bx, by) {
  const x0 = Math.min(ax, bx);
  const w = Math.abs(bx - ax);
  const y = Math.min(ay, by);
  rect(g, x0, y - 3, w, 9, '#d89d2c', INK, 2);
}

// Static golden fortress props: gilded kalash spire or royal crimson banner.
export function prop(g, d) {
  g.save();
  g.translate(d.x, d.y);
  g.strokeStyle = INK;
  g.lineWidth = 2.2;
  g.lineJoin = 'round';
  if (d.kind === 'kalash_spire') {
    rect(g, -12, -10, 24, 10, '#d89d2c', INK, 2);
    g.fillStyle = '#f8d268';
    g.beginPath();
    g.moveTo(-10, -10);
    g.lineTo(0, -48);
    g.lineTo(10, -10);
    g.closePath();
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(0, -54, 5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  } else if (d.kind === 'banner') {
    rect(g, -2, -54, 4, 54, '#e5b242', INK, 1.6);
    g.fillStyle = '#b42b26';
    g.beginPath();
    g.moveTo(2, -52);
    g.lineTo(24, -44);
    g.lineTo(18, -36);
    g.lineTo(24, -28);
    g.lineTo(2, -26);
    g.closePath();
    g.fill();
    g.stroke();
  }
  g.restore();
}

// Animated flaming golden brazier drawn dynamically each frame.
export function drawBrazier(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  const gl = ctx.createRadialGradient(0, -18, 2, 0, -18, 42);
  gl.addColorStop(0, 'rgba(255,190,70,0.45)');
  gl.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = gl;
  ctx.fillRect(-42, -60, 84, 68);

  // Bronze/gold tripod bowl
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.fillStyle = '#c88e28';
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(-5, -10);
  ctx.lineTo(5, -10);
  ctx.lineTo(8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f5cc5c';
  ctx.beginPath();
  ctx.moveTo(-11, -15);
  ctx.lineTo(11, -15);
  ctx.lineTo(7, -8);
  ctx.lineTo(-7, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Flickering flame tongues
  const sw = Math.sin(t * 9 + x) * 1.6;
  ctx.fillStyle = '#ff7b24';
  ctx.beginPath();
  ctx.moveTo(-7, -15);
  ctx.quadraticCurveTo(-4 + sw, -30, sw * 0.6, -34 + Math.sin(t * 13 + x) * 2);
  ctx.quadraticCurveTo(4 + sw, -29, 7, -15);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffe56e';
  ctx.beginPath();
  ctx.ellipse(sw * 0.3, -21, 3.6, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
