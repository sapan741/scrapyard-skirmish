// Player progression saved on the device: XP, level, rank, coins, unlocks, loadout and career stats.
import { store } from './util.js';
import { WEAPONS, RETIRED } from './config.js';

export const RANKS = [
  'Recruit', 'Private', 'Private First Class', 'Corporal', 'Sergeant', 'Staff Sergeant',
  'Sergeant First Class', 'Master Sergeant', 'Warrant Officer', 'Lieutenant', 'Captain',
  'Major', 'Lieutenant Colonel', 'Colonel', 'Brigadier', 'General',
];

// Coins needed to unlock each primary weapon. 0 = available from the start.
export const PRICES = { smg: 0, assault: 0, akm: 300, shotgun: 250, flamer: 400, sniper: 600, rail: 800, rocket: 1000 };

export const CATEGORIES = [
  { id: 'handguns', name: 'Handguns', keys: ['pistol'] },
  { id: 'smgs', name: 'SMGs', keys: ['smg'] },
  { id: 'rifles', name: 'Rifles', keys: ['assault', 'akm'] },
  { id: 'shotguns', name: 'Shotguns', keys: ['shotgun'] },
  { id: 'snipers', name: 'Snipers', keys: ['sniper'] },
  { id: 'special', name: 'Special', keys: ['rocket', 'flamer'] },
];

const DAILY_COINS = 100;

const DEFAULT = {
  xp: 0,
  coins: 150,
  matches: 0,
  wins: 0,
  kills: 0,
  deaths: 0,
  shots: 0,
  hits: 0,
  bestStreak: 0,
  survBest: 0,
  unlocked: ['smg', 'assault'],
  loadout: 'assault',
  lastDaily: '',
  passXp: 0,
  passClaimed: [],
  colors: [],
  trained: false,
  // who is playing and for how long (shown on the private admin page)
  joined: false,
  batch: '',
  firstSeen: 0,
  lastSeen: 0,
  visits: 0,
  playSec: 0,
  device: '',
  src: '',
  // Vanveer Cup: best Quick Play score and the score last accepted by the leaderboard
  cupBest: 0,
  cupKills: 0,
  cupSent: 0,
  savedAt: 0,
};

let P = Object.assign({}, DEFAULT, store.get('profile', {}));
if (RETIRED.includes(P.loadout)) P.loadout = 'assault';
if (!Array.isArray(P.unlocked)) P.unlocked = DEFAULT.unlocked.slice();
if (!Array.isArray(P.passClaimed)) P.passClaimed = [];
if (!Array.isArray(P.colors)) P.colors = [];
// carry over the survival best from earlier versions
P.survBest = Math.max(P.survBest || 0, store.get('survBest', 0));

let onSave = null;
export const setSaveHook = (fn) => { onSave = fn; };
const save = () => {
  P.savedAt = Date.now();
  store.set('profile', P);
  if (onSave) onSave();
};
// Replace the whole profile (used when the cloud copy is newer).
export function loadProfile(data) {
  P = Object.assign({}, DEFAULT, data || {});
  if (RETIRED.includes(P.loadout)) P.loadout = 'assault';
  if (!Array.isArray(P.unlocked)) P.unlocked = DEFAULT.unlocked.slice();
  if (!Array.isArray(P.passClaimed)) P.passClaimed = [];
  if (!Array.isArray(P.colors)) P.colors = [];
  store.set('profile', P);
}
export const profile = () => P;
export const touchProfile = () => save();
// Keep a change on this device only; it reaches the cloud with the next full save.
export const saveLocal = () => { P.savedAt = Date.now(); store.set('profile', P); };

export const xpForLevel = (lvl) => 100 + (lvl - 1) * 60;

export function levelInfo(xp = P.xp) {
  let lvl = 1;
  let rest = xp;
  while (rest >= xpForLevel(lvl)) {
    rest -= xpForLevel(lvl);
    lvl++;
  }
  return { level: lvl, into: rest, need: xpForLevel(lvl), rank: RANKS[Math.min(RANKS.length - 1, Math.floor((lvl - 1) / 3))] };
}

export const isUnlocked = (key) => key === 'pistol' || P.unlocked.includes(key);

export function unlock(key) {
  if (isUnlocked(key)) return true;
  const price = PRICES[key] ?? 0;
  if (P.coins < price) return false;
  P.coins -= price;
  P.unlocked.push(key);
  save();
  return true;
}

export function equip(key) {
  if (key === 'pistol' || !isUnlocked(key)) return false;
  P.loadout = key;
  save();
  return true;
}

const today = () => new Date().toISOString().slice(0, 10);
export const dailyReady = () => P.lastDaily !== today();
export function claimDaily() {
  if (!dailyReady()) return 0;
  P.lastDaily = today();
  P.coins += DAILY_COINS;
  save();
  return DAILY_COINS;
}

