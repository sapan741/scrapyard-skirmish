// CrazyGames portal: only the CrazyGames build loads this (index.html has data-portal="crazygames"
// and the SDK script). It reports loading and gameplay, follows the site's mute setting, keeps
// progress in the CrazyGames data module, shows the player's CrazyGames username, and links
// online rooms to CrazyGames invites and instant multiplayer. Without the SDK every call does nothing.
import { store } from './util.js';
import { Snd } from './audio.js';
import { Theme } from './music.js';
import { net, onNet } from './net.js';
import { inviteHooks } from './online-ui.js';

const KEYS = ['ssk_profile', 'ssk_settings', 'ssk_muted', 'ssk_musicVol', 'ssk_survBest'];
const MAX_PLAYERS = 10;
let SDK = null;
let ready = false;

const safe = (f) => { if (!ready) return undefined; try { return f(); } catch (e) { return undefined; } };
const cleanCode = (v) => String(v || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

export const CG = {
  get on() { return ready; },
  loadingStart() { safe(() => SDK.game.loadingStart()); },
  loadingStop() { safe(() => SDK.game.loadingStop()); },
  gameplay(playing) { safe(() => (playing ? SDK.game.gameplayStart() : SDK.game.gameplayStop())); },
  happytime() { safe(() => SDK.game.happytime()); },
  // what brought the player here: a friend's invite (a room code) or the Multiplayer page
  launch() {
    if (!ready) return null;
    const code = cleanCode(safe(() => SDK.game.getInviteParam('roomId')) || (safe(() => SDK.game.inviteParams) || {}).roomId);
    if (code.length === 4) return { code };
    if (safe(() => SDK.game.isInstantMultiplayer)) return { code: '' };
    return null;
  },
};

function withTimeout(p, ms) {
  return Promise.race([p, new Promise((resolve, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);
}

// Progress: every save also goes to the CrazyGames data module (synced to the account when the
// player is logged in). A newer copy there (another device) is taken on start, then the page reloads once.
function syncData() {
  const data = SDK.data;
  if (!data) return;
  const local = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const savedAt = (raw) => { try { return (JSON.parse(raw) || {}).savedAt || 0; } catch (e) { return 0; } };
  const remoteProfile = data.getItem('ssk_profile');
  const localProfile = local('ssk_profile');
  if (remoteProfile && (!localProfile || savedAt(remoteProfile) > savedAt(localProfile) + 5000)) {
    let reloaded = false;
    try { reloaded = sessionStorage.getItem('ssk_cg_restored') === '1'; } catch (e) { /* no session storage */ }
    if (!reloaded) {
      for (const k of KEYS) {
        const v = data.getItem(k);
        if (v != null) { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }
      }
      try { sessionStorage.setItem('ssk_cg_restored', '1'); } catch (e) { /* no session storage */ }
      location.reload();
      return true;
    }
  } else {
    for (const k of KEYS) {
      const v = local(k);
      if (v != null && data.getItem(k) !== v) data.setItem(k, v);
    }
  }
  store.mirror = (k, v) => { try { data.setItem(k, v); } catch (e) { /* over the size limit */ } };
  return false;
}

// The site's mute (for example while an ad plays) wins over the game's own sound setting.
function applySettings(s) {
  const mute = !!(s && s.muteAudio);
  Snd.setPlatformMuted(mute);
  if (mute) Theme.stop();
}

// Online rooms: tell CrazyGames which room the player is in so friends can join from its
// invite button and party features; clear it when the player leaves.
function followRooms() {
  // the invite link is made when the player enters a room, ready for the Share button
  let shown = '';
  let link = '';
  inviteHooks.link = (code) => (code === shown && link) || SDK.game.inviteLink({ roomId: code });
  let joinable = null;
  onNet((n) => {
    const room = n.room && !n.room.watching ? n.room : null;
    if (!room) {
      if (shown) {
        safe(() => SDK.game.leftRoom());
        safe(() => SDK.game.hideInviteButton());
        shown = '';
        link = '';
        joinable = null;
      }
      return;
    }
    const open = room.players.length < MAX_PLAYERS;
    if (room.code !== shown) {
      if (shown) safe(() => SDK.game.leftRoom());
      shown = room.code;
      joinable = open;
      safe(() => SDK.game.updateRoom({ roomId: room.code, isJoinable: open, inviteParams: { roomId: room.code } }));
      safe(() => SDK.game.showInviteButton({ roomId: room.code }));
      link = safe(() => SDK.game.inviteLink({ roomId: room.code })) || '';
    } else if (open !== joinable) {
      joinable = open;
      safe(() => SDK.game.updateRoom({ isJoinable: open, inviteParams: { roomId: room.code } }));
    }
  });
}

// onName(username): show the CrazyGames username in game. onJoin(code): a friend's invite was
// accepted while the game is already open.
export async function initCrazyGames({ onName, onJoin }) {
  const sdk = window.CrazyGames && window.CrazyGames.SDK;
  if (!sdk) return CG;
  try {
    await withTimeout(sdk.init(), 6000);
  } catch (e) {
    return CG;
  }
  if (sdk.environment !== 'crazygames' && sdk.environment !== 'local') return CG;
  SDK = sdk;
  ready = true;
  safe(() => { if (syncData()) ready = false; });
  if (!ready) return CG; // reloading with the newer saved progress
  applySettings(safe(() => SDK.game.settings));
  safe(() => SDK.game.addSettingsChangeListener(applySettings));
  safe(() => followRooms());
  safe(() => SDK.game.addJoinRoomListener((p) => {
    const code = cleanCode(p && p.roomId);
    if (code.length === 4 && onJoin) onJoin(code);
  }));
  if (safe(() => SDK.user.isUserAccountAvailable)) {
    try {
      const user = await SDK.user.getUser();
      if (user && user.username && onName) onName(user.username);
    } catch (e) { /* not logged in */ }
    safe(() => SDK.user.addAuthListener((u) => { if (u && u.username && onName) onName(u.username); }));
  }
  return CG;
}
