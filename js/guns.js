// Realistic weapon sprites. Each gun is drawn once at high resolution with
// layered materials (gunmetal, polymer, wood, olive drab), then scaled down.
// Coordinates are in gun units: grip at the origin, muzzle toward +x, y down.
import { WEAPONS } from './config.js';

const RES = 8; // pixels per gun unit in the cached sprite
const PAD_L = 22;
const PAD_R = 8;
const PAD_T = 14;
const PAD_B = 16;
const cache = new Map();

let makeCanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
export function setGunCanvasFactory(f) { makeCanvas = f; }

// ---------- materials ----------
const OUT = 'rgba(8,10,12,0.9)';

function poly(g, pts) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
}

function rrect(g, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + k, y);
  g.arcTo(x + w, y, x + w, y + h, k);
  g.arcTo(x + w, y + h, x, y + h, k);
  g.arcTo(x, y + h, x, y, k);
  g.arcTo(x, y, x + w, y, k);
  g.closePath();
}

// Vertical gradient that reads as a lit cylinder or bevelled block.
function shade(g, y0, y1, top, mid, bottom, hl = 0.28) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, top);
  gr.addColorStop(hl, mid);
  gr.addColorStop(0.62, mid);
  gr.addColorStop(1, bottom);
  return gr;
}

const MAT = {
  steel: (g, y0, y1) => shade(g, y0, y1, '#9aa3ad', '#4a5058', '#1c2025'),
  blued: (g, y0, y1) => shade(g, y0, y1, '#6d7680', '#2c3138', '#121518'),
  polymer: (g, y0, y1) => shade(g, y0, y1, '#4a4e54', '#25282c', '#0f1113', 0.2),
  olive: (g, y0, y1) => shade(g, y0, y1, '#8d9668', '#565e3c', '#2c3220'),
  tan: (g, y0, y1) => shade(g, y0, y1, '#c8b48a', '#8e7a52', '#4e4128'),
  wood: (g, y0, y1) => shade(g, y0, y1, '#b07a47', '#7a4a26', '#3e2412'),
  red: (g, y0, y1) => shade(g, y0, y1, '#f07a62', '#b8321f', '#5a160c'),
  white: (g, y0, y1) => shade(g, y0, y1, '#ffffff', '#cfd6dd', '#7d8892'),
  bright: (g, y0, y1) => shade(g, y0, y1, '#e6ebf0', '#9aa4ae', '#4a525b'),
};

function fillPart(g, pathFn, mat, y0, y1, lw = 0.35) {
  pathFn();
  g.fillStyle = MAT[mat](g, y0, y1);
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = lw;
  g.lineJoin = 'round';
  g.stroke();
}

const box = (g, x, y, w, h, mat, r = 0.4) => fillPart(g, () => rrect(g, x, y, w, h, r), mat, y, y + h);
const shape = (g, pts, mat) => {
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const [, y] of pts) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  fillPart(g, () => poly(g, pts), mat, y0, y1);
};

function specular(g, x, y, w, a = 0.5, h = 0.35) {
  const gr = g.createLinearGradient(x, 0, x + w, 0);
  gr.addColorStop(0, 'rgba(255,255,255,0)');
  gr.addColorStop(0.3, `rgba(255,255,255,${a})`);
  gr.addColorStop(0.75, `rgba(255,255,255,${a * 0.6})`);
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(x, y, w, h);
}

function line(g, x0, y0, x1, y1, col = 'rgba(0,0,0,0.55)', w = 0.25) {
  g.strokeStyle = col;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.stroke();
}

function pin(g, x, y, r = 0.45) {
  const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
  gr.addColorStop(0, '#d9dee3');
  gr.addColorStop(1, '#3a4047');
  g.fillStyle = gr;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

function stipple(g, pathFn, x, y, w, h, seed = 1) {
  g.save();
  pathFn();
  g.clip();
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < w * h * 3; i++) {
    g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.35)';
    g.fillRect(x + rnd() * w, y + rnd() * h, 0.22, 0.22);
  }
  g.restore();
}

function railTop(g, x, y, w) {
  box(g, x, y, w, 1.1, 'blued', 0.15);
  for (let k = x + 0.6; k < x + w - 0.4; k += 1.3) {
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillRect(k, y + 0.05, 0.55, 0.55);
  }
}

