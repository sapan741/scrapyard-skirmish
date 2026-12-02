// City look for the Rooftops map: brick and concrete facades with windows, roof
// cornices, furnished rooms, a sidewalk and street, a concrete helipad and rooftop props.
// Everything here is drawn once into terrain chunks, so detail costs nothing per frame.
import { rng } from './art.js';

const INK = '#2e2f2e';

// facade materials, picked per building
const FACADES = [
  { kind: 'brick', base: '#a65f47', dark: '#8a4a36', light: '#bd7860' },
  { kind: 'concrete', base: '#b9b1a3', dark: '#9d9586', light: '#cfc8bb' },
  { kind: 'plaster', base: '#8fa6ab', dark: '#768d92', light: '#a9bec2' },
  { kind: 'brick', base: '#8d5a4a', dark: '#73473a', light: '#a77060' },
];

function rect(g, x, y, w, h, fill, line, lw = 1.5) {
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
  if (line) {
    g.strokeStyle = line;
    g.lineWidth = lw;
    g.strokeRect(x, y, w, h);
  }
}

// Building wall: material, floor bands, a window grid (skipping rooms), edge shading.
// solid(x, y) tells whether a point is still wall (rooms are carved out of it).
export function facade(g, s, solid, streetY) {
  const [x0, y0, x1] = s.bb;
  const y1 = streetY;
  const w = x1 - x0;
  const r = rng(s.seed * 7 + 3);
  const M = FACADES[s.seed % FACADES.length];
  g.fillStyle = M.base;
  g.fillRect(x0, y0, w, y1 - y0 + 40);
  // material texture
  if (M.kind === 'brick') {
    g.fillStyle = M.dark;
    for (let y = y0 + 14, row = 0; y < y1; y += 9, row++) {
      g.fillRect(x0, y, w, 1.4);
      for (let x = x0 + (row % 2 ? 11 : 0); x < x1; x += 22) g.fillRect(x, y - 7.6, 1.4, 7.6);
    }
    // a few lighter and darker bricks break up the pattern
    for (let k = 0; k < (w * (y1 - y0)) / 900; k++) {
      const bx = x0 + Math.floor(r() * (w / 22)) * 22 + 1;
      const by = y0 + 14 + Math.floor(r() * ((y1 - y0) / 9)) * 9 - 7;
      g.fillStyle = r() < 0.5 ? M.light : M.dark;
      g.fillRect(bx, by, 20, 6.5);
    }
  } else if (M.kind === 'concrete') {
    g.fillStyle = 'rgba(0,0,0,0.1)';
    for (let y = y0 + 60; y < y1; y += 60) g.fillRect(x0, y, w, 1.5);
    for (let x = x0 + 70; x < x1 - 10; x += 70) g.fillRect(x, y0 + 12, 1.5, y1 - y0);
    // rain streaks below the cornice
    g.fillStyle = 'rgba(40,40,40,0.08)';
    for (let k = 0; k < w / 30; k++) g.fillRect(x0 + r() * w, y0 + 12, 3 + r() * 4, 30 + r() * 90);
  } else {
    g.fillStyle = 'rgba(255,255,255,0.1)';
    for (let y = y0 + 64; y < y1; y += 64) g.fillRect(x0, y, w, 3);
    g.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = y0 + 67; y < y1; y += 64) g.fillRect(x0, y, w, 2);
  }
  // windows
  const ww = 24;
  const wh = 32;
  const step = 54;
  const cols = Math.max(1, Math.floor((w - 40 + (step - ww)) / step));
  const startX = x0 + (w - (cols * step - (step - ww))) / 2;
  for (let y = y0 + 34; y + wh < y1 - 26; y += 66) {
    for (let c = 0; c < cols; c++) {
      const x = startX + c * step;
      // only on solid wall: never across a room or a doorway
      if (![[x - 4, y - 4], [x + ww + 4, y - 4], [x - 4, y + wh + 8], [x + ww + 4, y + wh + 8], [x + ww / 2, y + wh / 2]].every(([px, py]) => solid(px, py))) continue;
      windowAt(g, x, y, ww, wh, r);
    }
  }
  // edge light and shade give the block volume
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.fillRect(x0, y0, 6, y1 - y0);
  g.fillStyle = 'rgba(0,0,0,0.16)';
  g.fillRect(x1 - 10, y0, 10, y1 - y0);
  // grime where the wall meets the street
  const ao = g.createLinearGradient(0, y1 - 46, 0, y1);
  ao.addColorStop(0, 'rgba(20,18,16,0)');
  ao.addColorStop(1, 'rgba(20,18,16,0.35)');
  g.fillStyle = ao;
  g.fillRect(x0, y1 - 46, w, 46);
}

