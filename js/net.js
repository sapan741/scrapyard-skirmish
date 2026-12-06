// Online play client. The server runs the authoritative match; this module sends the
// local player's input, rebuilds the world from 20 Hz snapshots, smooths other players
// by interpolating between snapshots, and replays the effects and sounds the server saw.
import { G, cam, resetWorld, message } from './state.js';
import { BODY, NADE_TYPES, MATCH, ONLINE_SPEED } from './config.js';
import { MAPS } from './maps.js';
import { makeSoldier, updateItems, announceKill } from './combat.js';
import { particle } from './fx.js';
import { thrusterFx } from './game.js';
import { Snd } from './audio.js';
import { clamp } from './util.js';
import { GAME_SERVER } from './net-config.js';

const INTERP = 0.085; // seconds other players are drawn behind the newest snapshot
const SEND_HZ = 30;

const listeners = new Set();
export const net = {
  ws: null, status: 'off', pid: 0, room: null, error: '', online: false,
  me: null, snaps: [], off: null, lastSend: 0, ping: 0,
};
const emit = () => listeners.forEach((f) => { try { f(net); } catch (e) { /* ignore */ } });
export const onNet = (f) => { listeners.add(f); return () => listeners.delete(f); };

export function serverUrl() {
  try {
    const q = new URLSearchParams(location.search).get('server');
    if (q) return q;
  } catch (e) { /* ignore */ }
  return GAME_SERVER;
}
export const netAvailable = () => !!serverUrl();

let hooks = { onStart() {}, onEnd() {} };
export function setNetHooks(h) { hooks = { ...hooks, ...h }; }

function send(m) { if (net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify(m)); }

let helloData = null;
export function connect(hello) {
  helloData = hello;
  if (net.ws && net.ws.readyState <= 1) { send({ t: 'hello', ...hello }); return; }
  const url = serverUrl();
  if (!url) { net.status = 'error'; net.error = 'Online play is not set up yet.'; emit(); return; }
  net.status = 'connecting';
  net.error = '';
  emit();
  let ws;
  try { ws = new WebSocket(url); } catch (e) { net.status = 'error'; net.error = 'Could not reach the game server.'; emit(); return; }
  net.ws = ws;
  ws.onopen = () => {
    net.status = 'online';
    send({ t: 'hello', ...helloData });
    emit();
    pingLoop();
  };
  ws.onclose = () => {
    const wasPlaying = net.online;
    net.status = net.status === 'error' ? 'error' : 'off';
    if (!net.error) net.error = wasPlaying ? 'Connection lost.' : '';
    net.ws = null;
    net.room = null;
    if (wasPlaying) leaveMatch();
    emit();
  };
  ws.onerror = () => { net.status = 'error'; net.error = 'Could not reach the game server.'; emit(); };
  ws.onmessage = (e) => onMessage(e.data);
}

let pingTimer = 0;
function pingLoop() {
  clearInterval(pingTimer);
  pingTimer = setInterval(() => send({ t: 'ping', c: performance.now() }), 2000);
  send({ t: 'ping', c: performance.now() });
}

export function disconnect() {
  clearInterval(pingTimer);
  if (net.ws) { try { net.ws.close(); } catch (e) { /* ignore */ } }
  net.ws = null;
  net.room = null;
  net.status = 'off';
  emit();
}

export const createRoom = () => send({ t: 'create' });
export const joinRoom = (code) => send({ t: 'join', code });
// big screen: follow a room's matches without playing
export const watchRoom = (code) => send({ t: 'watch', code });
export const setRoomCfg = (cfg) => send({ t: 'cfg', ...cfg });
export const startRoom = () => send({ t: 'start' });
export function leaveRoom() { send({ t: 'leave' }); net.room = null; emit(); }

function onMessage(data) {
  let m;
  try { m = JSON.parse(data); } catch (e) { return; }
  switch (m.t) {
    case 'hi': net.pid = m.pid; emit(); break;
    case 'room': net.room = m; net.error = ''; emit(); break;
    case 'left': net.room = null; emit(); break;
    case 'err': net.error = m.msg; emit(); break;
    case 'pong': net.ping = Math.round(performance.now() - m.c); emit(); break;
    case 'start': beginMatch(m); break;
    case 's': if (net.online) onSnap(m); break;
    case 'rename': { const s = G.soldiers.find((x) => x.id === m.id); if (s) s.name = m.name; break; }
    case 'end': if (net.online) finishMatch(m.res); break;
    default: break;
  }
}

// ---------- match ----------
const byId = new Map();