function glint(g, x, y, r = 0.9) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, 'rgba(255,255,255,0.95)');
  gr.addColorStop(0.4, 'rgba(160,220,255,0.6)');
  gr.addColorStop(1, 'rgba(120,200,255,0)');
  g.fillStyle = gr;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

function grip(g, x, top, angleBack = 1.6, len = 8.5, w = 3.8, mat = 'polymer') {
  const pts = [[x, top], [x + w, top], [x + w - angleBack, top + len], [x - angleBack - 0.4, top + len]];
  shape(g, pts, mat);
  stipple(g, () => poly(g, pts), x - angleBack - 1, top, w + 2, len, 7);
}

function triggerGuard(g, x0, x1, y, depth = 2.6) {
  g.strokeStyle = '#15181c';
  g.lineWidth = 0.7;
  g.beginPath();
  g.moveTo(x0, y);
  g.quadraticCurveTo(x0 - 0.2, y + depth, (x0 + x1) / 2, y + depth);
  g.lineTo(x1, y + depth * 0.7);
  g.lineTo(x1, y);
  g.stroke();
  // trigger
  g.strokeStyle = '#2a2f35';
  g.lineWidth = 0.55;
  g.beginPath();
  g.moveTo((x0 + x1) / 2 + 0.6, y);
  g.quadraticCurveTo((x0 + x1) / 2 + 0.1, y + 1.2, (x0 + x1) / 2 + 0.8, y + 1.8);
  g.stroke();
}

