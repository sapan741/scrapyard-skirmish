// Renders all 8 heroes (Langur, Bear, Tiger, Elephant, Dragon, Scorpion, Centaur, Rhino) to assets/sprites/chars/<hero>/<part>.png at 4x.
import { mkdirSync } from 'node:fs';
import { openRenderer } from './cdp-render.mjs';
import { HERO_LOOKS, HERO_PARTS } from './chars/heroes.mjs';

const SCALE = 4;
const r = await openRenderer();
try {
  for (const [id, P] of Object.entries(HERO_LOOKS)) {
    mkdirSync(`assets/sprites/chars/${id}`, { recursive: true });
    for (const [k, q] of Object.entries(HERO_PARTS)) {
      if (q.only && !q.only.includes(id)) continue;
      const body = q.svg(P, id + k);
      const svg = body.startsWith('<svg')
        ? body
        : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${q.w} ${q.h}" width="${q.w}" height="${q.h}">${body}</svg>`;
      await r.renderSvg(svg, q.w, q.h, SCALE, `assets/sprites/chars/${id}/${k}.png`);
    }
    console.log(id, 'done');
  }
} finally {
  await r.close();
}