function windowAt(g, x, y, w, h, r) {
  const lit = r() < 0.24;
  // stone sill and lintel
  rect(g, x - 3, y - 4, w + 6, 4, '#d8d2c6', INK, 1.2);
  rect(g, x - 3, y + h, w + 6, 4, '#d8d2c6', INK, 1.2);
  const gl = g.createLinearGradient(x, y, x + w, y + h);
  if (lit) {
    gl.addColorStop(0, '#ffe3a1');
    gl.addColorStop(1, '#f2ab52');
  } else {
    gl.addColorStop(0, '#5b7f91');
    gl.addColorStop(1, '#2c4655');
  }
  rect(g, x, y, w, h, gl, INK, 1.6);
  // reflection on dark glass, a curtain edge on lit ones
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  if (!lit) {
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.beginPath();
    g.moveTo(x + w * 0.15, y + h);
    g.lineTo(x + w * 0.55, y);
    g.lineTo(x + w * 0.8, y);
    g.lineTo(x + w * 0.4, y + h);
    g.closePath();
    g.fill();
  } else if (r() < 0.6) {
    g.fillStyle = 'rgba(180,90,60,0.5)';
    g.fillRect(x, y, w * 0.28, h);
  }
  g.restore();
  // frame cross
  g.strokeStyle = 'rgba(46,47,46,0.85)';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(x + w / 2, y);
  g.lineTo(x + w / 2, y + h);
  g.moveTo(x, y + h * 0.42);
  g.lineTo(x + w, y + h * 0.42);
  g.stroke();
  // the odd air conditioner under the sill
  if (r() < 0.14) {
    rect(g, x + 3, y + h + 6, 18, 11, '#cfd3d4', INK, 1.4);
    g.fillStyle = 'rgba(46,47,46,0.5)';
    for (let k = 0; k < 4; k++) g.fillRect(x + 5 + k * 4, y + h + 9, 2, 6);
  }
}

