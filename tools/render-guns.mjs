// Renders tools/gun-art.mjs to assets/sprites/guns/<key>.png (4x) and prints grip fractions.
import { writeFileSync } from 'node:fs';
import { openRenderer } from './cdp-render.mjs';
import { GUNS, svgOf } from './gun-art.mjs';

const SCALE = 4;
const r = await openRenderer();
try {
  for (const key of Object.keys(GUNS)) {
    const svg = svgOf(key);
    writeFileSync(`assets/guns-src/${key}.svg`, svg);
    const g = GUNS[key];
    const w = g.w + 8;
    const h = g.h + 8;
    await r.renderSvg(svg, w, h, SCALE, `assets/sprites/guns/${key}.png`);
    console.log(key, w * SCALE, 'x', h * SCALE, 'grip', ((g.grip[0] + 4) / w).toFixed(3), ((g.grip[1] + 4) / h).toFixed(3));
  }
} finally {
  await r.close();
}
