// Online screen: connect, create or join a room by code, see who is in, and (host) set
// up and start the match.
import { net, onNet, connect, createRoom, findMatch, cancelMatch, joinRoom, watchRoom, setRoomCfg, startRoom, leaveRoom, netAvailable } from './net.js';
import { showScreen, currentScreen, toast } from './ui.js';
import { escapeHtml, safeColor } from './util.js';
import { SPECTATE_ENABLED } from './config.js';
import { Snd } from './audio.js';

const $ = (id) => document.getElementById(id);

// A game portal can supply its own invite link for a room code (CrazyGames does).
export const inviteHooks = { link: null };

export function initOnlineUI({ settings, loadout }) {
  const hello = () => ({ name: settings.name || 'Player', color: settings.color, loadout: loadout(), skin: settings.skin });
  helloFn = hello;

  $('online-btn').addEventListener('click', () => {
    if (!netAvailable()) { $('ol-status').textContent = 'Online play is coming soon.'; return; }
    connect(hello());
  });
  let queueMode = 'duel';
  const qSeg = $('ol-qmode');
  if (qSeg) {
    qSeg.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      queueMode = b.dataset.qmode === 'tdm' ? 'tdm' : 'duel';
      qSeg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      Snd.play('ui', 0.6);
    });
  }
  if ($('ol-find')) {
    $('ol-find').addEventListener('click', () => {
      Snd.play('ui', 0.9);
      connect(hello());
      whenOnline(() => findMatch(queueMode));
    });
  }
  if ($('ol-qcancel')) {
    $('ol-qcancel').addEventListener('click', () => { Snd.play('ui', 0.7); cancelMatch(); });
  }
  $('ol-create').addEventListener('click', () => { Snd.play('ui', 0.8); connect(hello()); whenOnline(createRoom); });
  const join = () => {
    const code = $('ol-code').value.trim().toUpperCase();
    if (code.length !== 4) { toast('Enter the 4-letter room code'); return; }
    Snd.play('ui', 0.8);
    connect(hello());
    whenOnline(() => joinRoom(code));
  };
  $('ol-join').addEventListener('click', join);
  $('ol-watch').hidden = !SPECTATE_ENABLED;
  $('ol-watch').addEventListener('click', () => {
    const code = $('ol-code').value.trim().toUpperCase();
    if (code.length !== 4) { toast('Enter the 4-letter room code to watch'); return; }
    startWatching(code);
  });
  $('ol-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); });
  $('ol-code').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  $('ol-leave').addEventListener('click', () => { Snd.play('ui', 0.8); leaveRoom(); });
  $('ol-start').addEventListener('click', () => { Snd.play('ui', 1); startRoom(); });
  $('ol-share').addEventListener('click', () => {
    const code = net.room && net.room.code;
    if (!code) return;
    let url = `${location.origin}${location.pathname}`;
    if (inviteHooks.link) { try { url = inviteHooks.link(code) || url; } catch (e) { /* keep the plain link */ } }
    const text = `Join my Vanveer room: ${code}\n${url}`;
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast('Copied invite')).catch(() => toast(`Room code ${code}`));
    else toast(`Room code ${code}`);
  });
  document.querySelectorAll('#ol-cfg .seg[data-olk]').forEach((seg) => {
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || !isHost()) return;
      const k = seg.dataset.olk;
      setRoomCfg({ [k]: k === 'skill' || k === 'map' ? +b.dataset.v : b.dataset.v });
    });
  });
  const bots = (d) => { if (isHost()) setRoomCfg({ bots: Math.max(0, Math.min(9, net.room.cfg.bots + d)) }); };
  $('ol-bots-dn').addEventListener('click', () => bots(-1));
  $('ol-bots-up').addEventListener('click', () => bots(1));

  onNet(render);
  render(net);
}

const isHost = () => !!(net.room && net.room.host === net.room.you);

let pending = null;
function whenOnline(fn) {
  if (net.status === 'online') { fn(); return; }
  pending = fn;
}