// Roof cornice: a pale concrete cap that overhangs the wall, with a shadow under it.
export function cornice(g, x0, x1, top) {
  const sh = g.createLinearGradient(0, top + 10, 0, top + 22);
  sh.addColorStop(0, 'rgba(0,0,0,0.32)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sh;
  g.fillRect(x0, top + 10, x1 - x0, 12);
  rect(g, x0 - 5, top - 2, x1 - x0 + 10, 12, '#dcd6cb', INK, 3);
  g.fillStyle = 'rgba(255,255,255,0.6)';
  g.fillRect(x0 - 3, top, x1 - x0 + 6, 2);
  g.fillStyle = 'rgba(0,0,0,0.12)';
  g.fillRect(x0 - 3, top + 6, x1 - x0 + 6, 3);
}

// Street: a sidewalk with a curb on top of dark asphalt.
export function street(g, s, top) {
  const [x0, , x1, y1] = s.bb;
  g.fillStyle = '#45484d';
  g.fillRect(x0, top, x1 - x0, y1 - top);
  g.fillStyle = 'rgba(255,255,255,0.05)';
  const r = rng(77);
  for (let k = 0; k < (x1 - x0) / 14; k++) g.fillRect(x0 + r() * (x1 - x0), top + 18 + r() * (y1 - top), 2, 2);
}
export function sidewalk(g, ax, ay, bx, by) {
  g.fillStyle = '#cbc6bc';
  g.beginPath();
  g.moveTo(ax, ay - 1);
  g.lineTo(bx, by - 1);
  g.lineTo(bx, by + 12);
  g.lineTo(ax, ay + 12);
  g.closePath();
  g.fill();
  g.fillStyle = '#9d988e';
  g.beginPath();
  g.moveTo(ax, ay + 12);
  g.lineTo(bx, by + 12);
  g.lineTo(bx, by + 17);
  g.lineTo(ax, ay + 17);
  g.closePath();
  g.fill();
  // paving joints
  g.fillStyle = 'rgba(46,47,46,0.35)';
  for (let x = Math.ceil(ax / 36) * 36; x < bx; x += 36) {
    const t = (x - ax) / Math.max(1, bx - ax);
    g.fillRect(x, ay + (by - ay) * t, 1.5, 12);
  }
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(ax, ay - 1);
  g.lineTo(bx, by - 1);
  g.stroke();
}

// Inside a room: warm wallpaper, a skirting board, a hanging lamp and a picture.
export function interior(g, s, r0, r1) {
  const [x0, y0, x1, y1] = s.bb;
  const a = Math.max(x0, r0);
  const b = Math.min(x1, r1);
  if (b <= a) return;
  const wg = g.createLinearGradient(0, y0, 0, y1);
  wg.addColorStop(0, '#4a3b35');
  wg.addColorStop(1, '#5e4b42');
  g.fillStyle = wg;
  g.fillRect(a, y0, b - a, y1 - y0);
  g.fillStyle = 'rgba(255,230,200,0.05)';
  for (let x = a + 6; x < b; x += 16) g.fillRect(x, y0, 5, y1 - y0);
  // skirting board along the floor
  rect(g, a, y1 - 9, b - a, 9, '#3a2a22');
  // lamp glow, cable and shade over the middle of the room
  const cx = (a + b) / 2;
  const lg = g.createRadialGradient(cx, y0 + 22, 4, cx, y0 + 30, (y1 - y0) * 1.1);
  lg.addColorStop(0, 'rgba(255,214,150,0.55)');
  lg.addColorStop(1, 'rgba(255,214,150,0)');
  g.fillStyle = lg;
  g.fillRect(a, y0, b - a, y1 - y0);
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(cx, y0);
  g.lineTo(cx, y0 + 12);
  g.stroke();
  g.fillStyle = '#2f3a3d';
  g.beginPath();
  g.moveTo(cx - 9, y0 + 20);
  g.lineTo(cx - 4, y0 + 12);
  g.lineTo(cx + 4, y0 + 12);
  g.lineTo(cx + 9, y0 + 20);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#ffe7b0';
  g.fillRect(cx - 4, y0 + 20, 8, 3);
  // a framed picture on each side of the lamp when there is room
  const r = rng(Math.round(a));
  for (const px of [a + (cx - a) * 0.45, cx + (b - cx) * 0.55]) {
    if (b - a < 160) break;
    const pw = 26;
    const ph = 20;
    rect(g, px - pw / 2, y0 + 26, pw, ph, '#6b4a2f', INK, 1.6);
    g.fillStyle = ['#7aa6a0', '#c98b62', '#8b9ac7'][(r() * 3) | 0];
    g.fillRect(px - pw / 2 + 4, y0 + 30, pw - 8, ph - 8);
  }
}
// Wooden floor trim inside rooms.
export function woodFloor(g, ax, ay, bx, by) {
  g.fillStyle = '#9a6a45';
  g.beginPath();
  g.moveTo(ax, ay - 1);
  g.lineTo(bx, by - 1);
  g.lineTo(bx, by + 7);
  g.lineTo(ax, ay + 7);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(46,30,20,0.55)';
  for (let x = Math.ceil(ax / 30) * 30; x < bx; x += 30) g.fillRect(x, Math.min(ay, by), 1.5, 7);
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(ax, ay - 1);
  g.lineTo(bx, by - 1);
  g.stroke();
}

// Helipad slab: concrete with broken edges underneath and rebar poking out.
export function slab(g, s) {
  const [x0, y0, x1, y1] = s.bb;
  const r = rng(s.seed);
  g.fillStyle = '#aaa49a';
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.fillStyle = 'rgba(0,0,0,0.1)';
  for (let x = x0 + 60; x < x1; x += 60) g.fillRect(x, y0, 1.5, y1 - y0);
  for (let k = 0; k < 14; k++) {
    // cracks
    let cx = x0 + r() * (x1 - x0);
    let cy = y0 + 20 + r() * (y1 - y0 - 20);
    g.strokeStyle = 'rgba(46,47,46,0.35)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(cx, cy);
    for (let j = 0; j < 3; j++) { cx += (r() - 0.5) * 18; cy += 4 + r() * 8; g.lineTo(cx, cy); }
    g.stroke();
  }
  const sh = g.createLinearGradient(0, y0, 0, y1);
  sh.addColorStop(0, 'rgba(255,255,255,0.08)');
  sh.addColorStop(1, 'rgba(0,0,0,0.28)');
  g.fillStyle = sh;
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
}
export function rebar(g, x, y, r) {
  g.strokeStyle = '#7a4f35';
  g.lineWidth = 2.4;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x, y - 4);
  g.lineTo(x + (r() - 0.5) * 14, y + 10 + r() * 12);
  g.stroke();
}
// Helipad top: painted edge stripes and a lamp at each end.
export function helipadTop(g, x0, x1, top) {
  rect(g, x0 - 2, top - 2, x1 - x0 + 4, 9, '#c9c4ba', INK, 3);
  for (let x = x0 + 4; x < x0 + 40; x += 12) rect(g, x, top, 6, 5, '#f2c230');
  for (let x = x1 - 40; x < x1 - 6; x += 12) rect(g, x, top, 6, 5, '#f2c230');
  const mid = (x0 + x1) / 2;
  rect(g, mid - 40, top, 80, 5, '#ffffff');
  for (const lx of [x0 + 2, x1 - 2]) {
    const lg = g.createRadialGradient(lx, top - 6, 1, lx, top - 6, 16);
    lg.addColorStop(0, 'rgba(255,80,60,0.7)');
    lg.addColorStop(1, 'rgba(255,80,60,0)');
    g.fillStyle = lg;
    g.fillRect(lx - 16, top - 22, 32, 32);
    rect(g, lx - 3, top - 9, 6, 7, '#ff5a45', INK, 1.4);
  }
}