// ---------- weapons ----------
const DRAW = {
  pistol(g) {
    box(g, -2.6, -1.2, 14.2, 2.4, 'polymer', 0.4); // frame + dust cover
    railTop(g, 6.5, 0.9, 4.5);
    grip(g, -1.4, 1.1, 1.7, 8.6, 4.2);
    triggerGuard(g, 3, 7.6, 1.1, 2.6);
    shape(g, [[-4, -4.6], [13.6, -4.6], [14.2, -4], [14.2, -1.1], [-4, -1.1]], 'steel'); // slide
    specular(g, -3.5, -4.4, 17, 0.55);
    for (let i = 0; i < 6; i++) line(g, -3.4 + i * 0.55, -4.2, -3.6 + i * 0.55, -1.6, 'rgba(0,0,0,0.6)', 0.22); // serrations
    box(g, 4.2, -4.6, 4.2, 1.3, 'blued', 0.15); // ejection port
    g.fillStyle = '#c9a24a';
    g.fillRect(4.7, -4.2, 2.6, 0.7); // chamber brass
    box(g, -3.7, -5.4, 1.2, 0.8, 'blued', 0.1); // rear sight
    box(g, 12.6, -5.3, 0.8, 0.7, 'blued', 0.1); // front sight
    g.fillStyle = '#0a0b0c';
    g.beginPath();
    g.arc(14.2, -2.6, 0.6, 0, Math.PI * 2);
    g.fill();
    pin(g, 1.2, -0.2, 0.35);
    pin(g, 9, -0.2, 0.35);
  },

  smg(g) {
    // folding wire stock
    g.strokeStyle = '#2a2f35';
    g.lineWidth = 0.75;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-2, -2.6); g.lineTo(-11, -2.4);
    g.moveTo(-2, 1.3); g.lineTo(-10.6, 1.6);
    g.stroke();
    box(g, -12.2, -3.4, 1.6, 6, 'polymer', 0.5); // butt pad
    shape(g, [[5, 2], [8.6, 2], [9.4, 13], [5.8, 13]], 'blued'); // magazine
    for (let k = 4; k < 12; k += 1.6) line(g, 5.4 + k * 0.07, 2 + k, 8.9 + k * 0.07, 2 + k, 'rgba(255,255,255,0.08)', 0.2);
    grip(g, -1.4, 2, 1.4, 7.8, 3.6);
    triggerGuard(g, 2.6, 4.8, 2.1, 2.2);
    box(g, -2.2, -4, 16.6, 6.2, 'blued', 0.7); // receiver
    specular(g, -1.6, -3.8, 15, 0.4);
    line(g, -2, -0.6, 14, -0.6, 'rgba(0,0,0,0.5)', 0.25);
    box(g, 14, -2.8, 6.6, 3.4, 'steel', 0.6); // shroud
    for (let k = 0; k < 3; k++) {
      g.fillStyle = '#0c0e10';
      rrect(g, 14.8 + k * 1.9, -2, 1.1, 1.7, 0.4);
      g.fill();
    }
    box(g, 20.4, -2.2, 1.8, 2.2, 'blued', 0.3);
    railTop(g, -1.4, -5.2, 13.4);
    box(g, 2.6, -8.6, 5.2, 3.4, 'polymer', 0.7); // red dot
    g.fillStyle = 'rgba(120,200,255,0.55)';
    g.fillRect(7.3, -8, 0.5, 2.2);
    g.fillStyle = '#ff3b2f';
    g.beginPath();
    g.arc(5.2, -6.9, 0.35, 0, Math.PI * 2);
    g.fill();
    box(g, 10.2, -4.8, 1.6, 0.8, 'steel', 0.2); // charging handle
    pin(g, 1, -1.8, 0.35);
    pin(g, 11.5, -1.8, 0.35);
  },

  assault(g) {
    // buffer tube + adjustable stock
    box(g, -9, -2.6, 8, 2.4, 'blued', 1.1);
    shape(g, [[-8.6, -3.4], [-15.6, -3], [-16.4, 5], [-11.2, 5.4], [-9.4, 1.8], [-8.6, 1.2]], 'polymer');
    stipple(g, () => poly(g, [[-15, -2.4], [-10, -2.6], [-10, 1], [-15.5, 4]]), -16, -3, 7, 8, 3);
    box(g, -16.6, -3.6, 1.2, 9.2, 'polymer', 0.4); // butt pad
    shape(g, [[6, 2.6], [10.4, 2.6], [12.6, 13.6], [8.6, 14.4]], 'polymer'); // curved magazine
    for (let k = 1; k < 10; k += 1.8) line(g, 6.3 + k * 0.22, 2.6 + k, 10.6 + k * 0.22, 2.6 + k, 'rgba(255,255,255,0.1)', 0.2);
    grip(g, -1.2, 2.6, 1.8, 8.4, 3.6);
    triggerGuard(g, 2.6, 5.6, 2.6, 2.3);
    shape(g, [[-1.6, -0.8], [12.6, -0.8], [12.6, 2.8], [8, 2.8], [6, 3.2], [-1.6, 3.2]], 'blued'); // lower receiver
    box(g, -2.2, -4.2, 15.6, 3.6, 'blued', 0.4); // upper receiver
    specular(g, -1.6, -4, 14.6, 0.45);
    box(g, 3.8, -3.4, 4.6, 1.5, 'polymer', 0.2); // ejection port cover
    pin(g, 9.8, -2.4, 0.75); // forward assist
    railTop(g, -1.8, -5.3, 27.8);
    box(g, 13.2, -4.2, 13, 5.8, 'polymer', 0.6); // handguard
    for (let k = 0; k < 4; k++) {
      g.fillStyle = '#08090a';
      rrect(g, 14.4 + k * 2.9, -2.8, 2, 0.9, 0.4);
      g.fill();
      rrect(g, 14.4 + k * 2.9, -0.6, 2, 0.9, 0.4);
      g.fill();
    }
    box(g, 26.2, -2.3, 4.4, 1.6, 'steel', 0.3); // barrel
    box(g, 30.4, -2.8, 2.8, 2.6, 'blued', 0.3); // flash hider
    for (let k = 0; k < 3; k++) line(g, 30.9 + k * 0.8, -2.7, 30.9 + k * 0.8, -1.2, 'rgba(0,0,0,0.8)', 0.3);
    box(g, 24.6, -7.2, 0.9, 2, 'blued', 0.1); // front sight post
    // holographic sight
    box(g, 1.8, -10.6, 7.6, 5.4, 'polymer', 0.8);
    g.fillStyle = 'rgba(140,210,255,0.35)';
    rrect(g, 2.6, -9.9, 6, 3.6, 0.5);
    g.fill();
    g.strokeStyle = '#ff4a3a';
    g.lineWidth = 0.22;
    g.beginPath();
    g.arc(5.6, -8.1, 0.8, 0, Math.PI * 2);
    g.stroke();
    glint(g, 8.4, -9.2, 0.8);
    pin(g, 1.6, 0.6, 0.32);
    pin(g, 10.6, 0.6, 0.32);
  },

  shotgun(g) {
    shape(g, [[-1, -3.2], [-15.6, -1.8], [-17, 5], [-10.4, 5.6], [-4.6, 2.6], [-1, 2.8]], 'wood');
    g.strokeStyle = 'rgba(40,20,8,0.45)';
    g.lineWidth = 0.18;
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      g.moveTo(-15 + k * 0.4, -1.2 + k * 0.9);
      g.bezierCurveTo(-10, -1.6 + k * 0.8, -6, -1 + k * 0.7, -1.4, -2.4 + k * 0.85);
      g.stroke();
    }
    box(g, -17.4, -2.2, 1.2, 8, 'polymer', 0.4); // recoil pad
    triggerGuard(g, 1, 4.4, 2.4, 2.3);
    box(g, -1.2, -3.9, 10.6, 6.4, 'blued', 0.6); // receiver
    specular(g, -0.6, -3.7, 9.4, 0.45);
    line(g, 0.4, -0.6, 8, -0.6, 'rgba(200,210,220,0.25)', 0.18); // engraved line
    box(g, 2.8, -3.9, 4, 1.2, 'steel', 0.2); // loading port
    box(g, 9.2, -3.4, 20.4, 2.6, 'steel', 1.2); // barrel
    specular(g, 9.6, -3.2, 19.6, 0.6);
    box(g, 9.2, -0.6, 16.6, 2.4, 'blued', 1.1); // tube magazine
    box(g, 25.6, -0.8, 1, 2.8, 'steel', 0.3); // mag cap band
    box(g, 12.2, -1.6, 9.6, 4.6, 'wood', 1.4); // pump
    for (let k = 0; k < 7; k++) line(g, 12.9 + k * 1.3, -1.3, 12.9 + k * 1.3, 2.8, 'rgba(30,14,4,0.6)', 0.3);
    g.fillStyle = '#e8dcc0';
    g.beginPath();
    g.arc(28.8, -3.8, 0.4, 0, Math.PI * 2);
    g.fill(); // bead sight
    pin(g, 7, 1, 0.35);
  },

  sniper(g) {
    shape(g, [[-1, -3], [-16.6, -2.4], [-17.6, 5], [-11.8, 5], [-10, 1.4], [-6.4, 1.4], [-6.8, 4.2], [-2.6, 4.2], [-1, 2.4]], 'tan'); // thumbhole stock
    shape(g, [[-14, -2.4], [-7.4, -2.6], [-7.6, -4.2], [-13.4, -3.8]], 'tan'); // cheek rest
    stipple(g, () => poly(g, [[-6.4, 1.4], [-2.6, 1.4], [-2.6, 4.2], [-6.8, 4.2]]), -7, 1, 5, 4, 9);
    box(g, -18, -2.8, 1.2, 8.2, 'polymer', 0.4);
    box(g, 6, 2, 4, 4.8, 'blued', 0.4); // box magazine
    triggerGuard(g, 0.6, 4.2, 2.2, 2.2);
    box(g, -1.2, -3.4, 18.6, 5.6, 'blued', 0.8); // receiver
    specular(g, -0.6, -3.2, 17.4, 0.4);
    // bolt and handle
    box(g, 12.6, -2.6, 3.4, 1.2, 'steel', 0.4); // bolt body
    line(g, 14.2, -1.6, 15.6, 1.6, '#2c3138', 0.75); // bolt handle
    pin(g, 15.8, 2, 1);
    // fluted barrel
    box(g, 17.2, -2.3, 23.6, 2.4, 'steel', 0.8);
    specular(g, 17.6, -2.1, 22.6, 0.6, 0.3);
    for (let k = 0; k < 3; k++) line(g, 19 + k * 0, -1.5 + k * 0.6, 37.6, -1.5 + k * 0.6, 'rgba(0,0,0,0.35)', 0.2);
    box(g, 40.4, -3, 4.2, 3.6, 'blued', 0.5); // muzzle brake
    for (let k = 0; k < 3; k++) {
      g.fillStyle = '#060708';
      rrect(g, 41 + k * 1.2, -2.6, 0.6, 2.8, 0.2);
      g.fill();
    }
    // folded bipod
    box(g, 21, 0.2, 9.6, 1, 'blued', 0.4);
    box(g, 20, -0.4, 1.6, 1.8, 'blued', 0.3);
    // scope
    box(g, 4.6, -6.4, 2, 3.2, 'blued', 0.3);
    box(g, 13, -6.4, 2, 3.2, 'blued', 0.3);
    fillPart(g, () => rrect(g, 2.4, -9.6, 16, 3.6, 1.6), 'polymer', -9.6, -6);
    specular(g, 3, -9.3, 14.6, 0.35, 0.4);
    shape(g, [[15.6, -9.4], [18.4, -10.8], [21.2, -10.8], [21.2, -4.8], [18.4, -4.8], [15.6, -6.2]], 'polymer'); // objective bell
    shape(g, [[-1.4, -10.2], [1.2, -10.2], [3, -9.2], [3, -6.4], [1.2, -5.4], [-1.4, -5.4]], 'polymer'); // ocular bell
    box(g, 8.4, -11.6, 2.4, 2, 'blued', 0.4); // elevation turret
    for (let k = 0; k < 4; k++) line(g, 8.7 + k * 0.55, -11.5, 8.7 + k * 0.55, -9.8, 'rgba(255,255,255,0.18)', 0.12);
    box(g, 9, -6.4, 1.6, 0.6, 'blued', 0.2);
    g.fillStyle = 'rgba(120,200,255,0.7)';
    rrect(g, 20.6, -10.2, 0.8, 4.8, 0.3);
    g.fill();
    glint(g, 21, -9.2, 1.4);
    pin(g, 3, 0, 0.35);
  },

  rocket(g) {
    // main launch tube with cylinder shading
    fillPart(g, () => rrect(g, -18, -6, 50, 11, 2.4), 'olive', -6, 5);
    specular(g, -17, -5.4, 48, 0.4, 0.6);
    for (const x of [-13, -2, 12, 24]) box(g, x, -6.4, 1.6, 11.8, 'olive', 0.3); // reinforcement bands
    g.fillStyle = '#d8b030';
    g.fillRect(27.2, -5.9, 2.6, 10.8); // warning band
    g.fillStyle = 'rgba(0,0,0,0.6)';
    for (let k = 0; k < 4; k++) g.fillRect(27.2, -5.6 + k * 2.8, 2.6, 1);
    shape(g, [[-21, -7.4], [-17.6, -6.2], [-17.6, 5.2], [-21, 6.4]], 'blued'); // rear flare
    shape(g, [[31.6, -6.4], [34.6, -7.2], [34.6, 6.2], [31.6, 5.4]], 'blued'); // front flare
    g.fillStyle = '#050606';
    g.beginPath();
    g.ellipse(34.6, -0.5, 0.8, 6, 0, 0, Math.PI * 2);
    g.fill();
    grip(g, -0.8, 5, 1.6, 7.4, 3.8);
    triggerGuard(g, 3.2, 6, 5, 2);
    shape(g, [[9.6, 5], [13, 5], [12.6, 11], [9.4, 11]], 'polymer'); // fore grip
    // optic sight
    box(g, 2, -10.6, 9.6, 4.6, 'polymer', 0.8);
    box(g, 4.4, -6.4, 1.4, 0.8, 'blued', 0.2);
    box(g, 8.2, -6.4, 1.4, 0.8, 'blued', 0.2);
    g.fillStyle = 'rgba(120,200,255,0.6)';
    rrect(g, 11, -10, 0.7, 3.6, 0.2);
    g.fill();
    glint(g, 11.3, -9.2, 1);
  },

  flamer(g) {
    // pressurised fuel tank under the body
    fillPart(g, () => rrect(g, 4, 3, 13.4, 7.8, 3.8), 'red', 3, 10.8);
    specular(g, 5, 3.5, 11.4, 0.55, 0.6);
    box(g, 3.4, 4.6, 1.2, 4.6, 'steel', 0.4);
    box(g, 16.8, 4.6, 1.2, 4.6, 'steel', 0.4);
    // pressure gauge
    g.fillStyle = '#f2f2ee';
    g.beginPath();
    g.arc(10.6, 2.8, 1.4, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#1a1d20';
    g.lineWidth = 0.35;
    g.stroke();
    line(g, 10.6, 2.8, 11.4, 2.1, '#c0281a', 0.25);
    grip(g, -1.4, 2.6, 1.4, 7.6, 3.6);
    triggerGuard(g, 2.4, 3.9, 2.6, 2);
    box(g, -8.4, -3.8, 26.4, 6.6, 'bright', 1); // body
    specular(g, -7.6, -3.5, 24.8, 0.6);
    line(g, -6, -0.4, 16, -0.4, 'rgba(0,0,0,0.3)', 0.25);
    shape(g, [[-1, -3.8], [1, -6.4], [10, -6.4], [12, -3.8]], 'blued'); // carry handle
    g.fillStyle = 'rgba(0,0,0,0.85)';
    rrect(g, 2.2, -5.6, 7.6, 1.6, 0.6);
    g.fill();
    box(g, 17.6, -2.8, 8.6, 3.8, 'steel', 0.6); // barrel
    box(g, 26, -3.8, 3.6, 5.8, 'blued', 0.8); // nozzle
    box(g, 24.6, 1.4, 3.2, 2, 'polymer', 0.4); // igniter
    g.strokeStyle = '#1b1f24';
    g.lineWidth = 0.9;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(16.8, 6);
    g.bezierCurveTo(21, 6.4, 23, 3.6, 22.6, 1.2);
    g.stroke();
  },

  rail(g) {
    shape(g, [[-1.4, -3], [-11.6, -2.4], [-12.6, 4], [-6.6, 4], [-5.6, 1.6], [-1.4, 2.4]], 'polymer');
    grip(g, -0.6, 3.6, 1.4, 7.4, 3.6);
    triggerGuard(g, 3, 5.6, 3.6, 2);
    box(g, -2, -4.8, 15.6, 9, 'white', 1.6); // body
    specular(g, -1.4, -4.6, 14.6, 0.7, 0.5);
    line(g, -1, -1.4, 12.6, -1.4, 'rgba(0,0,0,0.25)', 0.25);
    g.fillStyle = '#2fd3f0';
    g.fillRect(-0.8, 1.6, 12.6, 0.6); // accent line
    box(g, 4, 4.2, 6.4, 3, 'blued', 0.6); // energy cell
    g.fillStyle = 'rgba(80,230,255,0.85)';
    rrect(g, 4.8, 4.9, 4.8, 1.6, 0.5);
    g.fill();
    box(g, 12.8, -4.4, 23.4, 2.2, 'bright', 0.6); // upper rail
    box(g, 12.8, 2, 23.4, 2.2, 'bright', 0.6); // lower rail
    g.fillStyle = 'rgba(10,14,18,0.95)';
    g.fillRect(12.8, -2.2, 23.4, 4.2); // channel between rails
    for (let k = 0; k < 4; k++) box(g, 15 + k * 5, -5, 1.6, 9.8, 'blued', 0.4); // coil housings
    box(g, 3, -7.6, 7, 2.8, 'polymer', 0.6); // sight
    glint(g, 9.6, -6.4, 0.9);
  },
};

