// Thrust Squad room server.
// Players create a room (4-letter code), friends join with the code, the host picks
// the mode and bot count and starts. Each running match is simulated in its own worker
// thread; this process only relays inputs in and snapshots out.
import http from 'node:http';
import { Worker } from 'node:worker_threads';
import { WebSocketServer } from 'ws';
import { createVerifier, newChallenge, requestHashFor } from './integrity.mjs';

const PORT = +process.env.PORT || 8080;
const MAX_PLAYERS = 10;
const MAX_ROOMS = +process.env.MAX_ROOMS || 30;
const MATCH_WAIT_MS = Math.max(1000, +process.env.MATCH_WAIT_MS || 10000);
const MATCH_MODES = {
  duel: { label: '1v1', mode: 'ffa', target: 2, time: 180, skill: 1 },
  tdm: { label: 'Team Battle', mode: 'tdm', target: 4, time: 240, skill: 1 },
};
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O, easy to read out loud
const COLORS = ['#f2a93b', '#5cc46a', '#b36ae0', '#4ad3d3', '#f07ab0', '#e0d24a', '#e8564a', '#3d8bf0', '#ffffff', '#9aa3ad'];

const rooms = new Map();
let nextPid = 1;
const integrity = createVerifier();

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    const queued = [...rooms.values()].filter((r) => r.publicQueue && !r.worker).reduce((a, r) => a + r.players.size, 0);
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size, players: [...rooms.values()].reduce((a, r) => a + r.players.size, 0), queued, integrity: integrity.stats }));
    return;
  }
  res.writeHead(200, { 'content-type': 'text/plain' });
  res.end('Thrust Squad game server\n');
});

// ---------- abuse limits ----------
// Only the game app may connect: the Android and iPhone apps load from localhost inside
// their web view. Websites anywhere else are turned away. Extra origins can be allowed
// with ALLOWED_ORIGINS (comma separated) for testing.
// Until launch the test website may also connect; remove it here to go app-only.
// The web portals below stay allowed after launch.
const EXTRA_ORIGINS = new Set(['https://sapan741.github.io', 'https://vanveer.in', 'https://www.vanveer.in', 'https://scrapyard-skirmish.web.app', ...String(process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean)]);
// Web game portals serve the game from their own subdomains: itch.io from
// html-classic.itch.zone, CrazyGames from <game>.game-files.crazygames.com.
const PORTAL_SUFFIXES = ['.itch.zone', '.crazygames.com'];
function originOk(origin) {
  if (!origin) return false;
  if (EXTRA_ORIGINS.has(origin)) return true;
  try {
    const u = new URL(origin);
    if (u.protocol === 'https:' && !u.port && PORTAL_SUFFIXES.some((s) => u.hostname.endsWith(s))) return true;
    return ['https:', 'http:', 'capacitor:', 'ionic:'].includes(u.protocol) && (u.hostname === 'localhost' || u.hostname === '127.0.0.1');
  } catch (e) {
    return false;
  }
}
// Phones on one venue Wi-Fi share a public address, so connection limit stays generous.
const MAX_PER_IP = +process.env.MAX_PER_IP || 64;
const MAX_ROOMS_PER_IP = +process.env.MAX_ROOMS_PER_IP || 2;
const MAX_QUEUE_ROOMS_PER_IP = +process.env.MAX_QUEUE_ROOMS_PER_IP || 1;
const MAX_WATCHERS = 5; // big-screen viewers per room
// Spectator mode is a backup, off unless the server is started with SPECTATE=1.
const SPECTATE = process.env.SPECTATE === '1';
const ALLOWED_LOADOUTS = new Set(['pistol', 'smg', 'assault', 'akm', 'shotgun', 'sniper', 'rocket', 'flamer']);
const ALLOWED_SKINS = new Set(['langur', 'bear', 'tiger', 'elephant', 'dragon', 'scorpion', 'centaur', 'rhino']);
const perIp = new Map();
const byWs = new Map();
// Fly.io passes the player's address in fly-client-ip (only trust it on Fly.io).
// On a self-hosted box behind Caddy, trust x-forwarded-for only from loopback.
const ipOf = (req) => {
  if (process.env.FLY_APP_NAME && req.headers['fly-client-ip']) return String(req.headers['fly-client-ip']);
  const local = /^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/.test(req.socket.remoteAddress || '');
  const fwd = local && req.headers['x-forwarded-for'];
  return String((fwd && fwd.split(',')[0].trim()) || req.socket.remoteAddress || '?');
};
function createdRoomsByIp(ip) {
  let n = 0;
  for (const r of rooms.values()) if (!r.publicQueue && r.creatorIp === ip) n++;
  return n;
}
function waitingQueueRoomsByIp(ip) {
  let n = 0;
  for (const r of rooms.values()) if (r.publicQueue && !r.worker && r.creatorIp === ip) n++;
  return n;
}

