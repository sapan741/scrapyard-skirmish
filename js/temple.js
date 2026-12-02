// Sandstone temple look for Temple Ruins: carved ashlar blocks, pillar reliefs,
// arch interiors, hanging brass bells, glowing oil lamps (diyas), banyan roots,
// and the respectful shrine of Hanuman ji at the top centre (decorative only).
import { rng } from './art.js';

const INK = '#2e2f2e';
const SAND = ['#d6a66a', '#bc894d', '#986a35'];
const DARK = '#6e4923';

function rect(g, x, y, w, h, fill, line, lw = 1.5) {
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
  if (line) {
    g.strokeStyle = line;
    g.lineWidth = lw;
    g.strokeRect(x, y, w, h);
  }
}

// Carved sandstone wall with ashlar stone courses and subtle relief bands.
export function wall(g, s) {
  const [x0, y0, x1, y1] = s.bb;
  const w = x1 - x0;
  const h = y1 - y0;
  const r = rng(s.seed * 11 + 5);
  const grad = g.createLinearGradient(0, y0, 0, y1);
  grad.addColorStop(0, SAND[0]);
  grad.addColorStop(0.5, SAND[1]);
  grad.addColorStop(1, SAND[2]);
  g.fillStyle = grad;
  g.fillRect(x0, y0, w, h);
  // Ashlar stone blocks
  g.fillStyle = 'rgba(72,42,16,0.22)';
  for (let y = y0 + 22, row = 0; y < y1; y += 22, row++) {
    g.fillRect(x0, y, w, 1.6);
    for (let x = x0 + (row % 2 ? 22 : 0); x < x1; x += 44) g.fillRect(x, y - 22, 1.6, 22);
  }
  for (let k = 0; k < (w * h) / 2200; k++) {
    const bx = x0 + Math.floor(r() * (w / 44)) * 44 + 2;
    const by = y0 + Math.floor(r() * (h / 22)) * 22 + 2;
    g.fillStyle = r() < 0.5 ? 'rgba(255,232,185,0.14)' : 'rgba(60,34,12,0.12)';
    g.fillRect(bx, by, 40, 18);
  }
  // Carved horizontal frieze molding near the top
  if (h > 48) {
    rect(g, x0, y0 + 12, w, 9, '#c48f50', DARK, 1.2);
    g.fillStyle = '#e8be80';
    for (let x = x0 + 8; x < x1 - 8; x += 18) g.fillRect(x, y0 + 14, 8, 5);
  }
  // Moss & banyan roots creeping over older corners
  g.fillStyle = 'rgba(72,118,52,0.42)';
  for (let k = 0; k < w / 90; k++) {
    const mx = x0 + r() * w;
    const my = y0 + r() * Math.min(80, h);
    g.beginPath();
    g.ellipse(mx, my, 10 + r() * 14, 4 + r() * 4, 0, 0, Math.PI * 2);
    g.fill();
  }
  // Edge highlight & shadow
  g.fillStyle = 'rgba(255,235,195,0.16)';
  g.fillRect(x0, y0, 6, h);
  g.fillStyle = 'rgba(30,18,8,0.22)';
  g.fillRect(x1 - 8, y0, 8, h);
}

