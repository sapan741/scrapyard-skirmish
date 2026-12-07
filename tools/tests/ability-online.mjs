// Online SKILL button: presses the ability while running and reports the cooldown the server sets.
// Same setup as prediction.mjs. Run: node tools/tests/ability-online.mjs 8092 tiger ShiftLeft
// own-hero ability under prediction: press the ability key while running and check corrections
import puppeteer from 'puppeteer-core';
const [port, skin, key] = [process.argv[2], process.argv[3], process.argv[4] || 'KeyE'];
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.setViewport({ width: 844, height: 390, deviceScaleFactor: 2 });
await p.goto(`http://127.0.0.1:8931/?server=ws://127.0.0.1:${port}`, { waitUntil: 'domcontentloaded' });
await new Promise(r => setTimeout(r, 2500)); await p.mouse.click(420, 200); await new Promise(r => setTimeout(r, 600));
await p.evaluate(async (skin) => { const N = await import('/js/net.js'); N.connect({ name: 'T', color: '#f2a93b', loadout: 'assault', skin });
  await new Promise(r => setTimeout(r, 1200)); N.createRoom(); await new Promise(r => setTimeout(r, 800)); N.setRoomCfg({ bots: 0, time: 300, map: 1 }); await new Promise(r => setTimeout(r, 400)); N.startRoom(); }, skin);
await new Promise(r => setTimeout(r, 4500));
await p.evaluate(() => { window.__rc = []; });
const fx = [];
for (let i = 0; i < 3; i++) {
  await p.keyboard.down(i % 2 ? 'KeyA' : 'KeyD'); await new Promise(r => setTimeout(r, 300));
  await p.keyboard.press(key); await new Promise(r => setTimeout(r, 900));
  fx.push(await p.evaluate(async () => { const { G } = await import('/js/state.js'); const s = G.player; return [+(s.abilityCD || 0).toFixed(1)]; }));
  await p.keyboard.up(i % 2 ? 'KeyA' : 'KeyD'); await new Promise(r => setTimeout(r, 2600));
}
const rc = await p.evaluate(() => window.__rc);
const m = rc.map(r => Math.hypot(r[1], r[2])).sort((a, b) => a - b);
console.log(skin, key, 'n', m.length, 'p50', m[m.length >> 1]?.toFixed(1), 'p95', m[Math.floor(m.length * 0.95)]?.toFixed(1), 'max', m[m.length - 1]?.toFixed(1), 'over 140', m.filter(x => x > 140).length, 'cooldown after press', JSON.stringify(fx), 'errors', errs.slice(0, 3));
await b.close();