let qTimer = 0;
function stopQueueTick() { if (qTimer) { clearInterval(qTimer); qTimer = 0; } }
function updateQueueView(q) {
  const sec = Math.max(0, Math.ceil((q.endsAt - Date.now()) / 1000));
  const label = q.mode === 'tdm' ? '2v2 Team Battle' : '1v1 Duel';
  if ($('ol-qtitle')) $('ol-qtitle').textContent = `Finding ${label}…`;
  if ($('ol-qcount')) $('ol-qcount').textContent = `${q.have} / ${q.need} real player${q.need > 1 ? 's' : ''} — starting with bots in ${sec}s`;
  const pct = Math.max(0, Math.min(100, ((10000 - Math.max(0, q.endsAt - Date.now())) / 10000) * 100));
  if ($('ol-qbar')) $('ol-qbar').style.width = `${pct}%`;
}

function render(n) {
  if (n.status === 'online' && pending) { const f = pending; pending = null; f(); }
  const q = n.queue;
  const room = n.room;
  const st = $('ol-status');
  st.classList.toggle('err', !!n.error);
  $('ol-offline').classList.toggle('hidden', !(n.error && !room && !q));
  if (n.error) st.textContent = n.error;
  else if (n.status === 'connecting') st.textContent = 'Connecting to the game server...';
  else if (n.status === 'online' && !room && !q) st.textContent = 'Find a live match instantly, or create a private room.';
  else st.textContent = '';
  $('ol-ping').textContent = n.status === 'online' && n.ping ? `${n.ping} ms` : '';
  if ($('ol-searching')) {
    $('ol-searching').classList.toggle('hidden', !q);
    if (q) {
      updateQueueView(q);
      if (!qTimer) qTimer = setInterval(() => { if (net.queue) updateQueueView(net.queue); else stopQueueTick(); }, 200);
    } else {
      stopQueueTick();
    }
  }
  $('ol-entry').classList.toggle('hidden', !!(room || q));
  $('ol-room').classList.toggle('hidden', !room);
  if (!room) return;
  const host = !room.watching && room.host === room.you;
  $('ol-roomcode').textContent = room.code;
  $('ol-players').innerHTML = room.players.map((p) => `<div class="ol-player"><i style="background:${safeColor(p.color)}"></i><span>${escapeHtml(p.name)}${p.pid === room.you ? ' (you)' : ''}</span>${p.pid === room.host ? '<em>Host</em>' : ''}</div>`).join('');
  const c = room.cfg;
  document.querySelectorAll('#ol-cfg .seg[data-olk]').forEach((seg) => {
    const v = String(c[seg.dataset.olk]);
    seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
  });
  const maxBots = Math.max(0, 10 - room.players.length);
  $('ol-bots').textContent = Math.min(c.bots, maxBots);
  $('ol-cfg').classList.toggle('locked', !host);
  $('ol-start').classList.toggle('hidden', !host);
  const total = room.players.length + Math.min(c.bots, maxBots);
  $('ol-share').classList.toggle('hidden', !!room.watching);
  $('ol-wait').textContent = room.watching
    ? (room.state === 'play' ? 'A match is running. It will show here in a moment.' : 'Watching on the big screen. The match appears here when the host starts it.')
    : room.state === 'play'
    ? 'A match is running. You will join the next one.'
    : host ? `${room.players.length} player${room.players.length > 1 ? 's' : ''} + ${Math.min(c.bots, maxBots)} bots (${total} total). Start when everyone is in.`
      : 'Waiting for the host to start the match.';
  $('ol-start').disabled = room.state === 'play';
}

// Big screen: follow a room's matches (vanveer.in/?watch=ABCD opens straight into this).
let helloFn = null;
export function startWatching(code) {
  if (!SPECTATE_ENABLED || !helloFn || !netAvailable()) return;
  showOnlineScreen();
  connect(helloFn());
  whenOnline(() => watchRoom(code));
}

// Straight into a room from outside the menus (a portal's invite or instant multiplayer):
// join the room with that code, or create a new private room when there is no code.
export function quickRoom(code) {
  if (!helloFn || !netAvailable()) return false;
  showOnlineScreen();
  if (code && net.room && net.room.code === code) return true;
  if (net.room) leaveRoom();
  connect(helloFn());
  whenOnline(() => (code ? joinRoom(code) : createRoom()));
  return true;
}

export function showOnlineScreen() {
  if (currentScreen() !== 'online') showScreen('online');
}