// Recessed temple arch interior (inside carved doorways / sanctums).
export function interior(g, s, r0, r1) {
  const [, y0, , y1] = s.bb;
  const w = r1 - r0;
  const bg = g.createLinearGradient(0, y0, 0, y1);
  bg.addColorStop(0, '#362318');
  bg.addColorStop(0.55, '#4b3120');
  bg.addColorStop(1, '#5d3e28');
  g.fillStyle = bg;
  g.fillRect(r0, y0, w, y1 - y0);
  // Carved inner pillars framing the opening
  for (const px of [r0 + 16, r1 - 30]) {
    rect(g, px, y0, 14, y1 - y0, '#7a5232', '#2a1a10', 1.4);
    rect(g, px - 3, y0 + 4, 20, 10, '#8f633e', '#2a1a10', 1.2);
  }
  // Pointed temple corbelled arch silhouette at top
  g.fillStyle = '#2c1c12';
  g.beginPath();
  g.moveTo(r0, y0);
  g.lineTo(r1, y0);
  g.lineTo(r1, y0 + 34);
  g.quadraticCurveTo((r0 + r1) / 2, y0 + 6, r0, y0 + 34);
  g.closePath();
  g.fill();
  // Hanging brass bell in the middle of the arch
  const bx = (r0 + r1) / 2;
  g.strokeStyle = '#c89e42';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(bx, y0 + 12);
  g.lineTo(bx, y0 + 28);
  g.stroke();
  g.fillStyle = '#e8b646';
  g.beginPath();
  g.moveTo(bx - 8, y0 + 38);
  g.quadraticCurveTo(bx, y0 + 24, bx + 8, y0 + 38);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 1.4;
  g.stroke();
  // Ceiling & side shadow
  const ao = g.createLinearGradient(0, y0, 0, y0 + 36);
  ao.addColorStop(0, 'rgba(10,6,2,0.55)');
  ao.addColorStop(1, 'rgba(10,6,2,0)');
  g.fillStyle = ao;
  g.fillRect(r0, y0, w, 36);
}

// Carved sandstone roof cap along the top edge.
export function cap(g, x0, x1, top) {
  rect(g, x0 - 4, top - 2, x1 - x0 + 8, 11, '#e0b67a', INK, 2.8);
  g.fillStyle = 'rgba(255,244,210,0.45)';
  g.fillRect(x0 - 2, top, x1 - x0 + 4, 2.5);
  g.fillStyle = 'rgba(90,52,18,0.25)';
  for (let x = x0 + 12; x < x1 - 12; x += 28) g.fillRect(x, top + 3, 10, 4);
}

// Carved stone floor inside arches.
export function floor(g, ax, ay, bx, by) {
  const x0 = Math.min(ax, bx);
  const w = Math.abs(bx - ax);
  const y = Math.min(ay, by);
  rect(g, x0, y - 3, w, 9, '#b8884c', INK, 2);
}

// Banyan roots draping down rock and temple undersides.
export function banyanRoot(g, x, y, L, r) {
  const sway = (r() - 0.5) * 14;
  g.lineCap = 'round';
  g.strokeStyle = INK;
  g.lineWidth = 5.5;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + sway, y + L * 0.5, x + sway * 0.4, y + L);
  g.stroke();
  g.strokeStyle = '#7c5838';
  g.lineWidth = 3;
  g.stroke();
  g.strokeStyle = '#538a3c';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(x + 2, y + 6);
  g.quadraticCurveTo(x + sway * 0.7 + 4, y + L * 0.45, x + sway * 0.3, y + L * 0.78);
  g.stroke();
}

