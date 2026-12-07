// Live site check on a phone-sized screen: version, errors, hero size, jetpack, 6x zoom.
// Run: node tools/tests/live-check.mjs
// Live site on a phone-sized screen: loads clean, version, offline match with jetpack, zoom and camera checks.
import puppeteer from 'puppeteer-core';
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const args = ['--no-sandbox', '--ignore-certificate-errors'];
if (proxy) { const u = new URL(proxy); args.push(`--proxy-server=${u.protocol}//${u.host}`); }
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args });
const p = await b.newPage();
if (proxy) { const u = new URL(proxy); if (u.username) await p.authenticate({ username: decodeURIComponent(u.username), password: decodeURIComponent(u.password) }); }
const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
const failed = []; p.on('requestfailed', (r) => failed.push(r.url() + ' ' + (r.failure() || {}).errorText));
await p.setViewport({ width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await p.goto('https://vanveer.in/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await new Promise((r) => setTimeout(r, 6000));
const v = await p.evaluate(async () => (await import('/js/config.js')).VERSION);
console.log('live version', v);
await p.screenshot({ path: '/tmp/live-home.jpg', type: 'jpeg', quality: 70 });
// offline match on the live code
const r = await p.evaluate(async () => {
  const { G, cam } = await import('/js/state.js'); const { startMatch } = await import('/js/game.js'); const ui = await import('/js/ui.js'); const inp = await import('/js/input.js'); const C = await import('/js/config.js');
  ui.showScreen(null); G.touch = true;
  startMatch({ name: 'You', mode: 'ffa', map: '0', bots: '4', skill: '1', color: '#f2a93b', speed: 'normal', hero: 'tiger' });
  await new Promise((res) => setTimeout(res, 1500));
  const pl = G.player; const L = inp.controlLayout();
  const scale = cam.scale; const heroPct = (pl.h * cam.scale) / innerHeight * 100;
  // jetpack: push the left stick diagonally up-right (45 degrees) for 0.5 s from the ground
  for (let i = 0; i < 60 && !pl.onGround; i++) await new Promise((res) => setTimeout(res, 16));
  const y0 = pl.y; const t0 = performance.now(); let rose100 = null;
  inp.sticks.L = { id: 1, ox: L.stickL.x, oy: L.stickL.y, x: L.stickL.x + L.stickL.r * 0.6, y: L.stickL.y - L.stickL.r * 0.6, r: L.stickL.r };
  while (performance.now() - t0 < 700) { await new Promise((res) => setTimeout(res, 16)); if (rose100 == null && y0 - pl.y > 100) rose100 = Math.round(performance.now() - t0); }
  const jetted = pl.jetting || y0 - pl.y > 20; window.__jet = { rise: Math.round(y0 - pl.y), ceil: !!pl.hitCeil, x: Math.round(pl.x), y: Math.round(pl.y) };
  inp.sticks.L = null;
  // zoom with a sniper
  pl.weapons[0] = { key: 'sniper', mag: 5, res: 15 }; pl.cur = 0;
  cam.zoom = true; inp.sticks.R = { id: 2, ox: L.stickR.x, oy: L.stickR.y, x: L.stickR.x + L.stickR.r * 0.5, y: L.stickR.y, r: L.stickR.r };
  await new Promise((res) => setTimeout(res, 1500));
  const zScale = cam.scale; const heroScreenX = (pl.x + pl.w / 2 - cam.x) * cam.scale + innerWidth / 2;
  const btn = C.zoomOf('sniper');
  inp.sticks.R = null; cam.zoom = false;
  return { jet: window.__jet, scale: +scale.toFixed(3), heroPctOfScreen: +heroPct.toFixed(1), jetFired: jetted, rose100ms: rose100, zoomLevel: btn, zoomedOutBy: +(scale / zScale).toFixed(2), heroOnScreenWhenZoomed: heroScreenX > 0 && heroScreenX < innerWidth, heroX: Math.round(heroScreenX), fps: G.fps || null };
});
console.log(JSON.stringify(r));
await p.screenshot({ path: '/tmp/live-match.jpg', type: 'jpeg', quality: 70 });
console.log('errors', JSON.stringify(errs.slice(0, 8)));
console.log('failed requests', JSON.stringify(failed.slice(0, 8)));
await b.close();
