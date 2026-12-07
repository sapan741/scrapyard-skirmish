// Camera steadiness on a phone screen, offline, 60 fps stepped by hand.
// Run from the repo root: node tools/tests/camera.mjs . 8941 label "move,fire:shotgun,zoomfire:sniper"
// Camera steadiness on a phone: deterministic 60 fps, real map with bots, scripted sticks.
// Reports how much the world moves on screen frame to frame beyond smooth motion (jerk), screen shake, and zoom changes.
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
const [root, port, label] = [process.argv[2], +process.argv[3], process.argv[4] || ''];
const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await p.evaluateOnNewDocument(() => { let q = []; let now = 0; window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
  window.__step = (n = 1) => { for (let i = 0; i < n; i++) { now += 1000 / 60; const c = q; q = []; for (const f of c) { try { f(now); } catch (e) { console.error(e); } } } }; });
await p.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 2000));
for (let i = 0; i < 20; i++) { await p.evaluate(() => window.__step(2)); await new Promise((r) => setTimeout(r, 20)); }
const res = {};
for (const sc of (process.argv[5] || 'move,fire,zoomfire').split(',')) {
  res[sc] = await p.evaluate(async (sc) => {
    const { G, cam } = await import('/js/state.js'); const { startMatch } = await import('/js/game.js'); const ui = await import('/js/ui.js'); const inp = await import('/js/input.js');
    ui.showScreen(null); G.touch = true;
    Math.random = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
    startMatch({ name: 'You', mode: 'ffa', map: '1', bots: '4', skill: '1', color: '#f2a93b', speed: 'normal', hero: 'tiger' });
    for (let i = 0; i < 60; i++) window.__step(1);
    const gun = sc.split(':')[1] || 'assault'; const pl = G.player; pl.weapons[0] = { key: gun, mag: 30, res: 999 }; pl.cur = 0;
    cam.zoom = sc.startsWith('zoom');
    const L = inp.controlLayout(); const out = []; let t = 0;
    for (let f = 0; f < 900; f++) {
      t += 1 / 60;
      inp.sticks.L = { id: 1, ox: L.stickL.x, oy: L.stickL.y, x: L.stickL.x + Math.sign(Math.sin(t * 0.8)) * 40, y: L.stickL.y - (Math.sin(t * 1.7) > 0.2 ? 40 : 0), r: L.stickL.r };
      const reach = sc.startsWith('move') ? 18 : 40; // past 55% of the stick fires
      inp.sticks.R = { id: 2, ox: L.stickR.x, oy: L.stickR.y, x: L.stickR.x + Math.cos(t * 0.9) * reach, y: L.stickR.y + Math.sin(t * 0.9) * reach * 0.5, r: L.stickR.r };
      pl.hp = pl.maxHp; if (!pl.alive) { pl.alive = true; }
      const w = pl.weapons[pl.cur]; if (w) { w.mag = 30; }
      window.__step(1);
      out.push([cam.x * cam.scale, cam.y * cam.scale, G.shake * cam.scale, cam.scale, (pl.x + pl.w / 2 - cam.x) * cam.scale, (pl.y + pl.h / 2 - cam.y) * cam.scale]);
    }
    const jerk = []; const jx = []; const jy = []; const shake = []; const dscale = [];
    for (let i = 2; i < out.length; i++) {
      jerk.push(Math.hypot(out[i][0] - 2 * out[i - 1][0] + out[i - 2][0], out[i][1] - 2 * out[i - 1][1] + out[i - 2][1])); jx.push(Math.abs(out[i][0] - 2 * out[i - 1][0] + out[i - 2][0])); jy.push(Math.abs(out[i][1] - 2 * out[i - 1][1] + out[i - 2][1]));
      shake.push(out[i][2]); dscale.push(Math.abs(out[i][3] - out[i - 1][3]) / out[i][3] * 100);
    }
    const q = (a, x) => { const s = [...a].sort((m, n) => m - n); return s[Math.floor(x * (s.length - 1))]; };
    const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    return { camJerkP50: q(jerk, 0.5).toFixed(2), camJerkP95: q(jerk, 0.95).toFixed(2), camJerkMax: q(jerk, 1).toFixed(1), jxP99: q(jx, 0.99).toFixed(2), jyP99: q(jy, 0.99).toFixed(2), shakeP95: q(shake, 0.95).toFixed(2),
      shakeAvgPx: avg(shake).toFixed(2), shakeFramesOver1px: shake.filter((v) => v > 1).length,
      zoomChangeP99pct: q(dscale, 0.99).toFixed(2), heroOffAvg: avg(out.map((v) => Math.hypot(v[4], v[5]))).toFixed(0), heroOffMax: Math.max(...out.map((v) => Math.hypot(v[4], v[5]))).toFixed(0), scale: out[out.length - 1][3].toFixed(3) };
  }, sc);
}
for (const k in res) console.log(label, k, JSON.stringify(res[k]));
await b.close(); srv.kill();