// Sandstone prop: broken pillar or carved steps/urn.
export function prop(g, d) {
  g.save();
  g.translate(d.x, d.y);
  g.strokeStyle = INK;
  g.lineWidth = 2.2;
  g.lineJoin = 'round';
  if (d.kind === 'broken_pillar') {
    rect(g, -13, -10, 26, 10, '#c8985a', INK, 2);
    g.fillStyle = '#d6a66a';
    g.beginPath();
    g.moveTo(-9, -10);
    g.lineTo(-9, -46);
    g.lineTo(-2, -54);
    g.lineTo(4, -44);
    g.lineTo(9, -50);
    g.lineTo(9, -10);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = 'rgba(80,46,16,0.28)';
    g.fillRect(-4, -44, 2, 34);
    g.fillRect(3, -42, 2, 32);
  } else if (d.kind === 'kalash_urn') {
    g.fillStyle = '#c46e38';
    g.beginPath();
    g.ellipse(0, -10, 9, 10, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    rect(g, -6, -22, 12, 5, '#e0a650', INK, 1.6);
  }
  g.restore();
}

// Respectful decorative Hanuman ji shrine at the top centre of Temple Ruins.
// Drawn behind the players; never solid, never shootable.
export function drawShrine(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  // Warm golden aura behind the shrine
  const gl = ctx.createRadialGradient(0, -48, 6, 0, -48, 86);
  gl.addColorStop(0, 'rgba(255,216,120,0.34)');
  gl.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = gl;
  ctx.fillRect(-90, -140, 180, 145);

  // Carved stone shrine pavilion (mandapa) behind the statue
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.fillStyle = '#a87842';
  ctx.fillRect(-46, -86, 12, 86);
  ctx.strokeRect(-46, -86, 12, 86);
  ctx.fillRect(34, -86, 12, 86);
  ctx.strokeRect(34, -86, 12, 86);
  // Shikhara stepped roof
  ctx.fillStyle = '#c48f4e';
  ctx.beginPath();
  ctx.moveTo(-54, -84);
  ctx.lineTo(54, -84);
  ctx.lineTo(40, -102);
  ctx.lineTo(24, -102);
  ctx.lineTo(14, -120);
  ctx.lineTo(-14, -120);
  ctx.lineTo(-24, -102);
  ctx.lineTo(-40, -102);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Kalash spire on top
  ctx.fillStyle = '#f0be48';
  ctx.beginPath();
  ctx.arc(0, -127, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -132);
  ctx.lineTo(0, -140);
  ctx.stroke();

  // Hanging bell inside the pavilion
  ctx.fillStyle = '#e8b646';
  ctx.beginPath();
  ctx.moveTo(-6, -68);
  ctx.quadraticCurveTo(0, -80, 6, -68);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pedestal and respectful carved stone statue of Hanuman ji (meditative posture)
  ctx.fillStyle = '#bc894d';
  ctx.fillRect(-26, -14, 52, 14);
  ctx.strokeRect(-26, -14, 52, 14);
  // Halo ring behind the head
  ctx.strokeStyle = 'rgba(255,214,102,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -48, 17, 0, Math.PI * 2);
  ctx.stroke();
  // Stone figure in calm meditative seated pose with folded hands (anjali)
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.fillStyle = '#d9ac72';
  // Seated legs & pedestal fold
  ctx.beginPath();
  ctx.ellipse(0, -18, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Torso
  ctx.beginPath();
  ctx.moveTo(-11, -20);
  ctx.lineTo(-13, -40);
  ctx.quadraticCurveTo(0, -45, 13, -40);
  ctx.lineTo(11, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Crowned head
  ctx.beginPath();
  ctx.arc(0, -49, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e8b646';
  ctx.beginPath();
  ctx.moveTo(-6, -55);
  ctx.lineTo(0, -64);
  ctx.lineTo(6, -55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Resting gada beside the pedestal
  ctx.fillStyle = '#e0ac3e';
  ctx.beginPath();
  ctx.arc(19, -20, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(19, -24);
  ctx.lineTo(22, -40);
  ctx.stroke();

  // Two lit oil diyas flanking the shrine
  for (const dx of [-36, 36]) {
    ctx.fillStyle = '#9e4c24';
    ctx.beginPath();
    ctx.moveTo(dx - 6, -4);
    ctx.lineTo(dx + 6, -4);
    ctx.lineTo(dx + 4, 0);
    ctx.lineTo(dx - 4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const fl = Math.sin(t * 9 + dx) * 0.8;
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.ellipse(dx, -8 + fl * 0.4, 2.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Lit diya lamp prop drawn dynamically for warm flicker.
export function drawDiya(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  const gl = ctx.createRadialGradient(0, -8, 1, 0, -8, 28);
  gl.addColorStop(0, 'rgba(255,205,90,0.42)');
  gl.addColorStop(1, 'rgba(255,160,40,0)');
  ctx.fillStyle = gl;
  ctx.fillRect(-28, -36, 56, 40);
  ctx.fillStyle = '#9e4c24';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.lineTo(6, -4);
  ctx.lineTo(4, 0);
  ctx.lineTo(-4, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const fl = Math.sin(t * 10 + x) * 0.7;
  ctx.fillStyle = '#ffdf64';
  ctx.beginPath();
  ctx.ellipse(0, -8 + fl * 0.3, 2.4, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