function beginMatch(m) {
  resetWorld();
  G.mode = m.mode;
  const mi = MAPS[+m.map] ? +m.map : 0;
  G.settings = { mode: m.mode, map: String(mi), speed: 'fast' };
  G.map = MAPS[mi];
  G.solids = G.map.solids;
  G.spots = G.map.spots.map((s) => ({ ...s, active: true, timer: 0 }));
  G.clock = MATCH.time;
  G.speed = ONLINE_SPEED;
  byId.clear();
  const spectate = !m.you;
  G.spectate = spectate;
  G.specTarget = null;
  G.specT = 0;
  G.watchCode = net.room ? net.room.code : '';
  G.player = null;
  for (const r of m.roster) {
    // pass the hero too: without it every fighter was drawn with the default (Langur) body
    const s = makeSoldier({ name: r.name, color: r.color, team: r.team, bot: r.bot, maxHp: r.maxHp, hero: r.skin, skin: r.skin });
    s.id = r.id;
    s.maxHp = r.maxHp;
    s.hp = r.maxHp;
    s.alive = false;
    s.remote = spectate || r.pid !== m.you;
    s.dual = false;
    G.soldiers.push(s);
    byId.set(r.id, s);
    if (!spectate && r.pid === m.you) G.player = s;
  }
  net.me = G.player;
  net.snaps = [];
  net.off = null;
  net.online = true;
  G.net = true;
  G.state = 'play';
  G.paused = false;
  cam.zoom = false;
  hooks.onStart();
}

function finishMatch(res) {
  net.online = false;
  const me = G.player;
  for (const r of res.rows) r.you = !!me && r.id === me.id;
  if (res.mode === 'ffa' && res.rows[0]) res.winner = res.rows[0].you ? 'You win' : `${res.rows[0].name} wins`;
  G.state = 'end';
  G.net = false;
  Snd.silence();
  hooks.onEnd(res);
}

export function leaveMatch() {
  if (!net.online && !G.net) return;
  net.online = false;
  G.net = false;
  leaveRoom();
}

const NT = NADE_TYPES;
function applySoldier(s, a, own) {
  const f = a[6];
  const wasAlive = s.alive;
  s.alive = !!(f & 1);
  s.onGround = !!(f & 2);
  const crouch = !!(f & 4);
  s.crouch = crouch;
  s.h = crouch ? BODY.CH : BODY.H;
  s.jetting = !!(f & 8);
  s.dual = !!(f & 16);
  const prevHp = s.hp;
  s.hp = a[7];
  s.fuel = a[8];
  s.thrust = a[9];
  s.thrustAng = a[10];
  s.lean = a[11];
  s.walk = a[12];
  s.cur = a[13];
  s.weapons = [a[14] ? { key: a[14][0], mag: a[14][1], res: a[14][2] } : null, a[15] ? { key: a[15][0], mag: a[15][1], res: a[15][2] } : null];
  s.reloadT = a[16];
  s.reloadT2 = a[17];
  s.fireCD = a[18];
  s.spawnProt = a[19];
  s.stunT = a[20];
  s.burnT = a[21];
  s.lastHurt = G.time - a[22];
  s.meleeAnim = a[23];
  s.kills = a[24];
  s.deaths = a[25];
  s.nades = { frag: a[26][0], prox: a[26][1], gas: a[26][2] };
  if (!own) s.nadeType = NT[a[27]] || 'frag';
  s.respawnT = a[28] < 0 ? Infinity : a[28];
  s.reloadDur = a[29];
  s.reloadDur2 = a[30];
  if (own && s.alive && wasAlive && s.hp < prevHp - 0.5) {
    G.hurtFlash = Math.min(0.6, G.hurtFlash + (prevHp - s.hp) / s.maxHp * 2.5);
    G.shake = Math.max(G.shake, 3);
  }
  if (own && !s.alive && wasAlive) G.shake = Math.max(G.shake, 8);
}

function onSnap(m) {
  const now = performance.now() / 1000;
  const off = now - m.rt / 1000;
  net.off = net.off == null ? off : Math.min(net.off + 0.002, off); // track the fastest delivery
  m.recv = now;
  net.snaps.push(m);
  if (net.snaps.length > 30) net.snaps.shift();
  const me = G.player;

  for (const a of m.S) {
    const s = byId.get(a[0]);
    if (!s) continue;
    applySoldier(s, a, s === me);
  }
  G.clock = m.clock;
  G.ending = m.ending;
  G.teamScore = { A: m.ts[0], B: m.ts[1] };
  G.bullets = m.B.map((b) => ({ x: b[0], y: b[1], vx: b[2], vy: b[3], kind: b[4], key: b[5], life: b[6], mx: b[7] ?? undefined, my: b[8] ?? undefined }));
  G.nades = m.N.map((n) => ({ x: n[0], y: n[1], vx: n[2], vy: n[3], type: n[4], spin: n[5], stuck: !!n[6], fuse: n[7] }));
  G.drops = m.D.map((d) => ({ key: d[0], x: d[1], y: d[2], vx: d[3], vy: d[4], life: 20 }));
  G.clouds = m.C.map((c) => ({ x: c[0], y: c[1], r: c[2], t: c[3], max: c[4] }));
  m.spots.forEach((v, i) => { if (G.spots[i]) G.spots[i].active = !!v; });

  for (const p of m.fx) particle(p);
  for (const [name, x] of m.snd) {
    const v = x == null ? 0.8 : clamp(1.05 - Math.abs(x - cam.x) / 1300, 0, 1);
    Snd.play(name, v, x);
  }
  const ev = m.ev;
  for (const f of ev.feed) {
    G.feed.push(f);
    if (G.feed.length > 6) G.feed.shift();
    if (me && f.vid === me.id) G.killer = byId.get(f.aid) || null;
    if (me && f.aid === me.id && f.vid !== me.id) announceKill(me, f.head);
  }
  for (const d of ev.dmg) {
    d.mine = !!me && d.by === me.id;
    G.dmgNums.push(d);
    if (d.mine && d.vid !== me.id) G.hitMark = d.head ? 0.3 : 0.18;
  }
  for (const b of ev.beams) G.beams.push(b);
  for (const c of ev.corpses) G.corpses.push(c);
  for (const t of ev.msgs) message(t.text, t.color, t.dur, t.size);
}