// Rooftop clutter, standing on the roof line.
export function roofProp(g, d) {
  g.save();
  g.translate(d.x, d.y);
  g.lineJoin = 'round';
  if (d.kind === 'ac') {
    rect(g, -16, -20, 32, 20, '#cfd3d4', INK, 2.2);
    g.fillStyle = 'rgba(46,47,46,0.55)';
    g.beginPath();
    g.arc(-4, -10, 6.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#9ea4a6';
    for (let k = 0; k < 3; k++) g.fillRect(6, -16 + k * 5, 7, 2);
  } else if (d.kind === 'tank') {
    // water tank on legs
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-14, 0);
    g.lineTo(-11, -24);
    g.moveTo(14, 0);
    g.lineTo(11, -24);
    g.moveTo(-12, -10);
    g.lineTo(12, -18);
    g.stroke();
    const tg = g.createLinearGradient(-18, 0, 18, 0);
    tg.addColorStop(0, '#6b4a33');
    tg.addColorStop(0.45, '#9b6d4a');
    tg.addColorStop(1, '#5a3d2a');
    g.fillStyle = tg;
    g.beginPath();
    g.moveTo(-18, -24);
    g.lineTo(-18, -56);
    g.lineTo(0, -66);
    g.lineTo(18, -56);
    g.lineTo(18, -24);
    g.closePath();
    g.fill();
    g.stroke();
    g.strokeStyle = 'rgba(46,47,46,0.6)';
    g.lineWidth = 1.5;
    for (const yy of [-32, -44]) { g.beginPath(); g.moveTo(-18, yy); g.lineTo(18, yy); g.stroke(); }
  } else if (d.kind === 'antenna') {
    g.strokeStyle = INK;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -64);
    for (const [yy, ww] of [[-50, 14], [-38, 20], [-26, 26]]) { g.moveTo(-ww / 2, yy); g.lineTo(ww / 2, yy); }
    g.stroke();
    g.fillStyle = '#ff5a45';
    g.beginPath();
    g.arc(0, -66, 3, 0, Math.PI * 2);
    g.fill();
  } else {
    // vent pipe with a cap
    rect(g, -5, -22, 10, 22, '#9ea4a6', INK, 2);
    rect(g, -9, -28, 18, 6, '#7e8486', INK, 2);
  }
  g.restore();
}
