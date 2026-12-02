// Renders tools/guns/nades.mjs to assets/sprites/guns/nade_<key>.png at 4x.
import { openRenderer } from './cdp-render.mjs';
import { NADES } from './guns/nades.mjs';

const SCALE = 4;
const r = await openRenderer();
try {
  for (const [k, q] of Object.entries(NADES)) {
    const w = q.w + 4;
    const h = q.h + 4;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${w} ${h}" width="${w}" height="${h}">${q.svg()}</svg>`;
    await r.renderSvg(svg, w, h, SCALE, `assets/sprites/guns/nade_${k}.png`);
    console.log(k, w * SCALE, 'x', h * SCALE);
  }
} finally {
  await r.close();
}
