// Mine look for Scrap Canyon: layered sandstone, timbered tunnels with lanterns, plank
// floors with rail tracks, ladders in the shafts, and mine-cart clutter.
// Drawn once into terrain chunks.
import { rng } from './art.js';

const INK = '#2e2f2e';
const BANDS = ['#c9a072', '#b98b5e', '#c4996b', '#a97a52', '#bf9367', '#b08158'];

function rect(g, x, y, w, h, fill, line, lw = 1.5) {
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
  if (line) {
    g.strokeStyle = line;
    g.lineWidth = lw;
    g.strokeRect(x, y, w, h);
  }
}

// Sandstone strata in world space, so bands line up across chunks. Call inside a clip.
export function strata(g, x0, y0, x1, y1) {
  const top = Math.floor(y0 / 40) * 40 - 80;
  for (let k = Math.floor(top / 40); k * 40 < y1 + 80; k++) {
    const base = k * 40;
    const wav = (x) => base + 7 * Math.sin(x / 95 + k * 1.7) + 4 * Math.sin(x / 31 + k);
    g.fillStyle = BANDS[((k % BANDS.length) + BANDS.length) % BANDS.length];
    g.beginPath();
    g.moveTo(x0, wav(x0));
    for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, wav(x));
    g.lineTo(x1 + 20, base + 60);
    g.lineTo(x0, base + 60);
    g.closePath();
    g.fill();
    // dark seam on each band edge
    g.strokeStyle = 'rgba(90,55,30,0.35)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x0, wav(x0));
    for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, wav(x));
    g.stroke();
  }
  // grains and small pebbles
  const r = rng(Math.round(x0 * 3 + y0));
  for (let k = 0; k < ((x1 - x0) * (y1 - y0)) / 700; k++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,240,210,0.25)' : 'rgba(90,55,30,0.25)';
    g.fillRect(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 2, 2);
  }
}

// Inside a tunnel or shaft: dark earth wall, timber frames and lanterns in tunnels, a
// ladder and braces in shafts.
export function tunnel(g, s, r0, r1) {
  const [x0, y0, x1, y1] = s.bb;
  const a = Math.max(x0, r0);
  const b = Math.min(x1, r1);
  if (b <= a) return;
  const w = b - a;
  const h = y1 - y0;
  const wg = g.createLinearGradient(0, y0, 0, y1);
  wg.addColorStop(0, '#3e2f25');
  wg.addColorStop(1, '#55402f');
  g.fillStyle = wg;
  g.fillRect(a, y0, w, h);
  // faint back-wall strata
  g.strokeStyle = 'rgba(255,220,170,0.05)';
  g.lineWidth = 3;
  for (let y = Math.ceil(y0 / 22) * 22; y < y1; y += 22) {
    g.beginPath();
    g.moveTo(a, y);
    for (let x = a; x <= b; x += 30) g.lineTo(x, y + 3 * Math.sin(x / 40 + y));
    g.stroke();
  }
  // everything below is back-wall decoration you can fly through, so it stays faint and
  // has no ink outline: only solid rock gets the dark edge line
  g.save();
  g.globalAlpha = 0.42;
  if (h > w * 1.4) {
    // shaft: a ladder up one side (no braces across the shaft: they read as platforms)
    const lx = a + 12;
    g.strokeStyle = '#8a5a35';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(lx, y0);
    g.lineTo(lx, y1);
    g.moveTo(lx + 18, y0);
    g.lineTo(lx + 18, y1);
    g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    for (let y = y0 + 8; y < y1; y += 16) { g.moveTo(lx, y); g.lineTo(lx + 18, y); }
    g.stroke();
    g.restore();
    return;
  }
  // tunnel: timber frames with a lantern on every other beam
  let n = 0;
  for (let x = Math.ceil((a + 70) / 150) * 150; x < b - 40; x += 150, n++) {
    timber(g, x - 7, y0, 14, h);
    timber(g, x - 30, y0 + 2, 60, 12);
    if (n % 2 === 0) { g.globalAlpha = 1; lantern(g, x, y0 + 14); g.globalAlpha = 0.42; }
  }
  g.restore();
}
function timber(g, x, y, w, h) {
  const gr = g.createLinearGradient(x, 0, x + w, 0);
  gr.addColorStop(0, '#9a6a40');
  gr.addColorStop(1, '#74492b');
  g.fillStyle = gr;
  g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(46,30,20,0.4)';
  g.lineWidth = 1;
  g.beginPath();
  if (w > h) { g.moveTo(x + 4, y + h / 2); g.lineTo(x + w - 4, y + h / 2); } else { g.moveTo(x + w / 2, y + 4); g.lineTo(x + w / 2, y + h - 4); }
  g.stroke();
}
function lantern(g, x, y) {
  const lg = g.createRadialGradient(x, y + 12, 2, x, y + 12, 70);
  lg.addColorStop(0, 'rgba(255,190,100,0.5)');
  lg.addColorStop(1, 'rgba(255,190,100,0)');
  g.fillStyle = lg;
  g.fillRect(x - 70, y - 58, 140, 140);
  g.strokeStyle = INK;
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x, y + 4);
  g.stroke();
  rect(g, x - 5, y + 4, 10, 14, '#ffd27a', INK, 1.8);
  rect(g, x - 6, y + 2, 12, 3, '#3d3a36');
  rect(g, x - 6, y + 17, 12, 3, '#3d3a36');
}