// Token buckets: game input arrives about 30 times a second, everything else is rare.
function bucket(rate, burst) {
  let tokens = burst;
  let last = Date.now();
  return () => {
    const now = Date.now();
    tokens = Math.min(burst, tokens + ((now - last) / 1000) * rate);
    last = now;
    if (tokens < 1) return false;
    tokens -= 1;
    return true;
  };
}

const wss = new WebSocketServer({
  server,
  maxPayload: 16384, // room for a Play Integrity token on 'create' and 'join'
  perMessageDeflate: false,
  verifyClient: ({ origin, req }, done) => {
    if (!originOk(origin)) { done(false, 403, 'Forbidden'); return; }
    if ((perIp.get(ipOf(req)) || 0) >= MAX_PER_IP) { done(false, 429, 'Too many connections'); return; }
    done(true);
  },
});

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
    publicQueue: room.publicQueue || null,
    players: [...room.players.values()].map((p) => ({ pid: p.pid, name: p.name, color: p.color, inMatch: !!p.inMatch })),
    watchers: room.watchers.size,
  };
}

function clearQueueTimer(room) {
  if (room.autoTimer) { clearTimeout(room.autoTimer); room.autoTimer = null; }
  room.autoStartAt = 0;
}

function pushQueue(room) {
  if (!room.publicQueue || room.worker) return;
  const spec = MATCH_MODES[room.publicQueue];
  if (!spec) return;
  const msg = { t: 'queue', mode: room.publicQueue, have: room.players.size, need: spec.target, endsAt: room.autoStartAt, code: room.code };
  for (const p of room.players.values()) send(p.ws, msg);
}

function broadcast(room, msg) {
  const data = typeof msg === 'string' ? msg : JSON.stringify(msg);
  for (const p of room.players.values()) send(p.ws, data);
  for (const p of room.watchers.values()) send(p.ws, data);
}

function pushRoom(room) {
  const st = roomState(room);
  for (const p of room.players.values()) send(p.ws, { ...st, you: p.pid });
  for (const p of room.watchers.values()) send(p.ws, { ...st, you: 0, watching: true });
}

function startMatch(room) {
  clearQueueTimer(room);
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
      for (const p of room.watchers.values()) send(p.ws, m);
      return;
    }
    if (m.t === 'start') {
      room.roster = m.roster;
      room.startMsg = m; // late big-screen viewers catch up from this
      for (const p of room.players.values()) if (p.inMatch) send(p.ws, { ...m, you: p.pid });
      for (const p of room.watchers.values()) send(p.ws, { ...m, you: 0 });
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
  room.startMsg = null;
  for (const p of room.players.values()) p.inMatch = false;
  if (w) w.terminate().catch(() => {});
  if (rooms.has(room.code)) pushRoom(room);
}

