// Sandstone stepwell (Baoli / Kua) look for Surya Baoli:
// ashlar sandstone courses, stepped triangular niches, damp moss near the water,
// carved arches inside side galleries, and sandstone ledge caps.
import { rng } from './art.js';

const INK = '#2e2f2e';
const SAND = ['#dfb072', '#c38f52', '#9c6c37'];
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

// Sandstone stepwell masonry with geometric baoli niches and damp lower water-line moss.
export function wall(g, s, poolTop) {
  const [x0, y0, x1, y1] = s.bb;
  const w = x1 - x0;
  const h = y1 - y0;
  const r = rng(s.seed * 13 + 7);
  const grad = g.createLinearGradient(0, y0, 0, y1);
  grad.addColorStop(0, SAND[0]);
  grad.addColorStop(0.55, SAND[1]);
  grad.addColorStop(1, SAND[2]);
  g.fillStyle = grad;
  g.fillRect(x0, y0, w, h);

  // Ashlar stone courses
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

  // Carved stepwell diamond/stepped niches along vertical faces
  if (w > 80 && h > 90) {
    for (let ny = y0 + 54; ny < y1 - 50; ny += 110) {
      for (let nx = x0 + 48; nx < x1 - 48; nx += 110) {
        if (r() < 0.35) continue;
        g.fillStyle = '#6f4824';
        g.beginPath();
        g.moveTo(nx, ny - 16);
        g.lineTo(nx + 14, ny);
        g.lineTo(nx + 14, ny + 18);
        g.lineTo(nx - 14, ny + 18);
        g.lineTo(nx - 14, ny);
        g.closePath();
        g.fill();
        g.strokeStyle = '#e6be80';
        g.lineWidth = 1.4;
        g.stroke();
      }
    }
  }

  // Damp moss & water-stain band near the bottom of the well
  if (poolTop && y1 > poolTop - 160) {
    const dampY = Math.max(y0, poolTop - 140);
    const dg = g.createLinearGradient(0, dampY, 0, poolTop + 40);
    dg.addColorStop(0, 'rgba(38,72,48,0)');
    dg.addColorStop(0.7, 'rgba(38,72,48,0.28)');
    dg.addColorStop(1, 'rgba(24,48,38,0.45)');
    g.fillStyle = dg;
    g.fillRect(x0, dampY, w, y1 - dampY);
  }

  // Carved frieze molding near top
  if (h > 48) {
    rect(g, x0, y0 + 10, w, 8, '#c89252', DARK, 1.2);
    g.fillStyle = '#ecc284';
    for (let x = x0 + 8; x < x1 - 8; x += 18) g.fillRect(x, y0 + 12, 8, 4);
  }
}

// Carved sandstone gallery / side alcove inside stepwell walls.
export function interior(g, s, r0, r1) {
  const [, y0, , y1] = s.bb;
  const w = r1 - r0;
  const bg = g.createLinearGradient(0, y0, 0, y1);
  bg.addColorStop(0, '#3a261a');
  bg.addColorStop(0.55, '#523724');
  bg.addColorStop(1, '#66462e');
  g.fillStyle = bg;
  g.fillRect(r0, y0, w, y1 - y0);

  for (const px of [r0 + 16, r1 - 30]) {
    rect(g, px, y0, 14, y1 - y0, '#855a36', '#2a1a10', 1.4);
    rect(g, px - 3, y0 + 4, 20, 10, '#9c6d44', '#2a1a10', 1.2);
  }

  // Corbelled stepwell arch silhouette
  g.fillStyle = '#2d1d13';
  g.beginPath();
  g.moveTo(r0, y0);
  g.lineTo(r1, y0);
  g.lineTo(r1, y0 + 30);
  g.quadraticCurveTo((r0 + r1) / 2, y0 + 6, r0, y0 + 30);
  g.closePath();
  g.fill();

  const bx = (r0 + r1) / 2;
  g.strokeStyle = '#c89e42';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(bx, y0 + 10);
  g.lineTo(bx, y0 + 24);
  g.stroke();
  g.fillStyle = '#e8b646';
  g.beginPath();
  g.moveTo(bx - 7, y0 + 34);
  g.quadraticCurveTo(bx, y0 + 20, bx + 7, y0 + 34);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 1.4;
  g.stroke();

  const ao = g.createLinearGradient(0, y0, 0, y0 + 32);
  ao.addColorStop(0, 'rgba(10,6,2,0.55)');
  ao.addColorStop(1, 'rgba(10,6,2,0)');
  g.fillStyle = ao;
  g.fillRect(r0, y0, w, 32);
}

// Stepped sandstone cap along flat ledges of the baoli.
export function cap(g, ax, ay, bx, by) {
  const x0 = Math.min(ax, bx);
  const w = Math.abs(bx - ax);
  const y = Math.min(ay, by);
  if (w < 12) return;
  rect(g, x0 - 3, y - 3, w + 6, 10, '#e3b97d', INK, 2.4);
  g.fillStyle = 'rgba(255,244,210,0.45)';
  g.fillRect(x0 - 1, y - 1, w + 2, 2);
  g.fillStyle = 'rgba(90,52,18,0.25)';
  for (let x = x0 + 10; x < x0 + w - 10; x += 26) g.fillRect(x, y + 2, 10, 4);
}

export function floor(g, ax, ay, bx, by) {
  const x0 = Math.min(ax, bx);
  const w = Math.abs(bx - ax);
  const y = Math.min(ay, by);
  rect(g, x0, y - 3, w, 9, '#be8c4f', INK, 2);
}

// Stone stepwell props: carved water spout pillar, chhatri pavilion, or sandstone kalash urn.
export function prop(g, d) {
  g.save();
  g.translate(d.x, d.y);
  g.strokeStyle = INK;
  g.lineWidth = 2.2;
  g.lineJoin = 'round';
  if (d.kind === 'step_pillar') {
    rect(g, -11, -10, 22, 10, '#c8985a', INK, 2);
    rect(g, -7, -48, 14, 38, '#d9aa6e', INK, 2);
    rect(g, -12, -56, 24, 8, '#e3b97d', INK, 2);
  } else if (d.kind === 'chhatri') {
    // Open-sided Rajasthani stepwell pavilion with dome and finial
    rect(g, -30, -8, 60, 8, '#c8985a', INK, 2);
    rect(g, -24, -56, 7, 48, '#d9aa6e', INK, 1.8);
    rect(g, 17, -56, 7, 48, '#d9aa6e', INK, 1.8);
    rect(g, -32, -64, 64, 8, '#e3b97d', INK, 2);
    g.fillStyle = '#c88c48';
    g.beginPath();
    g.arc(0, -64, 24, Math.PI, 0);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#f0be48';
    g.beginPath();
    g.arc(0, -92, 4, 0, Math.PI * 2);
    g.fill();
    g.stroke();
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