// Weapon stats normalised to 0..100 for the armory bars.
export function weaponStats(key) {
  const d = WEAPONS[key];
  const power = d.proj === 'flame' ? 45 : Math.min(100, Math.round(d.dmg * (d.pellets || 1)));
  const fire = Math.min(100, Math.round((1 / d.rate / (1 / 0.065)) * 100));
  const acc = d.hitscan ? 100 : Math.max(5, Math.round(100 * (1 - d.spread / 0.22)));
  const range = Math.min(100, Math.round((d.range / 2600) * 100));
  return [
    ['Power', power, String(power)],
    ['Fire rate', fire, String(fire)],
    ['Accuracy', acc, String(acc)],
    ['Clip size', Math.min(100, Math.round((d.mag / 40) * 100)), String(d.mag)],
    ['Range', range, `${Math.round(d.range / 10)} m`],
    ['Zoom', Math.round(Math.min(100, ((d.zoom || 1) - 1) / 2 * 100)), `${d.zoom || 1}x`],
  ];
}

// Apply a finished match. Returns what was earned for the results screen.
export function applyMatch(res) {
  if (res.mode === 'train') {
    // a one-time reward for finishing training; replays give nothing and count as no match
    const first = !P.trained;
    const before = levelInfo().level;
    const xp = first ? 100 : 0;
    const coins = first ? 150 : 0;
    P.trained = true;
    P.xp += xp;
    P.passXp += xp;
    P.coins += coins;
    save();
    return { xp, coins, won: true, levelUp: levelInfo().level > before ? levelInfo().level : 0 };
  }
  const me = res.rows.find((r) => r.you) || { kills: 0, deaths: 0, shots: 0, hits: 0, streak: 0 };
  let won = false;
  if (res.mode === 'ffa') won = res.rows[0] && res.rows[0].you;
  else if (res.mode === 'tdm') won = res.teamScore.A > res.teamScore.B;
  else if (res.mode === 'surv') won = !!res.won;
  const before = levelInfo().level;
  const xp = 20 + me.kills * 10 + (won ? 50 : 0) + (res.mode === 'surv' ? res.wave * 15 : 0);
  const coins = me.kills * 5 + (won ? 25 : 0) + (res.mode === 'surv' ? res.wave * 10 : 0);
  P.matches++;
  if (won) P.wins++;
  P.kills += me.kills;
  P.deaths += me.deaths;
  P.shots += me.shots || 0;
  P.hits += me.hits || 0;
  P.bestStreak = Math.max(P.bestStreak, me.streak || 0);
  if (res.mode === 'surv') P.survBest = Math.max(P.survBest, res.score);
  P.xp += xp;
  P.passXp += xp;
  P.coins += coins;
  save();
  const after = levelInfo().level;
  return { xp, coins, won, levelUp: after > before ? after : 0 };
}

export function resetProgress() {
  P = JSON.parse(JSON.stringify(DEFAULT));
  save();
}

// ---------- battle pass (free track) ----------
export const PASS_TIER_XP = 120;
export const PASS_COLORS = ['#e8564a', '#3d8bf0', '#ffffff', '#9aa3ad', '#2e3238', '#c08a4a', '#7fe0a0'];
export const PASS = (() => {
  const tiers = [];
  let ci = 0;
  const weapons = { 5: 'shotgun', 10: 'sniper', 20: 'rocket' };
  for (let t = 1; t <= 20; t++) {
    if (weapons[t]) tiers.push({ tier: t, kind: 'weapon', key: weapons[t] });
    else if (t % 3 === 0 && ci < PASS_COLORS.length) tiers.push({ tier: t, kind: 'color', color: PASS_COLORS[ci++] });
    else tiers.push({ tier: t, kind: 'coins', amount: 50 + Math.floor(t / 4) * 25 });
  }
  return tiers;
})();

export function passInfo() {
  const reached = Math.min(PASS.length, Math.floor(P.passXp / PASS_TIER_XP));
  const into = P.passXp - reached * PASS_TIER_XP;
  const claimable = PASS.filter((t) => t.tier <= reached && !P.passClaimed.includes(t.tier)).length;
  return { reached, into: reached >= PASS.length ? PASS_TIER_XP : into, need: PASS_TIER_XP, claimable };
}

export function claimTier(tier) {
  const t = PASS.find((x) => x.tier === tier);
  if (!t || P.passClaimed.includes(tier) || tier > passInfo().reached) return null;
  P.passClaimed.push(tier);
  if (t.kind === 'coins') P.coins += t.amount;
  else if (t.kind === 'color' && !P.colors.includes(t.color)) P.colors.push(t.color);
  else if (t.kind === 'weapon' && !P.unlocked.includes(t.key)) P.unlocked.push(t.key);
  save();
  return t;
}

export function claimAllTiers() {
  const got = [];
  for (const t of PASS) { const r = claimTier(t.tier); if (r) got.push(r); }
  return got;
}
