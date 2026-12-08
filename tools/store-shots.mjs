// Play Store screenshots: 1920x1080 PNGs of the lobby, characters, armory and two matches,
// rendered from the current build on a phone-shaped landscape screen.
// Run from the repo root: node tools/store-shots.mjs . 8952 store
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';

const [root, port, outDir] = [process.argv[2] || '.', +(process.argv[3] || 8952), process.argv[4] || 'store'];
const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });

async function page() {
  const p = await b.newPage();
  await p.setViewport({ width: 960, height: 540, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  // Hand-stepped frames so every shot is reproducible.
  await p.evaluateOnNewDocument(() => {
    let q = []; let now = 0;
    window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
    window.__step = (n = 1) => { for (let i = 0; i < n; i++) { now += 1000 / 60; const c = q; q = []; for (const f of c) { try { f(now); } catch (e) { console.error(e); } } } };
    let s = 11; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  });
  p.on('pageerror', (e) => console.error('page error:', e.message));
  await p.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 2500));
  for (let i = 0; i < 40; i++) { await p.evaluate(() => window.__step(3)); await new Promise((r) => setTimeout(r, 15)); }
  return p;
}

const settle = async (p, n = 30) => { for (let i = 0; i < n; i++) { await p.evaluate(() => window.__step(2)); await new Promise((r) => setTimeout(r, 10)); } };

async function menuShot(screen, file) {
  const p = await page();
  if (screen) await p.evaluate(async (s) => { const ui = await import('/js/ui.js'); ui.showScreen(s); }, screen);
  await settle(p);
  await p.screenshot({ path: `${outDir}/${file}` });
  await p.close();
  console.log('saved', file);
}

async function matchShot(opts, frames, file) {
  const p = await page();
  await p.evaluate(async ({ opts, frames }) => {
    const { G } = await import('/js/state.js'); const { startMatch } = await import('/js/game.js'); const ui = await import('/js/ui.js');
    const { makeSoldier } = await import('/js/combat.js');
    ui.showScreen(null); G.touch = true;
    startMatch(Object.assign({ name: 'You', speed: 'normal', skill: '1', color: '#f2a93b' }, opts));
    const brain = makeSoldier({ name: 'x', bot: true, skill: 2 });
    G.player.ai = brain.ai; G.player.bot = true;
    for (let f = 0; f < frames; f++) { G.player.hp = Math.max(G.player.hp, G.player.maxHp * 0.6); window.__step(1); }
  }, { opts, frames });
  await settle(p, 2);
  await p.screenshot({ path: `${outDir}/${file}` });
  await p.close();
  console.log('saved', file);
}

await menuShot(null, 'screenshot-1-lobby.png');
await menuShot('characters', 'screenshot-2-warriors.png');
await matchShot({ mode: 'surv', map: '0', bots: '0', hero: 'bear' }, 1500, 'screenshot-3-combat.png');
await menuShot('armory', 'screenshot-4-armory.png');
await matchShot({ mode: 'ffa', map: '3', bots: '5', hero: 'tiger' }, 1100, 'screenshot-5-arena.png');
await b.close(); srv.kill();
