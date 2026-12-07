// Simulated phones: N rooms x P players. Each room's first player creates it, the rest join, the host starts.
// Every player sends input at 30 Hz and pings every 2 s. Reports snapshot rate, snapshot gaps and ping.
import { createRequire } from 'node:module';
const WebSocket = createRequire(new URL('../../server/package.json', import.meta.url))('ws');
const [url, rooms = 5, per = 10, secs = 40] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5]];
const ORIGIN = 'https://vanveer.in';
const stats = { snaps: 0, gaps: [], pings: [], errs: {}, started: 0, conns: 0, refused: 0 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function client(onMsg) {
  return new Promise((res) => {
    const ws = new WebSocket(url, { origin: ORIGIN, perMessageDeflate: false });
    ws.on('open', () => { stats.conns++; res(ws); });
    ws.on('error', () => { stats.refused++; res(null); });
    ws.on('message', (d) => { let m; try { m = JSON.parse(d); } catch (e) { m = null; } onMsg(ws, m, d); });
  });
}
const t0 = Date.now();
async function room(ri) {
  let code = null; const ready = [];
  const mk = async (i) => {
    let lastSnap = 0;
    const ws = await client((ws, m, raw) => {
      if (!m) return;
      if (m.t === 'room' && i === 0 && !code) code = m.code;
      if (m.t === 'err') stats.errs[m.msg] = (stats.errs[m.msg] || 0) + 1;
      if (m.t === 'start') stats.started++;
      if (m.t === 'pong') stats.pings.push(Date.now() - m.c);
      if (m.t === 's' || m.t === 'snap' || (typeof raw !== 'string' && raw.length > 200 && m.t !== 'room')) {
        const now = Date.now(); if (lastSnap && now - t0 > 8000) stats.gaps.push(now - lastSnap); lastSnap = now; stats.snaps++;
      }
    });
    if (!ws) return null;
    ws.send(JSON.stringify({ t: 'hello', name: `Bot${ri}_${i}`, color: '#f2a93b', loadout: 'assault', skin: 'langur' }));
    return ws;
  };
  const host = await mk(0); if (!host) return;
  host.send(JSON.stringify({ t: 'create' }));
  for (let k = 0; k < 50 && !code; k++) await sleep(100);
  if (!code) { stats.errs['no room code'] = (stats.errs['no room code'] || 0) + 1; return; }
  host.send(JSON.stringify({ t: 'cfg', bots: 0, time: 300 }));
  const all = [host];
  for (let i = 1; i < per; i++) { const ws = await mk(i); if (ws) { ws.send(JSON.stringify({ t: 'join', code })); all.push(ws); } }
  await sleep(500);
  host.send(JSON.stringify({ t: 'start' }));
  for (const ws of all) {
    let a = Math.random() * 6;
    const inp = setInterval(() => {
      if (ws.readyState !== 1) return;
      a += 0.05;
      ws.send(JSON.stringify({ t: 'in', mx: Math.round(Math.sin(a) * 100) / 100, jet: Math.sin(a * 0.7) > 0.3 ? 1 : 0, cr: 0, fire: Math.random() < 0.6 ? 1 : 0, rep: 1, aim: Math.round(a * 1000) / 1000, nt: 0, sw: 0, rl: 0, nd: Math.random() < 0.01 ? 1 : 0, ml: 0, pk: 0 }));
    }, 1000 / 30);
    const png = setInterval(() => ws.readyState === 1 && ws.send(JSON.stringify({ t: 'ping', c: Date.now() })), 2000);
    setTimeout(() => { clearInterval(inp); clearInterval(png); ws.close(); }, secs * 1000);
  }
}
const all = [];
for (let r = 0; r < rooms; r++) { all.push(room(r)); await sleep(60); }
await Promise.all(all);
await sleep(secs * 1000 + 500);
const q = (arr, p) => { if (!arr.length) return '-'; const s = [...arr].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const players = rooms * per;
console.log(JSON.stringify({ players, conns: stats.conns, refused: stats.refused, started: stats.started,
  snapsPerPlayerSec: +(stats.snaps / Math.max(1, stats.conns) / (secs - 2)).toFixed(1),
  gapP50: q(stats.gaps, 0.5), gapP99: q(stats.gaps, 0.99), gapMax: q(stats.gaps, 1), pingP50: q(stats.pings, 0.5), pingP95: q(stats.pings, 0.95), errs: stats.errs }));
process.exit(0);