const lerpAng = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

// Position every soldier for this frame and send our input.
export function netFrame(dt) {
  if (!net.online) return;
  const now = performance.now() / 1000;
  G.time += dt * G.speed;
  const S = net.snaps;
  if (S.length) {
    const renderRt = (now - net.off) * 1000 - INTERP * 1000;
    let a = null;
    let b = null;
    for (let i = S.length - 1; i > 0; i--) {
      if (S[i - 1].rt <= renderRt) { a = S[i - 1]; b = S[i]; break; }
    }
    const newest = S[S.length - 1];
    const k = a ? clamp((renderRt - a.rt) / Math.max(1, b.rt - a.rt), 0, 1) : 1;
    const ia = a ? new Map(a.S.map((x) => [x[0], x])) : null;
    const ib = new Map((b || newest).S.map((x) => [x[0], x]));
    const age = Math.min(0.12, now - newest.recv);
    for (const s of G.soldiers) {
      if (s === G.player) {
        // our own soldier: newest state, nudged forward by its velocity for responsiveness
        const n = newest.S.find((x) => x[0] === s.id);
        if (n) { s.x = n[1] + n[3] * age; s.y = n[2] + n[4] * age; s.vx = n[3]; s.vy = n[4]; }
        continue;
      }
      const sb = ib.get(s.id);
      if (!sb) continue;
      const sa = ia && ia.get(s.id);
      if (sa && Math.hypot(sb[1] - sa[1], sb[2] - sa[2]) < 220) {
        s.x = sa[1] + (sb[1] - sa[1]) * k;
        s.y = sa[2] + (sb[2] - sa[2]) * k;
        s.aim = lerpAng(sa[5], sb[5], k);
      } else {
        s.x = sb[1];
        s.y = sb[2];
        s.aim = sb[5];
      }
      s.vx = sb[3];
      s.vy = sb[4];
      s.facing = Math.cos(s.aim) >= 0 ? 1 : -1;
    }
    if (G.player) G.player.facing = Math.cos(G.player.aim) >= 0 ? 1 : -1;
  }
  // move fast things between snapshots
  for (const b of G.bullets) { b.x += b.vx * dt * G.speed; b.y += b.vy * dt * G.speed; b.life -= dt * G.speed; }
  for (const n of G.nades) if (!n.stuck) { n.x += n.vx * dt * G.speed; n.y += n.vy * dt * G.speed; n.spin += dt * 8; }
  for (const c of G.clouds) c.t -= dt;
  updateItems(dt * G.speed); // corpses and dropped guns settle smoothly between snapshots
  // exhaust is tuned for the 120 Hz simulation step
  const reps = Math.max(1, Math.min(4, Math.round(dt * 120)));
  for (const s of G.soldiers) if (s.alive) for (let i = 0; i < reps; i++) thrusterFx(s);
  if (G.clock > 0 && !G.ending) G.clock = Math.max(0, G.clock - dt);
  sendInput(now);
}

function sendInput(now) {
  const p = G.player;
  if (!p || now - net.lastSend < 1 / SEND_HZ) return;
  net.lastSend = now;
  const I = p.in;
  send({
    t: 'in', mx: Math.round(I.mx * 100) / 100, jet: I.jet ? 1 : 0, cr: I.crouch ? 1 : 0, fire: I.fire ? 1 : 0, rep: I.rep ? 1 : 0,
    aim: Math.round(p.aim * 1000) / 1000, nt: NADE_TYPES.indexOf(p.nadeType),
    sw: I.swap ? 1 : 0, rl: I.reload ? 1 : 0, nd: I.nade ? 1 : 0, ml: I.melee ? 1 : 0, pk: I.pick ? 1 : 0,
  });
  I.swap = I.reload = I.nade = I.melee = I.pick = false;
}
