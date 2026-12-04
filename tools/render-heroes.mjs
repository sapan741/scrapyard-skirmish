// Renders hero sprites (Langur and Bear) to assets/sprites/chars/<hero>/<part>.png at 4x.
import { mkdirSync } from 'node:fs';
import { openRenderer } from './cdp-render.mjs';
import { HERO_LOOKS, HERO_PARTS } from './chars/heroes.mjs';

const SCALE = 4;
const r = await openRenderer();
try {
  for (const [id, P] of Object.entries(HERO_LOOKS)) {
    mkdirSync(`assets/sprites/chars/${id}`, { recursive: true });
    for (const [k, q] of Object.entries(HERO_PARTS)) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${q.w} ${q.h}" width="${q.w}" height="${q.h}">${q.svg(P, id + k)}</svg>`;
      await r.renderSvg(svg, q.w, q.h, SCALE, `assets/sprites/chars/${id}/${k}.png`);
    }
    console.log(id, 'done');
  }
} finally {
  await r.close();
}