const SIL_COLOR = '#141110';
const SIL_WIDTH = 1.2;

// A dark rim around the whole gun, so it reads against any background.
function silhouette(src) {
  const w = src.width;
  const h = src.height;
  const tint = makeCanvas(w, h);
  const tg = tint.getContext('2d');
  tg.drawImage(src, 0, 0);
  tg.globalCompositeOperation = 'source-in';
  tg.fillStyle = SIL_COLOR;
  tg.fillRect(0, 0, w, h);
  const out = makeCanvas(w, h);
  const og = out.getContext('2d');
  const d = SIL_WIDTH * RES;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    og.drawImage(tint, Math.cos(a) * d, Math.sin(a) * d);
  }
  og.drawImage(src, 0, 0);
  return out;
}

function sprite(key) {
  if (cache.has(key)) return cache.get(key);
  const d = WEAPONS[key];
  const wu = d.len + PAD_L + PAD_R + 16;
  const hu = PAD_T + PAD_B;
  const c = makeCanvas(Math.ceil(wu * RES), Math.ceil(hu * RES));
  const g = c.getContext('2d');
  g.scale(RES, RES);
  g.translate(PAD_L, PAD_T);
  // soft contact shadow so the gun sits on light backgrounds
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.35)';
  g.shadowBlur = 0.8 * RES;
  g.shadowOffsetY = 0.3 * RES;
  (DRAW[key] || DRAW.pistol)(g);
  g.restore();
  const out = { c: silhouette(c), ox: PAD_L, oy: PAD_T, wu, hu };
  cache.set(key, out);
  return out;
}

// Draw the cached sprite with its grip at the current origin, pointing along +x.
export function drawGunSprite(ctx, key, s = 1) {
  const sp = sprite(key);
  ctx.drawImage(sp.c, -sp.ox * s, -sp.oy * s, sp.wu * s, sp.hu * s);
}

export function warmGuns() {
  for (const k of Object.keys(WEAPONS)) sprite(k);
}
