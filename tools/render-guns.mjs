// Renders tools/gun-art.mjs to assets/sprites/guns/<key>.png (4x) and writes the SVG sources.
// Run from the repo root: node tools/render-guns.mjs (needs puppeteer-core and Chrome).
import { writeFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import { GUNS, svgOf } from './gun-art.mjs';

const SCALE = 4;
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
for (const key of Object.keys(GUNS)) {
  const svg = svgOf(key);
  writeFileSync(`assets/guns-src/${key}.svg`, svg);
  const g = GUNS[key];
  const w = g.w + 8;
  const h = g.h + 8;
  await p.setViewport({ width: w, height: h, deviceScaleFactor: SCALE });
  await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  await p.screenshot({ path: `assets/sprites/guns/${key}.png`, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
  console.log(key, w * SCALE, 'x', h * SCALE, 'grip', ((g.grip[0] + 4) / w).toFixed(3), ((g.grip[1] + 4) / h).toFixed(3));
}
await b.close();