// Tunnel floor: planks with a rail track along them.
export function floor(g, ax, ay, bx, by) {
  const y = Math.min(ay, by);
  rect(g, ax, y - 1, bx - ax, 8, '#8c5f3a');
  g.fillStyle = 'rgba(46,30,20,0.5)';
  for (let x = Math.ceil(ax / 26) * 26; x < bx; x += 26) g.fillRect(x, y, 1.5, 7);
  // rails: sleepers and a steel rail just above the boards
  g.fillStyle = '#5b3e27';
  for (let x = Math.ceil(ax / 16) * 16; x < bx - 4; x += 16) g.fillRect(x, y - 4, 8, 4);
  g.fillStyle = '#9aa2a4';
  g.fillRect(ax, y - 6, bx - ax, 2.5);
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(ax, y - 1);
  g.lineTo(bx, y - 1);
  g.stroke();
}

// Mine clutter: a cart on the rails, or a stack of crates.
export function mineProp(g, d) {
  g.save();
  g.translate(d.x, d.y);
  if (d.kind === 'cart') {
    g.fillStyle = INK;
    for (const wx of [-13, 13]) {
      g.beginPath();
      g.arc(wx, -6, 6, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#9aa2a4';
    for (const wx of [-13, 13]) {
      g.beginPath();
      g.arc(wx, -6, 2.5, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#7d6a5a';
    g.beginPath();
    g.moveTo(-24, -32);
    g.lineTo(24, -32);
    g.lineTo(19, -10);
    g.lineTo(-19, -10);
    g.closePath();
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 2.5;
    g.stroke();
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(-21, -24, 42, 3);
    // ore heaped on top
    g.fillStyle = '#6b6560';
    g.beginPath();
    g.moveTo(-20, -32);
    g.quadraticCurveTo(-6, -46, 6, -38);
    g.quadraticCurveTo(14, -44, 20, -32);
    g.closePath();
    g.fill();
    g.stroke();
  } else {
    rect(g, -22, -24, 24, 24, '#b88a55', INK, 2);
    rect(g, 2, -18, 18, 18, '#a67a48', INK, 2);
    rect(g, -16, -40, 16, 16, '#c09462', INK, 2);
    g.strokeStyle = 'rgba(46,47,46,0.55)';
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(-22, -24);
    g.lineTo(2, 0);
    g.moveTo(2, -24);
    g.lineTo(-22, 0);
    g.stroke();
  }
  g.restore();
}
