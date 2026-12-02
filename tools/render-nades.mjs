// Renders tools/guns/nades.mjs to assets/sprites/guns/nade_<key>.png at 4x.
// Run from the repo root: node tools/render-nades.mjs (needs puppeteer-core and Chrome).
import puppeteer from 'puppeteer-core';
import { NADES } from './guns/nades.mjs';

const SCALE = 4;
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
for (const [k, q] of Object.entries(NADES)) {
  const w = q.w + 4;
  const h = q.h + 4;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${w} ${h}" width="${w}" height="${h}">${q.svg()}</svg>`;
  await p.setViewport({ width: w, height: h, deviceScaleFactor: SCALE });
  await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  await p.screenshot({ path: `assets/sprites/guns/nade_${k}.png`, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
  console.log(k, w * SCALE, 'x', h * SCALE);
}
await b.close();