function leaveRoom(p) {
  const room = p.room;
  if (!room) return;
  if (p.watching) {
    room.watchers.delete(p.pid);
    p.room = null;
    p.watching = false;
    pushRoom(room);
    return;
  }
  room.players.delete(p.pid);
  if (room.worker && p.inMatch) room.worker.postMessage({ t: 'leave', pid: p.pid });
  p.room = null;
  p.inMatch = false;
  if (!room.players.size) {
    clearQueueTimer(room);
    if (room.worker) room.worker.terminate().catch(() => {});
    rooms.delete(room.code);
    for (const w of room.watchers.values()) { w.room = null; w.watching = false; send(w.ws, { t: 'left' }); }
    return;
  }
  if (room.host === p.pid) room.host = room.players.keys().next().value;
  if (room.publicQueue && !room.worker) pushQueue(room);
  else pushRoom(room);
}

// Play Integrity (Android app only). The token rides along on 'create' and 'join' as `it`.
// Log mode: the player goes straight in and the verdict is noted when Google answers.
// Enforce mode: a token that fails the check stops the create or join. Browsers send no token
// and are never held up or turned away.
function withIntegrity(p, m, scope, go) {
  const challenge = p.challenge;
  p.challenge = newChallenge();
  send(p.ws, { t: 'ic', ic: p.challenge });
  const token = typeof m.it === 'string' && m.it ? m.it : null;
  if (!integrity.enabled || !token) {
    if (integrity.enabled) integrity.verify(null, null).catch(() => {}); // counts players without a token
    go();
    return;
  }
  const check = integrity.verify(token, requestHashFor(challenge, scope)).then((r) => {
    p.integrity = r;
    console.log(`play-integrity ${integrity.mode} pid=${p.pid} ${scope} ${r.ok ? 'pass' : 'fail'} ${r.reasons.join(',')}`);
    return r;
  }).catch((e) => {
    console.error('play-integrity check error', e);
    return { allow: true };
  });
  if (!integrity.enforce) { go(); return; }
  p.verifying = true;
  check.then((r) => {
    if (p.ws.readyState !== 1) return;
    if (r.allow) go();
    else send(p.ws, { t: 'err', msg: 'This copy of the game could not be verified. Please install Vanveer from Google Play to play online.' });
  }).finally(() => { p.verifying = false; });
}

function createRoomFor(p) {
  if (p.room) leaveRoom(p);
  if (createdRoomsByIp(p.ip) >= MAX_ROOMS_PER_IP) { send(p.ws, { t: 'err', msg: 'Too many open rooms from this network right now.' }); return; }
  if (rooms.size >= MAX_ROOMS) { send(p.ws, { t: 'err', msg: 'All online rooms are busy right now. Try again in a few minutes.' }); return; }
  const code = makeCode();
  if (!code) { send(p.ws, { t: 'err', msg: 'Could not create a room.' }); return; }
  const r = { code, host: p.pid, creatorIp: p.ip, players: new Map(), watchers: new Map(), worker: null, roster: null, startMsg: null, cfg: { mode: 'ffa', map: 0, bots: 3, skill: 1, time: 300 } };
  rooms.set(code, r);
  r.players.set(p.pid, p);
  p.room = r;
  pushRoom(r);
}

function joinRoomFor(p, code) {
  const r = rooms.get(code);
  if (!r) { send(p.ws, { t: 'err', msg: `No room called ${code}.` }); return; }
  if (r.publicQueue) { send(p.ws, { t: 'err', msg: 'That match is public matchmaking and cannot be joined by code.' }); return; }
  if (r.players.size >= MAX_PLAYERS) { send(p.ws, { t: 'err', msg: 'That room is full (10 players).' }); return; }
  const room = p.room;
  if (room && (room !== r || p.watching)) leaveRoom(p);
  r.players.set(p.pid, p);
  p.room = r;
  pushRoom(r);
}

