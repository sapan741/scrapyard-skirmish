// Live online check: a real match on vanveer.in through the live server (add ?b=N bots via the code).
// Run: node tools/tests/live-online.mjs tiger
import puppeteer from 'puppeteer-core';
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const args = ['--no-sandbox', '--ignore-certificate-errors'];
if (proxy) { const u = new URL(proxy); args.push(`--proxy-server=${u.protocol}//${u.host}`); }
const skin = process.argv[2] || 'tiger';
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args });
const p = await b.newPage();
const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
await p.setViewport({ width: 844, height: 390, deviceScaleFactor: 2 });
await p.goto('https://vanveer.in/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await new Promise((r) => setTimeout(r, 6000)); await p.mouse.click(420, 200); await new Promise((r) => setTimeout(r, 600));
const started = await p.evaluate(async (skin) => {
  const N = await import('/js/net.js');
  N.connect({ name: 'Check', color: '#f2a93b', loadout: 'assault', skin });
  for (let i = 0; i < 40 && N.net.status !== 'online'; i++) await new Promise(r => setTimeout(r, 250));
  N.createRoom(); await new Promise(r => setTimeout(r, 1200));
  N.setRoomCfg({ bots: +(new URLSearchParams(location.search).get('b') || 0), time: 120, map: 1 }); await new Promise(r => setTimeout(r, 500));
  N.startRoom(); await new Promise(r => setTimeout(r, 4000));
  return { status: N.net.status, online: N.net.online, room: N.net.room && N.net.room.code, err: N.net.error };
}, skin);
console.log('start', JSON.stringify(started));
await p.evaluate(async () => {
  const { G, cam } = await import('/js/state.js');
  window.__rec = [];
  const loop = () => { const s = G.player; if (s) window.__rec.push([performance.now(), s.x, s.y, cam.x, cam.y]); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
});
const key = async (k, ms) => { await p.keyboard.down(k); const tk = await p.evaluate(() => performance.now()); await new Promise(r => setTimeout(r, ms)); await p.keyboard.up(k); return tk; };
await new Promise(r => setTimeout(r, 400));
const tR = await key('KeyD', 1000); await new Promise(r => setTimeout(r, 600));
const tL = await key('KeyA', 1000); await new Promise(r => setTimeout(r, 600));
const tJ = await key('KeyW', 600); await new Promise(r => setTimeout(r, 800));
await p.keyboard.press('ShiftLeft'); await new Promise(r => setTimeout(r, 900));
const after = await p.evaluate(async () => { const { G } = await import('/js/state.js'); const N = await import('/js/net.js'); const s = G.player;
  return { abilityCD: +(s.abilityCD || 0).toFixed(1), ping: N.net.ping, alive: s.alive, snaps: N.net.snaps.length, rowLen: N.net.snaps.length ? N.net.snaps[N.net.snaps.length - 1].S[0].length : 0 }; });
const rec = await p.evaluate(() => window.__rec);
function resp(tk, axis) { const i0 = rec.findIndex(r => r[0] >= tk); if (i0 < 0) return 'n/a'; const base = rec[i0][axis]; const j = rec.findIndex((r, i) => i > i0 && Math.abs(r[axis] - base) > 2); return j < 0 ? 'none' : Math.round(rec[j][0] - tk) + ' ms'; }
const T0 = rec[0][0]; const jl = []; let jumps = 0; for (let i = 1; i < rec.length; i++) { const dsx = (rec[i][1] - rec[i][3]) - (rec[i - 1][1] - rec[i - 1][3]); const dsy = (rec[i][2] - rec[i][4]) - (rec[i - 1][2] - rec[i - 1][4]); if (Math.hypot(dsx, dsy) > 12) { jumps++; jl.push([Math.round(rec[i][0] - T0), Math.round(rec[i][0] - rec[i-1][0]), Math.round(dsx), Math.round(dsy), 'hero', Math.round(rec[i][1] - rec[i-1][1]), Math.round(rec[i][2] - rec[i-1][2]), 'cam', Math.round(rec[i][3] - rec[i-1][3]), Math.round(rec[i][4] - rec[i-1][4])]); } }
console.log('keys at', Math.round(tR - T0), Math.round(tL - T0), Math.round(tJ - T0), 'jumps [t, frame ms, dx, dy]', JSON.stringify(jl));
console.log('ping', after.ping, 'ms | response right', resp(tR, 1), 'left', resp(tL, 1), 'jet up', resp(tJ, 2), '| hero jumps on screen >12px:', jumps, 'of', rec.length, 'frames');
console.log('ability cooldown after SKILL press', after.abilityCD, '| snapshot row fields', after.rowLen, '| alive', after.alive);
await p.evaluate(async () => { const N = await import('/js/net.js'); N.leaveMatch(); N.disconnect(); });
console.log('errors', JSON.stringify(errs.slice(0, 6)));
await b.close();
