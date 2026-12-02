// Scrapyard Skirmish room server.
// Players create a room (4-letter code), friends join with the code, the host picks
// the mode and bot count and starts. Each running match is simulated in its own worker
// thread; this process only relays inputs in and snapshots out.
import http from 'node:http';
import { Worker } from 'node:worker_threads';
import { WebSocketServer } from 'ws';

const PORT = +process.env.PORT || 8080;
const MAX_PLAYERS = 10;
const MAX_ROOMS = +process.env.MAX_ROOMS || 30;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O, easy to read out loud
const COLORS = ['#f2a93b', '#5cc46a', '#b36ae0', '#4ad3d3', '#f07ab0', '#e0d24a', '#e8564a', '#3d8bf0', '#ffffff', '#9aa3ad'];

const rooms = new Map();
let nextPid = 1;

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size, players: [...rooms.values()].reduce((a, r) => a + r.players.size, 0) }));
    return;
  }
  res.writeHead(200, { 'content-type': 'text/plain' });
  res.end('Scrapyard Skirmish game server\n');
});

const wss = new WebSocketServer({ server, maxPayload: 4096, perMessageDeflate: false });

function makeCode() {
  for (let n = 0; n < 50; n++) {
    let c = '';
    for (let i = 0; i < 4; i++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    if (!rooms.has(c)) return c;
  }
  return null;
}

const clean = (v, n) => String(v ?? '').replace(/[^\w .-]/g, '').trim().slice(0, n);
const send = (ws, msg) => { if (ws.readyState === 1) ws.send(typeof msg === 'string' ? msg : JSON.stringify(msg)); };

function roomState(room) {
  return {
    t: 'room', code: room.code, host: room.host, state: room.worker ? 'play' : 'lobby', cfg: room.cfg,
    players: [...room.players.values()].map((p) => ({ pid: p.pid, name: p.name, color: p.color, inMatch: !!p.inMatch })),
  };
}

function broadcast(room, msg) {
  const data = typeof msg === 'string' ? msg : JSON.stringify(msg);
  for (const p of room.players.values()) send(p.ws, data);
}

function pushRoom(room) {
  const st = roomState(room);
  for (const p of room.players.values()) send(p.ws, { ...st, you: p.pid });
}

function startMatch(room) {
  const players = [...room.players.values()].slice(0, MAX_PLAYERS);
  const bots = Math.max(0, Math.min(MAX_PLAYERS - players.length, room.cfg.bots));
  const w = new Worker(new URL('./room-worker.mjs', import.meta.url), {
    workerData: {
      mode: room.cfg.mode, map: room.cfg.map, bots, skill: room.cfg.skill, time: room.cfg.time,
      players: players.map((p) => ({ pid: p.pid, name: p.name, color: p.color, loadout: p.loadout, skin: p.skin })),
    },
  });
  room.worker = w;
  for (const p of players) p.inMatch = true;
  w.on('message', (m) => {
    if (typeof m === 'string') {
      for (const p of room.players.values()) if (p.inMatch) send(p.ws, m);
      return;
    }
    if (m.t === 'start') {
      room.roster = m.roster;
      for (const p of room.players.values()) if (p.inMatch) send(p.ws, { ...m, you: p.pid });
    } else if (m.t === 'rename') {
      broadcast(room, m);
    } else if (m.t === 'end') {
      broadcast(room, m);
      stopMatch(room);
    }
  });
  w.on('error', (e) => {
    console.error('room', room.code, 'worker error', e);
    broadcast(room, { t: 'err', msg: 'The match crashed. Back to the lobby.' });
    stopMatch(room);
  });
  w.on('exit', () => { if (room.worker === w) stopMatch(room); });
  pushRoom(room);
}

function stopMatch(room) {
  const w = room.worker;
  room.worker = null;
  room.roster = null;
  for (const p of room.players.values()) p.inMatch = false;
  if (w) w.terminate().catch(() => {});
  if (rooms.has(room.code)) pushRoom(room);
}

function leaveRoom(p) {
  const room = p.room;
  if (!room) return;
  room.players.delete(p.pid);
  if (room.worker && p.inMatch) room.worker.postMessage({ t: 'leave', pid: p.pid });
  p.room = null;
  p.inMatch = false;
  if (!room.players.size) {
    if (room.worker) room.worker.terminate().catch(() => {});
    rooms.delete(room.code);
    return;
  }
  if (room.host === p.pid) room.host = room.players.keys().next().value;
  pushRoom(room);
}

wss.on('connection', (ws) => {
  const p = { pid: nextPid++, ws, name: 'Player', color: COLORS[0], loadout: 'assault', room: null, inMatch: false, alive: true };
  ws.on('pong', () => { p.alive = true; });
  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    const room = p.room;
    switch (m.t) {
      case 'in':
        if (room && room.worker && p.inMatch) room.worker.postMessage({ ...m, pid: p.pid });
        break;
      case 'hello':
        p.name = clean(m.name, 12) || 'Player';
        p.color = /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : COLORS[0];
        p.loadout = clean(m.loadout, 10) || 'assault';
        p.skin = clean(m.skin, 12) || null;
        send(ws, { t: 'hi', pid: p.pid });
        if (room) pushRoom(room);
        break;
      case 'create': {
        if (room) leaveRoom(p);
        if (rooms.size >= MAX_ROOMS) { send(ws, { t: 'err', msg: 'Server is full. Try again soon.' }); break; }
        const code = makeCode();
        if (!code) { send(ws, { t: 'err', msg: 'Could not create a room.' }); break; }
        const r = { code, host: p.pid, players: new Map(), worker: null, roster: null, cfg: { mode: 'ffa', map: 0, bots: 3, skill: 1, time: 300 } };
        rooms.set(code, r);
        r.players.set(p.pid, p);
        p.room = r;
        pushRoom(r);
        break;
      }
      case 'join': {
        const code = clean(m.code, 4).toUpperCase();
        const r = rooms.get(code);
        if (!r) { send(ws, { t: 'err', msg: `No room called ${code}.` }); break; }
        if (r.players.size >= MAX_PLAYERS) { send(ws, { t: 'err', msg: 'That room is full (10 players).' }); break; }
        if (room && room !== r) leaveRoom(p);
        r.players.set(p.pid, p);
        p.room = r;
        pushRoom(r);
        break;
      }
      case 'cfg':
        if (!room || room.host !== p.pid || room.worker) break;
        if (m.mode === 'ffa' || m.mode === 'tdm') room.cfg.mode = m.mode;
        if (Number.isFinite(m.map)) room.cfg.map = Math.max(0, Math.min(9, m.map | 0));
        if (Number.isFinite(m.bots)) room.cfg.bots = Math.max(0, Math.min(9, m.bots | 0));
        if (Number.isFinite(m.skill)) room.cfg.skill = Math.max(0, Math.min(2, m.skill | 0));
        if (Number.isFinite(m.time)) room.cfg.time = Math.max(120, Math.min(900, m.time | 0));
        pushRoom(room);
        break;
      case 'start':
        if (!room || room.host !== p.pid || room.worker) break;
        startMatch(room);
        break;
      case 'leave':
        leaveRoom(p);
        send(ws, { t: 'left' });
        break;
      case 'ping':
        send(ws, { t: 'pong', c: m.c, s: Date.now() });
        break;
      default:
        break;
    }
  });
  ws.on('close', () => leaveRoom(p));
  ws.on('error', () => {});
});

// drop dead connections so their rooms free up
setInterval(() => {
  for (const ws of wss.clients) {
    const p = [...rooms.values()].flatMap((r) => [...r.players.values()]).find((x) => x.ws === ws);
    if (ws.isAlive === false) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
    ws.once('pong', () => { ws.isAlive = true; });
    if (p) p.alive = true;
  }
}, 15000);

server.listen(PORT, () => console.log(`Scrapyard Skirmish server on :${PORT}`));