function queueMatchFor(p, qmode) {
  const spec = MATCH_MODES[qmode] || MATCH_MODES.duel;
  const key = MATCH_MODES[qmode] ? qmode : 'duel';
  if (p.room) leaveRoom(p);
  // Look for an open public lobby waiting for players in the same mode
  let r = null;
  for (const cand of rooms.values()) {
    if (cand.publicQueue === key && !cand.worker && cand.players.size > 0 && cand.players.size < spec.target) {
      r = cand;
      break;
    }
  }
  if (!r) {
    if (waitingQueueRoomsByIp(p.ip) >= MAX_QUEUE_ROOMS_PER_IP) { send(p.ws, { t: 'err', msg: 'Already searching for a match from this network.' }); return; }
    if (rooms.size >= MAX_ROOMS) { send(p.ws, { t: 'err', msg: 'All online rooms are busy right now. Try again in a few minutes.' }); return; }
    const code = makeCode();
    if (!code) { send(p.ws, { t: 'err', msg: 'Could not start matchmaking.' }); return; }
    const map = Math.floor(Math.random() * 5);
    r = {
      code, host: p.pid, creatorIp: p.ip, players: new Map(), watchers: new Map(), worker: null, roster: null, startMsg: null,
      publicQueue: key, autoStartAt: Date.now() + MATCH_WAIT_MS, autoTimer: null,
      cfg: { mode: spec.mode, map, bots: Math.max(0, spec.target - 1), skill: spec.skill, time: spec.time },
    };
    rooms.set(code, r);
    r.autoTimer = setTimeout(() => {
      if (!rooms.has(r.code) || r.worker || !r.players.size) { clearQueueTimer(r); return; }
      r.cfg.bots = Math.max(0, spec.target - r.players.size);
      startMatch(r);
    }, MATCH_WAIT_MS);
  }
  r.players.set(p.pid, p);
  p.room = r;
  if (r.players.size >= spec.target) {
    // Enough real players found — launch immediately with 0 bots!
    r.cfg.bots = 0;
    startMatch(r);
    return;
  }
  r.cfg.bots = Math.max(0, spec.target - r.players.size);
  pushQueue(r);
}

