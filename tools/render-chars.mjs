// Renders tools/chars/trooper.mjs looks to assets/sprites/chars/<look>/<part>.png at 4x.
// Run from the repo root: node tools/render-chars.mjs (needs puppeteer-core and Chrome).
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import { LOOKS, PARTS } from './chars/trooper.mjs';

const SCALE = 4;
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
for (const [look, P] of Object.entries(LOOKS)) {
  mkdirSync(`assets/sprites/chars/${look}`, { recursive: true });
  for (const [k, q] of Object.entries(PARTS)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${q.w} ${q.h}" width="${q.w}" height="${q.h}">${q.svg(P, look + k)}</svg>`;
    await p.setViewport({ width: q.w, height: q.h, deviceScaleFactor: SCALE });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await p.screenshot({ path: `assets/sprites/chars/${look}/${k}.png`, omitBackground: true, clip: { x: 0, y: 0, width: q.w, height: q.h } });
  }
  console.log(look, 'done');
}
await b.close();
