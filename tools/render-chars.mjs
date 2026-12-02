// Renders character looks (vanaras and rakshasas) to assets/sprites/chars/<look>/<part>.png at 4x.
// Run from the repo root: node tools/render-chars.mjs
import { mkdirSync } from 'node:fs';
import { openRenderer } from './cdp-render.mjs';
import { VANARA_LOOKS, VANARA_PARTS } from './chars/vanaras.mjs';
import { RAKSHASA_LOOKS, RAKSHASA_PARTS } from './chars/rakshasas.mjs';

const SCALE = 4;
const r = await openRenderer();
try {
  for (const [looks, parts] of [[VANARA_LOOKS, VANARA_PARTS], [RAKSHASA_LOOKS, RAKSHASA_PARTS]]) {
    for (const [look, P] of Object.entries(looks)) {
      mkdirSync(`assets/sprites/chars/${look}`, { recursive: true });
      for (const [k, q] of Object.entries(parts)) {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${q.w} ${q.h}" width="${q.w}" height="${q.h}">${q.svg(P, look + k)}</svg>`;
        await r.renderSvg(svg, q.w, q.h, SCALE, `assets/sprites/chars/${look}/${k}.png`);
      }
      console.log(look, 'done');
    }
  }
} finally {
  await r.close();
}
