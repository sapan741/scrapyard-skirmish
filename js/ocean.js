// Coastal limestone & coral-island look for Setu Sagar (Ocean & Islands):
// warm sandy limestone rock, wet tidal base near sea level, coral pebbles,
// carved Setu sea-boulder markings, and coastal shrine pillars.
import { rng } from './art.js';

const INK = '#2e2f2e';
const LIME = ['#d5c49e', '#baa57d', '#927f5c'];

function rect(g, x, y, w, h, fill, line, lw = 1.5) {
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
  if (line) {
    g.strokeStyle = line;
    g.lineWidth = lw;
    g.strokeRect(x, y, w, h);
  }
}

// Limestone & coral cliff face with strata, wet dark tide zone near seaY, and sea moss.
export function rockFill(g, s, seaY) {
  const [x0, y0, x1, y1] = s.bb;
  const w = x1 - x0;
  const h = y1 - y0;
  const r = rng(s.seed * 17 + 9);
  const grad = g.createLinearGradient(0, y0, 0, y1);
  grad.addColorStop(0, LIME[0]);
  grad.addColorStop(0.55, LIME[1]);
  grad.addColorStop(1, LIME[2]);
  g.fillStyle = grad;
  g.fillRect(x0, y0, w, h);

  // Coastal sedimentary bands
  g.strokeStyle = 'rgba(98,82,56,0.22)';
  g.lineWidth = 2.4;
  for (let y = y0 + 24; y < y1; y += 34) {
    g.beginPath();
    g.moveTo(x0, y);
    for (let x = x0; x <= x1; x += 28) g.lineTo(x, y + 4 * Math.sin(x / 70 + y));
    g.stroke();
  }

  // Sunlit coral stones & shells embedded in the cliff
  for (let k = 0; k < (w * h) / 4200; k++) {
    const px = x0 + r() * w;
    const py = y0 + r() * h;
    g.fillStyle = r() < 0.55 ? 'rgba(246,238,214,0.34)' : 'rgba(84,70,48,0.24)';
    g.beginPath();
    g.ellipse(px, py, 5 + r() * 8, 3 + r() * 4, (r() - 0.5) * 0.6, 0, Math.PI * 2);
    g.fill();
  }

  // Wet tide-line darkening & sea-moss near the ocean surface
  if (seaY && y1 > seaY - 52) {
    const wetTop = Math.max(y0, seaY - 52);
    const wg = g.createLinearGradient(0, wetTop, 0, seaY + 24);
    wg.addColorStop(0, 'rgba(32,68,68,0)');
    wg.addColorStop(0.55, 'rgba(34,76,72,0.34)');
    wg.addColorStop(1, 'rgba(22,52,58,0.58)');
    g.fillStyle = wg;
    g.fillRect(x0, wetTop, w, y1 - wetTop);

    // Sea-foam / barnacle crust right along the waterline
    g.fillStyle = 'rgba(228,246,248,0.35)';
    for (let x = x0 + 6; x < x1 - 6; x += 14 + r() * 14) {
      g.beginPath();
      g.arc(x, seaY - 3 + (r() - 0.5) * 6, 2 + r() * 2.5, 0, Math.PI * 2);
      g.fill();
    }
  }
}

// Sea-cave grotto interior carved through coastal headlands.
export function interior(g, s, r0, r1) {
  const [, y0, , y1] = s.bb;
  const w = r1 - r0;
  const bg = g.createLinearGradient(0, y0, 0, y1);
  bg.addColorStop(0, '#273f47');
  bg.addColorStop(0.6, '#36545c');
  bg.addColorStop(1, '#48686f');
  g.fillStyle = bg;
  g.fillRect(r0, y0, w, y1 - y0);

  // Faint turquoise water bounce light near the grotto ceiling
  const wg = g.createLinearGradient(0, y0, 0, y0 + 36);
  wg.addColorStop(0, 'rgba(110,220,235,0.22)');
  wg.addColorStop(1, 'rgba(110,220,235,0)');
  g.fillStyle = wg;
  g.fillRect(r0, y0, w, 36);
}

export function floor(g, ax, ay, bx, by) {
  const x0 = Math.min(ax, bx);
  const w = Math.abs(bx - ax);
  const y = Math.min(ay, by);
  rect(g, x0, y - 3, w, 9, '#b9a378', INK, 2);
}

// Coastal props: Setu stone marker / weathered timber bollard / coral cluster.
export function prop(g, d) {
  g.save();
  g.translate(d.x, d.y);
  g.strokeStyle = INK;
  g.lineWidth = 2.2;
  g.lineJoin = 'round';
  if (d.kind === 'sea_pillar') {
    rect(g, -11, -9, 22, 9, '#b9a378', INK, 2);
    rect(g, -7, -42, 14, 33, '#d5c49e', INK, 2);
    g.fillStyle = '#e8b646';
    g.beginPath();
    g.arc(0, -47, 5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  } else if (d.kind === 'coral') {
    g.fillStyle = '#e07a64';
    for (const [cx, cy, rad] of [[-7, -6, 5], [0, -10, 6], [7, -5, 4.5]]) {
      g.beginPath();
      g.arc(cx, cy, rad, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
  }
  g.restore();
}