wss.on('connection', (ws, req) => {
  const ip = ipOf(req);
  perIp.set(ip, (perIp.get(ip) || 0) + 1);
  ws.isAlive = true;
  const p = {
    pid: nextPid++, ws, ip, name: 'Player', color: COLORS[0], loadout: 'assault', skin: null,
    room: null, inMatch: false, alive: true, authed: false, connectedAt: Date.now(),
    challenge: newChallenge(), integrity: null, verifying: false,
  };
  byWs.set(ws, p);
  ws.on('close', () => {
    byWs.delete(ws);
    const n = (perIp.get(ip) || 1) - 1;
    if (n > 0) perIp.set(ip, n);
    else perIp.delete(ip);
  });
  const inputOk = bucket(75, 110); // 30 a second plus extra sends when a stick or button changes
  const otherOk = bucket(4, 10);
  let dropped = 0;
  let lastCreate = 0;
  let lastJoin = 0;
  ws.on('pong', () => { ws.isAlive = true; p.alive = true; });
  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    // flood guard: drop excess messages, and cut off a client that keeps flooding
    if (!(m.t === 'in' ? inputOk() : otherOk())) {
      if (++dropped > 300) ws.terminate();
      return;
    }
    const room = p.room;
    switch (m.t) {
      case 'in':
        if (room && room.worker && p.inMatch) {
          room.worker.postMessage({
            t: 'in', pid: p.pid,
            q: Number.isFinite(m.q) ? m.q | 0 : undefined,
            mx: Number.isFinite(m.mx) ? Math.max(-1, Math.min(1, m.mx)) : 0,
            jet: !!m.jet, cr: !!m.cr, fire: !!m.fire, rep: !!m.rep,
            aim: Number.isFinite(m.aim) ? m.aim : undefined,
            nt: Number.isInteger(m.nt) ? m.nt : -1,
            sw: !!m.sw, rl: !!m.rl, nd: !!m.nd, ml: !!m.ml, pk: !!m.pk, ab: !!m.ab,
          });
        }
        break;
      case 'hello': {
        p.authed = true;
        p.name = clean(m.name, 12) || 'Player';
        p.color = /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : COLORS[0];
        const lo = typeof m.loadout === 'string' ? m.loadout.trim().toLowerCase() : '';
        p.loadout = ALLOWED_LOADOUTS.has(lo) ? lo : 'assault';
        const sk = typeof m.skin === 'string' ? m.skin.trim().toLowerCase() : '';
        p.skin = ALLOWED_SKINS.has(sk) ? sk : null;
        send(ws, { t: 'hi', pid: p.pid, ic: p.challenge }); // ic: Play Integrity challenge, ignored by older clients
        if (room) pushRoom(room);
        break;
      }
      case 'create': {
        if (p.verifying || Date.now() - lastCreate < 3000) break; // one new room every few seconds per player
        lastCreate = Date.now();
        withIntegrity(p, m, 'create', () => createRoomFor(p));
        break;
      }
      case 'queue': {
        if (p.verifying || Date.now() - lastCreate < 1500) break;
        lastCreate = Date.now();
        const qmode = m.mode === 'tdm' ? 'tdm' : 'duel';
        withIntegrity(p, m, 'queue', () => queueMatchFor(p, qmode));
        break;
      }
      case 'cancel_queue': {
        if (room && room.publicQueue && !room.worker) leaveRoom(p);
        send(ws, { t: 'queue_cancelled' });
        break;
      }
      case 'join': {
        if (p.verifying || Date.now() - lastJoin < 1500) break;
        lastJoin = Date.now();
        const code = clean(m.code, 4).toUpperCase();
        withIntegrity(p, m, code, () => joinRoomFor(p, code));
        break;
      }
      case 'watch': {
        if (!SPECTATE) { send(ws, { t: 'err', msg: 'Watching is not available.' }); break; }
        // a big screen follows a room's matches without taking a player slot
        const code = clean(m.code, 4).toUpperCase();
        const r = rooms.get(code);
        if (!r) { send(ws, { t: 'err', msg: `No room called ${code}.` }); break; }
        if (r.watchers.size >= MAX_WATCHERS) { send(ws, { t: 'err', msg: 'Too many screens are watching this room.' }); break; }
        if (room) leaveRoom(p);
        r.watchers.set(p.pid, p);
        p.room = r;
        p.watching = true;
        pushRoom(r);
        if (r.worker && r.startMsg) send(ws, { ...r.startMsg, you: 0 });
        break;
      }
      case 'cfg':
        if (!room || room.publicQueue || room.host !== p.pid || room.worker) break;
        if (m.mode === 'ffa' || m.mode === 'tdm') room.cfg.mode = m.mode;
        if (Number.isFinite(m.map)) room.cfg.map = Math.max(0, Math.min(4, m.map | 0));
        if (Number.isFinite(m.bots)) room.cfg.bots = Math.max(0, Math.min(9, m.bots | 0));
        if (Number.isFinite(m.skill)) room.cfg.skill = Math.max(0, Math.min(2, m.skill | 0));
        if (Number.isFinite(m.time)) room.cfg.time = Math.max(120, Math.min(900, m.time | 0));
        pushRoom(room);
        break;
      case 'start':
        if (!room || room.publicQueue || room.host !== p.pid || room.worker) break;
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

// drop dead or unauthenticated idle connections so their rooms free up
setInterval(() => {
  const now = Date.now();
  for (const ws of wss.clients) {
    const p = byWs.get(ws);
    if (p && !p.authed && now - p.connectedAt > 15000) { ws.terminate(); continue; }
    if (ws.isAlive === false) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 15000);

server.listen(PORT, () => console.log(`Thrust Squad server on :${PORT}, play integrity ${integrity.mode}`));
