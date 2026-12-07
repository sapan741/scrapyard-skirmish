// Online own-hero prediction: stick-to-movement time and smoothness against a local server.
// Needs: python3 -m http.server 8931 (repo root), the server on 8090, and tools/tests/lagproxy.mjs 8092 8090 75.
// Run: node tools/tests/prediction.mjs 8092 tiger
import puppeteer from 'puppeteer-core';
const port = process.argv[2] || 8092; const skin = process.argv[3] || 'langur';
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.setViewport({ width: 844, height: 390, deviceScaleFactor: 2 });
await p.goto(`http://127.0.0.1:8931/?server=ws://127.0.0.1:${port}`, { waitUntil: 'domcontentloaded' });
await new Promise(r => setTimeout(r, 2500)); await p.mouse.click(420, 200); await new Promise(r => setTimeout(r, 600));
await p.evaluate(async (skin) => {
  const N = await import('/js/net.js');
  N.connect({ name: 'Tester', color: '#f2a93b', loadout: 'assault', skin: skin });
  await new Promise(r => setTimeout(r, 1200));
  N.createRoom(); await new Promise(r => setTimeout(r, 800));
  N.setRoomCfg({ bots: 0, time: 300, map: 1 }); await new Promise(r => setTimeout(r, 400));
  N.startRoom();
}, skin);
await new Promise(r => setTimeout(r, 4000));
// record per-frame hero position and camera while running right, stopping, running left
await p.evaluate(async () => {
  const { G, cam } = await import('/js/state.js');
  window.__rec = []; window.__G = G;
  const loop = () => { const s = G.player; if (s) window.__rec.push([performance.now(), s.x, s.y, cam.x, cam.y, s.alive ? 1 : 0]); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
});
const t0 = await p.evaluate(() => performance.now());
const key = async (k, ms) => { await p.keyboard.down(k); const tk = await p.evaluate(() => performance.now()); await new Promise(r => setTimeout(r, ms)); await p.keyboard.up(k); return tk; };
await new Promise(r => setTimeout(r, 500));
const tR = await key('KeyD', 1200);
await new Promise(r => setTimeout(r, 700));
const tL = await key('KeyA', 1200);
await new Promise(r => setTimeout(r, 500));
const tJ = await key('KeyW', 700);
await new Promise(r => setTimeout(r, 300)); await p.keyboard.down('KeyD'); await key('KeyW', 900); await p.keyboard.up('KeyD'); await new Promise(r => setTimeout(r, 200)); await p.keyboard.down('KeyA'); await key('KeyW', 500); await new Promise(r => setTimeout(r, 600)); await p.keyboard.up('KeyA');
await new Promise(r => setTimeout(r, 1200));
const rec = await p.evaluate(() => window.__rec); const rc = await p.evaluate(() => window.__rc || []); const mags = rc.filter(r => r[1] !== 'none').map(r => Math.hypot(r[1], r[2])).sort((a, b) => a - b); const T0 = rec[0][0]; console.log('big', JSON.stringify(rc.filter((r, i) => Math.hypot(r[1], r[2]) > 8 || (rc[i+1] && Math.hypot(rc[i+1][1], rc[i+1][2]) > 8)).map(r => [r[0] - Math.round(T0), ...r.slice(1)]))); console.log('keys', Math.round(tR - T0), Math.round(tL - T0), Math.round(tJ - T0)); console.log('acked', rc.filter(r => r[3]).length, '/', rc.length); console.log(skin, 'corrections n', mags.length, 'p50', mags[mags.length >> 1]?.toFixed(1), 'p95', mags[Math.floor(mags.length * 0.95)]?.toFixed(1), 'max', mags[mags.length - 1]?.toFixed(1), 'snaps', mags.filter(m => m > 140).length);
const ping = await p.evaluate(async () => (await import('/js/net.js')).net.ping);
// response: first frame after the key press with |dx| > 2 from position at press
function resp(tk, axis) {
  const i0 = rec.findIndex(r => r[0] >= tk); const base = rec[i0][axis];
  const j = rec.findIndex((r, i) => i > i0 && Math.abs(r[axis] - base) > 2);
  return j < 0 ? 'none' : Math.round(rec[j][0] - tk) + ' ms';
}
// smoothness: frame-to-frame change in hero screen x (hero - camera); jerk = second difference of world x
const sx = rec.map(r => r[1] - r[3]);
let big = 0, jerk = [], bigs = [];
for (let i = 2; i < rec.length; i++) {
  const v1 = rec[i][1] - rec[i - 1][1], v0 = rec[i - 1][1] - rec[i - 2][1];
  jerk.push(Math.abs(v1 - v0));
  if (Math.abs(sx[i] - sx[i - 1]) > 6) { big++; if (big < 12) bigs.push([Math.round(rec[i][0] - rec[0][0]), Math.round(rec[i][0] - rec[i-1][0]), Math.round(sx[i] - sx[i-1]), Math.round(rec[i][1] - rec[i-1][1]), Math.round(rec[i][3] - rec[i-1][3])]); }
}
jerk.sort((a, b) => a - b);
console.log('ping', ping, 'frames', rec.length);
console.log('response right', resp(tR, 1), 'left', resp(tL, 1), 'jet up', resp(tJ, 2));
console.log('hero x jerk p50/p95/p99', jerk[jerk.length >> 1].toFixed(2), jerk[Math.floor(jerk.length * 0.95)].toFixed(2), jerk[Math.floor(jerk.length * 0.99)].toFixed(2), 'screen jumps >6px', big, JSON.stringify(bigs));
console.log('errors', errs.slice(0, 5));
await b.close();
