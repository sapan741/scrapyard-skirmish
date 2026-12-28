// Menu screens: loading, lobby, armory, profile, settings.
import { G, view } from './state.js';
import { MAPS } from './maps.js';
import { ROCK, CAVE } from './terrain.js';
import { WEAPONS, PLAYER_COLORS, VERSION, HEROES, BUILT_HEROES, HERO_ORDER, MOVE_TYPES, DEFAULT_HERO, heroOf } from './config.js';
import { escapeHtml, safeColor } from './util.js';
import { Snd } from './audio.js';
import { drawHero, drawHeroShowcase, triggerShowcase, drawGunIcon, setMenuSkin } from './render.js';
import { IMG, CHARS, CHAR_NAMES } from './sprites.js';
import { DEFAULT_CONTROLS, controlLayout } from './input.js';
import { profile, levelInfo, isUnlocked, unlock, equip, PRICES, CATEGORIES, weaponStats, dailyReady, claimDaily, resetProgress, PASS, passInfo, claimTier, claimAllTiers, touchProfile } from './meta.js';

const $ = (id) => document.getElementById(id);
const SCREENS = ['loading', 'menu', 'armory', 'characters', 'pass', 'profile', 'settings', 'editor', 'online'];
let current = 'loading';
let settings = null;
let onPlay = null;
let onTrain = null;
const PRIVACY_URL = 'https://vanveer.in/privacy.html';
let saveSettings = () => {};
let activeTab = 'rifles';
let viewHeroId = DEFAULT_HERO;
let lastTickT = 0;

export function currentScreen() { return current; }

// ---------- controls ----------
export function ensureControls(settings) {
  const c = Object.assign({}, DEFAULT_CONTROLS, settings.controls || {});
  c.layout = Object.assign({}, c.layout || {});
  // layout v2 moved every default position; drop positions saved against the old one
  if (!c.layoutVer || c.layoutVer < 2) { c.layout = {}; c.layoutVer = 2; }
  // v3 moved the pick-up button to the bottom centre
  if (c.layoutVer < 3) { delete c.layout.pick; c.layoutVer = 3; }
  // v4 moved the health and gun boxes to the corners and every button around them
  if (c.layoutVer < 4) { c.layout = {}; c.layoutVer = 4; }
  settings.controls = c;
  G.controls = c;
  return c;
}

const editor = { work: null, sel: 'melee', drag: null };
export const editorState = () => editor;

let histPushed = false;
let onboardTimer = 0;
let onboardShown = false;

export function showScreen(id) {
  if (id !== 'menu' && onboardTimer) { clearTimeout(onboardTimer); onboardTimer = 0; }
  current = id;
  fitGen++;
  for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id);
  if (id !== 'loading' && id !== 'menu' && id !== 'none' && typeof history !== 'undefined' && !histPushed) {
    try { history.pushState({ scr: id }, ''); histPushed = true; } catch (e) { /* ignore */ }
  }
  if (id === 'menu') { refreshLobby(); refreshCupTile(); }
  if (id === 'armory') renderArmory();
  if (id === 'characters') { viewHeroId = heroOf(settings.hero || settings.skin).id; triggerShowcase('idle', viewHeroId); renderCharacters(); }
  if (id === 'profile') renderProfile();
  if (id === 'settings') syncSettings();
  if (id === 'pass') renderPass();
}

export function goBack() {
  if (!$('feedback').classList.contains('hidden')) { $('feedback').classList.add('hidden'); return true; }
  if (!$('help').classList.contains('hidden')) { $('help').classList.add('hidden'); return true; }
  if (!$('mappick').classList.contains('hidden')) { $('mappick').classList.add('hidden'); return true; }
  if (!$('cup').classList.contains('hidden')) { $('cup').classList.add('hidden'); return true; }
  if (!$('join').classList.contains('hidden')) {
    if (joinNext) {
      joinNext = null;
      $('join').classList.add('hidden');
    } else if (profile().joined) {
      $('join').classList.add('hidden');
    }
    return true;
  }
  if (current === 'editor') { Snd.play('ui', 0.8); closeEditor(false); return true; }
  if (current !== 'menu' && current !== 'loading' && current !== 'none') {
    Snd.play('ui', 0.8);
    showScreen('menu');
    return true;
  }
  return false;
}

export function hideScreens() {
  for (const s of SCREENS) $(s).classList.add('hidden');
  $('help').classList.add('hidden');
  current = 'none';
}

let toastT = 0;
export function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.add('hidden'), 1800);
}

// ---------- canvases ----------
const fitCache = new WeakMap();
let fitGen = 1;
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('resize', () => { fitGen++; });
  window.addEventListener('orientationchange', () => { fitGen++; });
}
function fit(c) {
  let meta = fitCache.get(c);
  if (!meta || meta.gen !== fitGen || !meta.w || !meta.h) {
    const r = c.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    meta = {
      gen: fitGen,
      w: Math.round(r.width * view.DPR),
      h: Math.round(r.height * view.DPR),
      g: c.getContext('2d'),
    };
    fitCache.set(c, meta);
  }
  const { w, h, g } = meta;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  g.setTransform(1, 0, 0, 1, 0, 0);
  return { g, w, h };
}

function paintGun(c, key) {
  const f = fit(c);
  if (f) drawGunIcon(f.g, f.w, f.h, key);
}

// Original supply-crate icon for the daily reward tile.
function paintCrate(c, open) {
  const f = fit(c);
  if (!f) return;
  const { g, w, h } = f;
  g.clearRect(0, 0, w, h);
  const s = Math.min(w / 64, h / 50);
  g.save();
  g.translate(w / 2, h / 2 + 4 * s);
  g.scale(s, s);
  if (open) {
    const gl = g.createRadialGradient(0, -8, 0, 0, -8, 26);
    gl.addColorStop(0, 'rgba(255,220,120,0.9)');
    gl.addColorStop(1, 'rgba(255,220,120,0)');
    g.fillStyle = gl;
    g.fillRect(-30, -36, 60, 50);
  }
  const body = g.createLinearGradient(0, -12, 0, 18);
  body.addColorStop(0, '#5f6b4a');
  body.addColorStop(1, '#343b28');
  g.fillStyle = body;
  g.fillRect(-24, -10, 48, 28);
  g.fillStyle = '#7a8760';
  g.fillRect(-26, -16, 52, 8);
  g.fillStyle = '#2a2f22';
  g.fillRect(-24, -2, 48, 3);
  g.fillStyle = '#c9cfd6';
  g.fillRect(-26, -16, 5, 34);
  g.fillRect(21, -16, 5, 34);
  g.fillStyle = '#f2a93b';
  g.fillRect(-5, -6, 10, 10);
  g.strokeStyle = 'rgba(0,0,0,0.6)';
  g.lineWidth = 1.2;
  g.strokeRect(-24, -10, 48, 28);
  g.strokeRect(-26, -16, 52, 8);
  g.restore();
}

// Called every frame while a menu screen is visible.
export function tickUI(t) {
  const dt = lastTickT ? Math.min(0.05, Math.max(0.001, t - lastTickT)) : 1 / 60;
  lastTickT = t;
  if (current === 'menu') {
    const f = fit($('hero'));
    if (f) drawHero(f.g, f.w, f.h, settings.color, t, true);
    const a = fit($('avatar-mini'));
    if (a) drawHero(a.g, a.w, a.h * 1.08, settings.color, t * 0.4);
    const ta = fit($('tile-avatar'));
    if (ta) drawHero(ta.g, ta.w, ta.h * 1.1, settings.color, t * 0.5);
  } else if (current === 'characters') {
    const f = fit($('char-stage'));
    if (f) drawHeroShowcase(f.g, f.w, f.h, viewHeroId, settings.color, t, dt);
  } else if (current === 'profile') {
    const f = fit($('profile-hero'));
    if (f) drawHero(f.g, f.w, f.h, settings.color, t);
  }
}

function paintHeroHead(cv, id) {
  if (!cv) return;
  const f = cv.id === 'tile-chars' ? fit(cv) : null;
  const g = f ? f.g : cv.getContext('2d');
  const w = f ? f.w : cv.width;
  const h = f ? f.h : cv.height;
  g.clearRect(0, 0, w, h);
  const im = IMG[`${id}.head`];
  if (im && !im.stub && im.naturalWidth) {
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    const k = Math.min((w - 4) / im.naturalWidth, (h - 4) / im.naturalHeight);
    const dw = im.naturalWidth * k;
    const dh = im.naturalHeight * k;
    g.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }
}

function selectHero(id) {
  const h = HEROES[id];
  if (!h || !h.built) return;
  settings.hero = h.id;
  settings.skin = h.id;
  setMenuSkin(h.id);
  saveSettings();
  Snd.init();
  Snd.sample(`hero-${h.id}`, 0.9);
  renderChars();
  refreshLobby();
}

// ---------- lobby ----------
function refreshLobby() {
  const P = profile();
  const h = heroOf(settings.hero || settings.skin);
  setMenuSkin(h.id);
  $('train-badge').classList.toggle('hidden', !!P.trained);
  const L = levelInfo();
  $('pc-name').textContent = settings.name || 'Player';
  $('pc-rank').textContent = `${h.name} - ${L.rank}`;
  $('pc-level').textContent = L.level;
  $('pc-xp').style.width = `${Math.round((L.into / L.need) * 100)}%`;
  document.querySelectorAll('#coin-count, .coin-count').forEach((el) => { el.textContent = P.coins.toLocaleString('en-US'); });
  // the lobby box shows the gun from the Armory; the hero's own weapon is on the Characters screen
  const gunKey = WEAPONS[P.loadout] ? P.loadout : 'pistol';
  $('loadout-name').textContent = WEAPONS[gunKey].name;
  // modes hidden on the home screen, or a lost mode, fall back to Quick Play
  if (!document.querySelector(`.mode[data-mode="${settings.mode}"]:not([hidden])`)) settings.mode = document.querySelector('.mode[data-mode]:not([hidden])').dataset.mode;
  document.querySelectorAll('.mode').forEach((b) => b.classList.toggle('on', b.dataset.mode === settings.mode));
  const pi = passInfo();
  $('tile-pass-tier').textContent = pi.reached;
  $('pass-badge').textContent = pi.claimable;
  $('pass-badge').classList.toggle('hidden', !pi.claimable);
  const ready = dailyReady();
  $('daily-badge').classList.toggle('hidden', !ready);
  $('daily-label').textContent = ready ? 'Free reward' : 'Come back tomorrow';
  requestAnimationFrame(() => {
    paintHeroHead($('tile-chars'), h.id);
    paintGun($('loadout-gun'), WEAPONS[profile().loadout] ? profile().loadout : 'pistol');
    paintGun($('tile-gun'), WEAPONS[profile().loadout] ? profile().loadout : 'pistol');
    paintCrate($('tile-crate'), ready);
  });
}

// ---------- armory ----------
function renderArmory() {
  const P = profile();
  document.querySelectorAll('.coin-count').forEach((el) => { el.textContent = P.coins.toLocaleString('en-US'); });
  $('armory-tabs').innerHTML = CATEGORIES.map((c) => `<button type="button" role="tab" data-tab="${c.id}" class="${c.id === activeTab ? 'on' : ''}">${c.name}</button>`).join('');
  const cat = CATEGORIES.find((c) => c.id === activeTab) || CATEGORIES[0];
  $('armory-cards').innerHTML = cat.keys.map((k) => {
    const d = WEAPONS[k];
    // three numbers are enough to compare guns at a glance
    const stats = weaponStats(k)
      .filter(([label]) => ['Power', 'Fire rate', 'Range'].includes(label))
      .map(([label, pct, val]) => `<div class="statrow"><span>${label}</span><div class="statbar"><i style="width:${Math.max(4, pct)}%"></i></div><b>${escapeHtml(val)}</b></div>`)
      .join('');
    let act;
    let tag;
    if (P.loadout === k) {
      tag = 'Equipped';
      act = '<button class="act done" type="button" disabled>Equipped</button>';
    } else if (isUnlocked(k)) {
      tag = 'Unlocked';
      act = `<button class="act equip" type="button" data-equip="${k}">Equip</button>`;
    } else {
      tag = 'Locked';
      const poor = P.coins < PRICES[k] ? ' poor' : '';
      act = `<button class="act buy${poor}" type="button" data-buy="${k}"><i class="coin"></i>Unlock ${PRICES[k]}</button>`;
    }
    return `<div class="card${P.loadout === k ? ' equipped' : ''}"><h4>${d.name}</h4><div class="tag ${tag.toLowerCase()}">${tag}</div><canvas data-gun="${k}"></canvas>${stats}${act}</div>`;
  }).join('');
  requestAnimationFrame(() => document.querySelectorAll('#armory-cards canvas[data-gun]').forEach((c) => paintGun(c, c.dataset.gun)));
}

// ---------- characters showcase ----------
const ABILITY_SFX = {
  vault_slam: 'slam',
  earthen_brace: 'brace',
  pounce: 'pounce',
  stampede: 'stampede',
  cinder_swoop: 'swoop',
  pincer_snare: 'snare',
  war_horn: 'warhorn',
  bulwark: 'bulwark',
};

function renderCharacters() {
  const roster = $('char-roster');
  if (!roster) return;
  const h = heroOf(viewHeroId);
  const curHero = heroOf(settings.hero || settings.skin).id;
  if (!roster.children.length) {
    roster.innerHTML = BUILT_HEROES.map((id) => {
      const hr = HEROES[id];
      return `<button type="button" class="char-tab" data-hero="${hr.id}" aria-label="${escapeHtml(hr.name)}" title="${escapeHtml(hr.name)}"><canvas width="96" height="96"></canvas></button>`;
    }).join('');
  }
  for (const el of roster.querySelectorAll('.char-tab')) {
    const id = el.dataset.hero;
    el.classList.toggle('on', id === h.id);
    paintHeroHead(el.querySelector('canvas'), id);
  }
  const eq = $('char-equip');
  if (eq) {
    const isSel = h.id === curHero;
    eq.textContent = isSel ? `${h.name} selected` : `Choose ${h.name}`;
    eq.classList.toggle('is-sel', isSel);
    eq.disabled = isSel;
  }
  const w = WEAPONS[h.weapon];
  const mt = MOVE_TYPES[h.moveType] || MOVE_TYPES.fly;
  const stats = [
    ['Health', Math.round((h.hp / 145) * 100), `${h.hp}`],
    ['Speed', Math.round((h.speed / 245) * 100), `${h.speed}`],
    ['Fuel', Math.round((h.fuel / 150) * 100), `${h.fuel}`],
  ].map(([l, pct, v]) => `<div class="statrow"><span>${l}</span><div class="statbar"><i style="width:${Math.max(8, Math.min(100, pct))}%"></i></div><b>${escapeHtml(v)}</b></div>`).join('');
  $('char-info-card').innerHTML = `
    <div class="char-head"><h3>${escapeHtml(h.name)}</h3><span class="char-pill">${escapeHtml(h.role)}</span></div>
    ${stats}
    <div class="char-line"><canvas id="char-weapon-cv"></canvas><span><small>Weapon</small><b>${escapeHtml(w.name)}</b></span></div>
    <div class="char-line"><span class="char-sp">${h.ability.cd}s</span><span><small>Special</small><b>${escapeHtml(h.ability.name)}</b></span></div>
  `;
  requestAnimationFrame(() => paintGun($('char-weapon-cv'), h.weapon));
}

// ---------- profile ----------
function renderProfile() {
  const P = profile();
  const L = levelInfo();
  document.querySelectorAll('.coin-count').forEach((el) => { el.textContent = P.coins.toLocaleString('en-US'); });
  $('pname').value = settings.name;
  $('pf-level').textContent = L.level;
  $('pf-rank').textContent = L.rank;
  $('pf-xp').style.width = `${Math.round((L.into / L.need) * 100)}%`;
  $('pf-xptext').textContent = `${L.into} / ${L.need} XP to level ${L.level + 1}`;
  const kd = P.deaths ? (P.kills / P.deaths).toFixed(2) : P.kills.toFixed(2);
  const acc = P.shots ? `${Math.round((100 * P.hits) / P.shots)}%` : '-';
  const rows = [
    ['Matches', P.matches], ['Wins', P.wins], ['Kills', P.kills], ['Deaths', P.deaths],
    ['K/D', kd], ['Accuracy', acc], ['Best streak', P.bestStreak],
  ];
  $('pf-stats').innerHTML = rows.map(([l, v]) => `<div class="stat"><small>${l}</small><b>${escapeHtml(String(v))}</b></div>`).join('');
  renderChars();
  const all = PLAYER_COLORS.concat(P.colors.filter((c) => !PLAYER_COLORS.includes(c)));
  $('colors').innerHTML = all.map((c) => {
    const sc = safeColor(c);
    return `<button type="button" data-v="${sc}" style="background:${sc}" aria-label="Colour ${sc}" class="${c === settings.color ? 'on' : ''}"></button>`;
  }).join('');
}

// ---------- battle pass ----------
function rewardLabel(t) {
  if (t.kind === 'coins') return `${t.amount} coins`;
  if (t.kind === 'color') return 'Soldier colour';
  return `${WEAPONS[t.key].name} unlock`;
}

function renderPass() {
  const P = profile();
  const pi = passInfo();
  document.querySelectorAll('.coin-count').forEach((el) => { el.textContent = P.coins.toLocaleString('en-US'); });
  $('pass-tier').textContent = pi.reached;
  $('pass-xp').style.width = `${Math.round((pi.into / pi.need) * 100)}%`;
  $('pass-xptext').textContent = pi.reached >= PASS.length ? 'Pass complete' : `${pi.into} / ${pi.need} XP to tier ${pi.reached + 1}`;
  $('pass-claim-all').disabled = !pi.claimable;
  $('pass-track').innerHTML = PASS.map((t) => {
    const claimed = P.passClaimed.includes(t.tier);
    const ready = !claimed && t.tier <= pi.reached;
    const state = claimed ? 'claimed' : ready ? 'ready' : 'locked';
    let icon;
    if (t.kind === 'coins') icon = '<i class="big-coin"></i>';
    else if (t.kind === 'color') icon = `<i class="swatch" style="background:${safeColor(t.color)}"></i>`;
    else icon = `<canvas data-gun="${t.key}"></canvas>`;
    const btn = claimed ? 'Claimed' : ready ? 'Claim' : 'Locked';
    return `<div class="tier ${state}"><span class="tnum">Tier ${t.tier}</span><div class="reward">${icon}</div><span class="rlabel">${rewardLabel(t)}</span><button type="button" data-tier="${t.tier}" ${ready ? '' : 'disabled'}>${btn}</button></div>`;
  }).join('');
  requestAnimationFrame(() => document.querySelectorAll('#pass-track canvas[data-gun]').forEach((c) => paintGun(c, c.dataset.gun)));
  const first = document.querySelector('#pass-track .tier.ready') || document.querySelectorAll('#pass-track .tier')[Math.max(0, pi.reached - 1)];
  if (first) first.scrollIntoView({ block: 'nearest', inline: 'center' });
}

// ---------- settings ----------
function syncSettings() {
  const c = settings.controls;
  document.querySelectorAll('#settings .seg[data-ctl]').forEach((seg) => {
    seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === String(c[seg.dataset.ctl])));
  });
  document.querySelectorAll('#settings .seg[data-key]').forEach((seg) => {
    seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === String(settings[seg.dataset.key])));
  });
  $('menu-mute').textContent = Snd.userMuted ? 'Off' : 'On';
  $('menu-mute').classList.toggle('on', !Snd.userMuted);
}

// ---------- loading ----------
const TIPS = [
  'Push the left stick up to fire your jetpack.',
  'Crouch to shrink your hitbox and steady your aim.',
  'Headshots deal extra damage. The sniper doubles it.',
  'Mines stick to walls and wait for enemies.',
  'Health comes back on its own if you avoid damage for a few seconds.',
  'Unlock new weapons in the Armory with the coins you earn.',
];

export function runLoading(steps, done) {
  showScreen('loading');
  let i = 0;
  const start = performance.now();
  const total = steps.length;
  $('load-tip').textContent = TIPS[(Math.random() * TIPS.length) | 0];
  const fill = $('load-fill');
  const next = () => {
    if (i < total) {
      let r = null;
      try { r = steps[i](); } catch (e) { /* asset warm-up is best effort */ }
      i++;
      if (r && r.then) { r.then(next, next); return; }
    }
    const elapsed = performance.now() - start;
    const k = Math.min(i / total, elapsed / 1400);
    fill.style.width = `${Math.round(k * 100)}%`;
    if (k >= 1) { setTimeout(done, 150); return; }
    setTimeout(next, 30);
  };
  next();
}

// ---------- wiring ----------
// ---------- account ----------
let canGoogle = () => true;
let acctMode = 'signin'; // 'signin' | 'signup' | 'forgot'
let acctBusy = false;

function setAcctMsg(text, kind = '') {
  const el = $('acct-msg');
  if (!el) return;
  el.textContent = text || '';
  el.className = `acct-msg${kind ? ` ${kind}` : ''}`;
  el.classList.toggle('hidden', !text);
}

function syncAcctForm() {
  const tabs = $('acct-tabs');
  const pass = $('acct-pass');
  const submit = $('acct-submit');
  const forgot = $('acct-forgot');
  const back = $('acct-back-login');
  if (!submit) return;
  if (tabs) {
    tabs.querySelectorAll('[data-acct-mode]').forEach((b) => {
      b.classList.toggle('on', b.dataset.acctMode === acctMode);
      b.disabled = acctBusy;
    });
  }
  if (pass) {
    pass.classList.toggle('hidden', acctMode === 'forgot');
    pass.autocomplete = acctMode === 'signup' ? 'new-password' : 'current-password';
    pass.disabled = acctBusy;
  }
  if ($('acct-email')) $('acct-email').disabled = acctBusy;
  if (forgot) {
    forgot.classList.toggle('hidden', acctMode !== 'signin');
    forgot.disabled = acctBusy;
  }
  if (back) {
    back.classList.toggle('hidden', acctMode !== 'forgot');
    back.disabled = acctBusy;
  }
  const gBtn = $('acct-google');
  if (gBtn) gBtn.disabled = acctBusy;
  const oBtn = $('acct-out');
  if (oBtn) oBtn.disabled = acctBusy;
  const oyBtn = $('acct-out-yes');
  if (oyBtn) oyBtn.disabled = acctBusy;
  const onBtn = $('acct-out-no');
  if (onBtn) onBtn.disabled = acctBusy;
  if (!acctBusy) {
    if (submit) submit.disabled = false;
    submit.textContent = acctMode === 'signup' ? 'Create Account' : acctMode === 'forgot' ? 'Send Reset Link' : 'Sign in with Email';
    if (gBtn) gBtn.textContent = 'Continue with Google';
    if (oBtn) oBtn.textContent = 'Sign out';
    if (oyBtn) oyBtn.textContent = 'Sign out';
  }
}

function renderAccount(st) {
  const box = $('account');
  if (!box) return;
  box.classList.toggle('hidden', !st.enabled);
  if (!st.enabled) return;
  const u = st.user;
  const signedIn = !!(u && !u.guest);
  // Game portals embed the game in a frame where Google's popup is blocked; the Android app
  // signs in natively instead (see cloud.js), when that build has the sign-in plugin.
  const portal = !!document.documentElement.dataset.portal;
  const native = portal || !canGoogle();
  let msg;
  if (st.error && !u) msg = 'Cloud save is offline. Progress is kept on this device.';
  else if (!u) msg = 'Connecting...';
  else if (u.guest && st.lost) msg = 'You were signed out on this device. Sign in again to load your saved progress.';
  else if (u.guest && native) msg = `Playing as <b>guest</b>. Progress is backed up to the cloud for this ${document.documentElement.dataset.portal ? 'browser' : 'install'}.`;
  else if (u.guest) msg = 'Playing as <b>guest</b>. Progress is backed up, but sign in to keep it if you change or reset your phone.';
  else msg = `Signed in as <b>${escapeHtml(u.email || u.name || 'player')}</b>. Progress syncs across your devices.`;
  if (st.syncing) msg += ' Syncing...';
  $('acct-status').innerHTML = msg;
  const guestUI = $('acct-guest-ui');
  const signedUI = $('acct-signed-ui');
  if (guestUI) guestUI.classList.toggle('hidden', signedIn);
  if (signedUI) signedUI.classList.toggle('hidden', !signedIn);
  if (signedIn && $('acct-out-confirm')) $('acct-out-confirm').classList.add('hidden');
  $('acct-google').classList.toggle('hidden', native || signedIn);
  const tabs = $('acct-tabs');
  const form = $('acct-form');
  if (tabs) tabs.classList.toggle('hidden', portal || signedIn);
  if (form) form.classList.toggle('hidden', portal || signedIn);
  syncAcctForm();
}

export function initUI(opts) {
  settings = opts.settings;
  onPlay = opts.onPlay;
  onTrain = opts.onTrain;
  saveSettings = opts.save;

  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { Snd.init(); Snd.play('ui', 0.8); showScreen(b.dataset.go); }));
  $('profile-card').addEventListener('click', () => { Snd.init(); showScreen('profile'); });
  $('settings-btn').addEventListener('click', () => { Snd.init(); showScreen('settings'); });

  // a mode button picks the mode and goes straight to the map picker
  // (the Online button shares the look but opens its own screen)
  document.querySelectorAll('.mode[data-mode]').forEach((b) => b.addEventListener('click', () => {
    settings.mode = b.dataset.mode;
    saveSettings();
    Snd.init();
    Snd.play('ui', 0.8);
    refreshLobby();
    openMapPick();
  }));
  $('battle').addEventListener('click', () => { Snd.init(); Snd.play('ui', 0.8); askName(openMapPick); });
  // Online also needs a name: ask first, then carry on to the online screen.
  $('online-btn').addEventListener('click', (e) => {
    if (profile().joined) return;
    e.stopImmediatePropagation();
    Snd.init();
    askName(() => showScreen('online'));
  }, true);
  cupApi = opts.cloud || null;
  $('cup-tile').addEventListener('click', () => { Snd.init(); Snd.play('ui', 0.8); openCup(); });
  $('cup-close').addEventListener('click', () => { Snd.play('ui', 0.8); $('cup').classList.add('hidden'); });
  // shown on the Online screen when the server is full or unreachable: play against bots instead
  $('ol-offline').addEventListener('click', () => {
    Snd.play('ui', 0.8);
    settings.mode = 'surv';
    saveSettings();
    askName(openMapPick);
  });
  $('cup-play').addEventListener('click', () => {
    Snd.play('ui', 0.8);
    $('cup').classList.add('hidden');
    settings.mode = 'surv';
    saveSettings();
    askName(openMapPick);
  });
  $('join-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('join-name').value.replace(/[^\w .-]/g, '').trim().slice(0, 12);
    if (name.length < 2) {
      $('join-err').hidden = false;
      $('join-err').classList.remove('hidden');
      $('join-name').focus();
      return;
    }
    $('join-err').hidden = true;
    $('join-err').classList.add('hidden');
    settings.name = name;
    const P = profile();
    P.batch = $('join-batch').value;
    P.joined = true;
    $('pname').value = name;
    $('pc-name').textContent = name;
    $('join').classList.add('hidden');
    saveSettings();
    touchProfile();
    Snd.play('ui', 0.8);
    const next = joinNext; joinNext = null;
    if (next) next();
  });
  $('join-name').addEventListener('input', () => {
    const name = $('join-name').value.replace(/[^\w .-]/g, '').trim();
    if (name.length >= 2) {
      $('join-err').hidden = true;
      $('join-err').classList.add('hidden');
    }
  });
  $('join-google').addEventListener('click', async () => {
    if (!cupApi || !cupApi.signInGoogle) return;
    Snd.play('ui', 0.8);
    try {
      await cupApi.signInGoogle();
      const st = cupApi.cloudState();
      if (st.user && !st.user.guest) {
        toast('Signed in');
        const P = profile();
        const curName = (settings.name && settings.name !== 'Player') ? settings.name : '';
        if (P.joined && curName.length >= 2) {
          $('join').classList.add('hidden');
          refreshLobby();
          const next = joinNext; joinNext = null;
          if (next) next();
          return;
        }
        const gName = (st.user.name || '').replace(/[^\w .-]/g, '').trim().slice(0, 12);
        if (!$('join-name').value.trim() && gName.length >= 2) $('join-name').value = gName;
        syncJoinAccount();
        $('join-name').focus();
      }
    } catch (err) {
      const m = cupApi && cupApi.authErrorMessage ? cupApi.authErrorMessage(err) : 'Sign-in failed. Try again.';
      if (m) toast(m);
    }
  });
  $('mappick-close').addEventListener('click', () => $('mappick').classList.add('hidden'));

  $('daily-tile').addEventListener('click', () => {
    Snd.init();
    const got = claimDaily();
    if (got) { Snd.play('pickup', 1); toast(`+${got} coins`); } else toast('Next reward tomorrow');
    refreshLobby();
  });
  $('help-btn').addEventListener('click', () => { Snd.init(); Snd.play('ui', 0.8); onTrain(); });
  $('map-train').addEventListener('click', () => { $('mappick').classList.add('hidden'); onTrain(); });
  $('help-close').addEventListener('click', () => $('help').classList.add('hidden'));

  $('armory-tabs').addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab]');
    if (!t) return;
    activeTab = t.dataset.tab;
    Snd.play('ui', 0.6);
    renderArmory();
  });
  $('armory-cards').addEventListener('click', (e) => {
    const eq = e.target.closest('[data-equip]');
    const buy = e.target.closest('[data-buy]');
    if (eq) {
      equip(eq.dataset.equip);
      settings.loadout = profile().loadout;
      saveSettings();
      Snd.play('swap', 1);
      toast(`${WEAPONS[eq.dataset.equip].name} equipped`);
      renderArmory();
    } else if (buy) {
      const k = buy.dataset.buy;
      if (unlock(k)) {
        equip(k);
        settings.loadout = k;
        saveSettings();
        Snd.play('pickup', 1);
        toast(`${WEAPONS[k].name} unlocked`);
      } else {
        Snd.play('click', 1);
        toast(`Need ${PRICES[k] - profile().coins} more coins`);
      }
      renderArmory();
    }
  });

  $('pass-track').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tier]');
    if (!b || b.disabled) return;
    const t = claimTier(+b.dataset.tier);
    if (t) { Snd.play('pickup', 1); toast(`Claimed: ${rewardLabel(t)}`); }
    renderPass();
  });
  $('pass-claim-all').addEventListener('click', () => {
    const got = claimAllTiers();
    if (got.length) { Snd.play('pickup', 1); toast(`Claimed ${got.length} reward${got.length > 1 ? 's' : ''}`); }
    renderPass();
  });

  if (opts.cloud) {
    const c = opts.cloud;
    if (c.canSignInWithGoogle) canGoogle = c.canSignInWithGoogle;
    c.onCloud((st) => {
      renderAccount(st);
      if (current === 'profile') renderProfile();
      refreshLobby();
      syncJoinAccount();
      // If a cloud save with an existing fighter name arrived, close the onboarding prompt automatically
      if (!$('join').classList.contains('hidden') && profile().joined && settings.name && settings.name !== 'Player') {
        $('join').classList.add('hidden');
        const next = joinNext; joinNext = null;
        if (next) next();
      }
      if (onboardTimer && st.ready) {
        clearTimeout(onboardTimer);
        onboardTimer = 0;
        openOnboardingIfReady();
      }
    });
    renderAccount(c.cloudState());
    const friendlyErr = (e) => (c.authErrorMessage ? c.authErrorMessage(e) : 'Could not complete that request. Please try again.');
    $('acct-google').addEventListener('click', async () => {
      if (acctBusy) return;
      Snd.play('ui', 0.8);
      setAcctMsg('');
      acctBusy = true;
      $('acct-google').textContent = 'Signing in...';
      syncAcctForm();
      try {
        await c.signInGoogle();
        if (c.cloudState().user && !c.cloudState().user.guest) toast('Signed in');
      } catch (err) {
        const m = friendlyErr(err);
        if (m) setAcctMsg(m, 'err');
      } finally {
        acctBusy = false;
        syncAcctForm();
      }
    });
    const acctTabs = $('acct-tabs');
    if (acctTabs) {
      acctTabs.addEventListener('click', (e) => {
        const b = e.target.closest('[data-acct-mode]');
        if (!b || acctBusy) return;
        acctMode = b.dataset.acctMode;
        setAcctMsg('');
        syncAcctForm();
      });
    }
    if ($('acct-forgot')) {
      $('acct-forgot').addEventListener('click', () => {
        if (acctBusy) return;
        acctMode = 'forgot';
        setAcctMsg('');
        syncAcctForm();
      });
    }
    if ($('acct-back-login')) {
      $('acct-back-login').addEventListener('click', () => {
        if (acctBusy) return;
        acctMode = 'signin';
        setAcctMsg('');
        syncAcctForm();
      });
    }
    if ($('acct-form')) {
      $('acct-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (acctBusy) return;
        const email = $('acct-email').value.trim();
        const pass = $('acct-pass').value;
        Snd.play('ui', 0.8);
        setAcctMsg('');
        acctBusy = true;
        const submit = $('acct-submit');
        submit.disabled = true;
        submit.textContent = acctMode === 'signup' ? 'Creating account...' : acctMode === 'forgot' ? 'Sending reset link...' : 'Signing in...';
        syncAcctForm();
        try {
          if (acctMode === 'forgot') {
            await c.resetPasswordEmail(email);
            setAcctMsg('Reset link sent — check your inbox or spam folder.', 'ok');
          } else if (acctMode === 'signup') {
            await c.createEmailAccount(email, pass);
            $('acct-pass').value = '';
            toast('Account created');
          } else {
            await c.signInEmail(email, pass);
            $('acct-pass').value = '';
            toast('Signed in');
          }
        } catch (err) {
          const m = friendlyErr(err);
          if (m) setAcctMsg(m, 'err');
        } finally {
          acctBusy = false;
          syncAcctForm();
        }
      });
    }
    $('acct-out').addEventListener('click', () => {
      if (acctBusy) return;
      Snd.play('ui', 0.8);
      if ($('acct-out-confirm')) $('acct-out-confirm').classList.remove('hidden');
    });
    if ($('acct-out-no')) {
      $('acct-out-no').addEventListener('click', () => {
        if (acctBusy) return;
        $('acct-out-confirm').classList.add('hidden');
      });
    }
    if ($('acct-out-yes')) {
      $('acct-out-yes').addEventListener('click', async () => {
        if (acctBusy) return;
        Snd.play('ui', 0.8);
        acctBusy = true;
        $('acct-out-yes').textContent = 'Signing out...';
        syncAcctForm();
        try {
          await c.signOutCloud();
          toast('Signed out');
        } catch (err) {
          const m = friendlyErr(err);
          if (m) toast(m);
        } finally {
          acctBusy = false;
          if ($('acct-out-confirm')) $('acct-out-confirm').classList.add('hidden');
          syncAcctForm();
        }
      });
    }
  }

  const nameInput = $('pname');
  nameInput.addEventListener('input', () => {
    settings.name = nameInput.value.replace(/[^\w .-]/g, '').slice(0, 12);
    if (settings.name.trim().length >= 2 && settings.name !== 'Player') profile().joined = true;
    saveSettings();
  });
  setMenuSkin(settings.hero || settings.skin);
  const charRoster = $('char-roster');
  if (charRoster) {
    charRoster.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-hero]');
      if (!b) return;
      viewHeroId = b.dataset.hero;
      triggerShowcase('idle', viewHeroId);
      Snd.init();
      Snd.sample(`hero-${viewHeroId}`, 0.85);
      renderCharacters();
    });
  }
  const charWeaponBtn = $('char-demo-weapon');
  if (charWeaponBtn) {
    charWeaponBtn.addEventListener('click', () => {
      const h = heroOf(viewHeroId);
      Snd.init();
      Snd.play(WEAPONS[h.weapon].snd || 'ui', 0.9);
      triggerShowcase('weapon', h.id);
    });
  }
  const charAbilityBtn = $('char-demo-ability');
  if (charAbilityBtn) {
    charAbilityBtn.addEventListener('click', () => {
      const h = heroOf(viewHeroId);
      Snd.init();
      Snd.play(ABILITY_SFX[h.ability.id] || 'ui', 0.95);
      triggerShowcase('ability', h.id);
    });
  }
  const charEquipBtn = $('char-equip');
  if (charEquipBtn) {
    charEquipBtn.addEventListener('click', () => {
      const h = heroOf(viewHeroId);
      selectHero(h.id);
      renderCharacters();
      toast(`${h.name} selected`);
    });
  }
  $('chars').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    selectHero(b.dataset.v);
  });
  const colors = $('colors');
  colors.innerHTML = PLAYER_COLORS.map((c) => `<button type="button" data-v="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('');
  colors.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    settings.color = b.dataset.v;
    saveSettings();
    Snd.play('ui', 0.7);
    renderProfile();
  });

  document.querySelectorAll('#settings .seg[data-key]').forEach((seg) => {
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      settings[seg.dataset.key] = b.dataset.v;
      saveSettings();
      Snd.play('ui', 0.7);
      syncSettings();
    });
  });
  document.querySelectorAll('#settings .seg[data-ctl]').forEach((seg) => {
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const key = seg.dataset.ctl;
      settings.controls[key] = key === 'swap' ? b.dataset.v === 'true' : b.dataset.v;
      G.controls = settings.controls;
      saveSettings();
      Snd.play('ui', 0.7);
      syncSettings();
    });
  });
  $('open-editor').addEventListener('click', () => openEditor());
  initEditor();

  $('menu-mute').addEventListener('click', () => { Snd.setMuted(!Snd.userMuted); syncSettings(); opts.onMute && opts.onMute(); });
  let resetArmed = false;
  // help and privacy
  const openFeedback = () => { $('fb-text').value = ''; $('feedback').classList.remove('hidden'); };
  $('open-feedback').addEventListener('click', openFeedback);
  const endFeedback = $('end-feedback');
  if (endFeedback) endFeedback.addEventListener('click', openFeedback);
  $('fb-cancel').addEventListener('click', () => $('feedback').classList.add('hidden'));
  $('fb-send').addEventListener('click', async () => {
    const t = $('fb-text').value.trim();
    if (t.length < 3) { toast('Write a few words first'); return; }
    $('fb-send').disabled = true;
    const ok = opts.cloud ? await opts.cloud.report('feedback', t, VERSION) : false;
    $('fb-send').disabled = false;
    if (ok) { $('feedback').classList.add('hidden'); toast('Thanks! Feedback sent.'); } else toast('Could not send. Check your connection and try again in a minute.');
  });
  $('open-privacy').addEventListener('click', () => window.open(PRIVACY_URL, '_blank'));
  let delArmed = false;
  let delTimer = 0;
  $('delete-account').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    if (btn.disabled) return;
    if (!delArmed) {
      delArmed = true;
      btn.textContent = 'Tap again: this deletes everything';
      clearTimeout(delTimer);
      delTimer = setTimeout(() => { delArmed = false; btn.textContent = 'Delete account and data'; }, 4000);
      return;
    }
    clearTimeout(delTimer);
    delTimer = 0;
    delArmed = false;
    btn.disabled = true;
    btn.textContent = 'Deleting...';
    try {
      if (opts.cloud) await opts.cloud.deleteAccount();
      resetProgress();
      settings.loadout = profile().loadout;
      saveSettings();
      toast('Account and data deleted');
    } catch (err) {
      const msg = opts.cloud && opts.cloud.authErrorMessage ? opts.cloud.authErrorMessage(err) : 'Could not delete. Check your connection and try again.';
      if (msg) toast(msg);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Delete account and data';
    }
  });

  $('reset-progress').addEventListener('click', (e) => {
    if (!resetArmed) {
      resetArmed = true;
      e.target.textContent = 'Tap again to confirm';
      setTimeout(() => { resetArmed = false; e.target.textContent = 'Reset progress'; }, 3000);
      return;
    }
    resetProgress();
    settings.loadout = profile().loadout;
    saveSettings();
    resetArmed = false;
    e.target.textContent = 'Reset progress';
    toast('Progress reset');
  });
  $('version').textContent = VERSION;
  $('lobby-version').textContent = `v${VERSION}`;
  if (typeof window !== 'undefined') {
    window.addEventListener('popstate', () => {
      histPushed = false;
      if (G.state === 'play') { G.hooks.togglePause && G.hooks.togglePause(); return; }
      if (G.state === 'end') { $('tomenu').click(); return; }
      if (goBack() && current !== 'menu' && current !== 'none') {
        try { history.pushState({ scr: current }, ''); histPushed = true; } catch (e) { /* ignore */ }
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && G.state !== 'play' && G.state !== 'end') goBack();
    });
  }
}

export function renderRewards(r) {
  const parts = [`<span>+${r.xp} XP</span>`, `<span><i class="coin" style="display:inline-block;width:12px;height:12px;vertical-align:-1px;margin-right:4px"></i>+${r.coins} coins</span>`];
  if (r.won) parts.unshift('<span class="hl">Victory</span>');
  if (r.levelUp) parts.push(`<span class="hl">Level up! Level ${r.levelUp}</span>`);
  $('end-rewards').innerHTML = parts.join('');
}

// ---------- layout editor ----------
function openEditor() {
  const c = settings.controls;
  editor.work = JSON.parse(JSON.stringify(c));
  editor.sel = 'melee';
  editor.drag = null;
  Snd.play('ui', 0.8);
  showScreen('editor');
}

function closeEditor(save) {
  if (save) {
    settings.controls = editor.work;
    G.controls = settings.controls;
    saveSettings();
    toast('Controls saved');
  }
  editor.work = null;
  showScreen('settings');
}

function editorHit(x, y) {
  const L = controlLayout(editor.work);
  let best = null;
  let bd = Infinity;
  for (const [id, c] of Object.entries(L)) {
    const reach = c.wide ? c.r * 2.4 : c.r + 10;
    const d = c.wide ? (Math.abs(x - c.x) < reach && Math.abs(y - c.y) < c.r + 8 ? 0 : Infinity) : Math.hypot(x - c.x, y - c.y);
    if (d < reach && d < bd) { bd = d; best = id; }
  }
  return best;
}

function nudge(id, dsize) {
  const L = controlLayout(editor.work);
  const cur = editor.work.layout[id] || { fx: L[id].x / view.W, fy: L[id].y / view.H, s: 1 };
  cur.s = Math.max(0.6, Math.min(1.8, (cur.s || 1) + dsize));
  editor.work.layout[id] = cur;
}

function initEditor() {
  const canvas = $('game');
  const local = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  canvas.addEventListener('pointerdown', (e) => {
    if (current !== 'editor' || !editor.work) return;
    const { x, y } = local(e);
    const id = editorHit(x, y);
    if (!id) return;
    editor.sel = id;
    const L = controlLayout(editor.work);
    editor.drag = { id, pid: e.pointerId, dx: L[id].x - x, dy: L[id].y - y };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  canvas.addEventListener('pointermove', (e) => {
    const d = editor.drag;
    if (current !== 'editor' || !d || d.pid !== e.pointerId) return;
    const { x, y } = local(e);
    const L = controlLayout(editor.work);
    const cx = Math.max(20, Math.min(view.W - 20, x + d.dx));
    const cy = Math.max(20, Math.min(view.H - 20, y + d.dy));
    const prev = editor.work.layout[d.id];
    editor.work.layout[d.id] = { fx: cx / view.W, fy: cy / view.H, s: prev ? prev.s : 1 };
    void L;
  });
  const end = (e) => { if (editor.drag && editor.drag.pid === e.pointerId) editor.drag = null; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  $('ed-size-up').addEventListener('click', () => { nudge(editor.sel, 0.1); Snd.play('ui', 0.6); });
  $('ed-size-down').addEventListener('click', () => { nudge(editor.sel, -0.1); Snd.play('ui', 0.6); });
  $('ed-op-up').addEventListener('click', () => { editor.work.opacity = Math.min(1, (editor.work.opacity ?? 0.85) + 0.1); Snd.play('ui', 0.6); });
  $('ed-op-down').addEventListener('click', () => { editor.work.opacity = Math.max(0.25, (editor.work.opacity ?? 0.85) - 0.1); Snd.play('ui', 0.6); });
  $('ed-reset').addEventListener('click', () => { editor.work.layout = {}; editor.work.opacity = DEFAULT_CONTROLS.opacity; Snd.play('ui', 0.8); toast('Layout reset'); });
  $('ed-cancel').addEventListener('click', () => closeEditor(false));
  $('ed-save').addEventListener('click', () => closeEditor(true));
}

// ---------- map picker ----------
const MAP_NOTES = ['Mud houses, a giant banyan tree and a haveli', 'A treehouse, a cliff palace and a deep gorge', 'A grand stepwell with a shallow pool', 'A golden palace, a treasury and the sea', 'A mountain of caves and a two-tier waterfall'];

// Small preview of a map: sky, rock and the tunnels cut into it.
function drawMapThumb(cv, m) {
  const W = 320;
  const H = 180;
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  const k = Math.min(W / m.w, H / m.h);
  const ox = (W - m.w * k) / 2;
  const oy = (H - m.h * k) / 2;
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, m.sky[0]);
  sky.addColorStop(1, m.sky[2]);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  g.save();
  g.translate(ox, oy);
  g.scale(k, k);
  // cave walls behind, then solid rock from the collision mask on top
  g.fillStyle = CAVE;
  for (const s of m.shapes) {
    if (s.carve) continue;
    g.beginPath();
    s.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
  }
  const T = m.terrain;
  g.fillStyle = ROCK;
  for (let r = 0; r < T.rows; r++) for (let q = 0; q < T.cols; q++) if (T.mask[r * T.cols + q]) g.fillRect(q * T.cs, r * T.cs, T.cs + 0.6, T.cs + 0.6);
  g.fillStyle = '#8a5a2b';
  for (const p of m.solids) g.fillRect(p.x, p.y, p.w, p.h);
  g.fillStyle = '#8fd43a';
  for (const h of m.hazards || []) g.fillRect(h.x, h.y, h.w, h.h);
  g.fillStyle = '#5fdcf0';
  for (const p of m.pads || []) g.fillRect(p.x, p.y - 10, p.w, 10);
  g.restore();
}

// ---------- Vanveer Cup ----------
let cupApi = null;
function refreshCupTile() {
  const el = $('cup-rank');
  if (!el || !cupApi) return;
  const best = profile().cupBest;
  if (!best) { el.textContent = 'Cup'; return; }
  cupApi.cupRank(best).then((r) => { if (r) el.textContent = `#${r}`; });
}
async function openCup() {
  $('cup').classList.remove('hidden');
  const list = $('cup-list');
  list.innerHTML = '<li class="msg">Loading the leaderboard...</li>';
  $('cup-you').textContent = '';
  const top = cupApi ? await cupApi.cupTop(20) : null;
  if (!top) { list.innerHTML = '<li class="msg">The leaderboard needs an internet connection. Try again in a moment.</li>'; return; }
  if (!top.length) { list.innerHTML = '<li class="msg">No scores yet. Play Quick Play and take the top spot.</li>'; return; }
  list.innerHTML = '<li class="head"><span>#</span><span>Player</span><span>Batch</span><span class="r">Kills</span><span class="r">Score</span></li>'
    + top.map((e, i) => `<li class="${e.you ? 'you' : ''}"><span class="rk">${i + 1}</span><span>${escapeHtml(e.name)}${e.you ? ' (you)' : ''}</span><span>${escapeHtml(e.batch || '')}</span><span class="r">${e.kills | 0}</span><span class="r"><b>${e.best | 0}</b></span></li>`).join('');
  const P = profile();
  if (P.cupBest && !top.some((e) => e.you)) {
    const r = await cupApi.cupRank(P.cupBest);
    $('cup-you').textContent = `Your best: ${P.cupBest}${r ? `, rank #${r}` : ''}. Beat the top 20 to appear here.`;
  } else if (!P.cupBest) $('cup-you').textContent = 'You have no Cup score yet.';
}

// First launch / first match: ask a new player to sign in or choose a name & optional batch.
let joinNext = null;
function syncJoinAccount() {
  const box = $('join-acct');
  if (!box) return;
  const st = cupApi ? cupApi.cloudState() : { enabled: false };
  const u = st.user;
  const signed = !!(u && !u.guest);
  const showGoogle = st.enabled && canGoogle() && !document.documentElement.dataset.portal;
  box.classList.toggle('hidden', !showGoogle && !signed);
  $('join-google').classList.toggle('hidden', signed || !showGoogle);
  $('join-acct-msg').textContent = signed
    ? `Signed in as ${u.email || u.name || 'Signed-in player'}. Confirm your fighter name below.`
    : 'Or enter a guest fighter name below';
}
// On game portals (CrazyGames, itch.io) nobody is asked for a name before playing:
// the player gets a guest name and can change it later in Profile.
// A name given by the game portal's account (CrazyGames shows its usernames in game).
export function setPlayerName(name) {
  const n = String(name || '').replace(/[^\w .-]/g, '').trim().slice(0, 12);
  if (n.length < 2) return;
  settings.name = n;
  profile().joined = true;
  $('pname').value = n;
  $('pc-name').textContent = n;
  saveSettings();
  touchProfile();
}

export function autoGuest() {
  const P = profile();
  if (P.joined) return;
  if (!settings.name || settings.name === 'Player') settings.name = `Guest${100 + Math.floor(Math.random() * 900)}`;
  P.joined = true;
  $('pname').value = settings.name;
  $('pc-name').textContent = settings.name;
  saveSettings();
  touchProfile();
}
function askName(next) {
  if (!profile().joined && document.documentElement.dataset.portal) autoGuest();
  if (profile().joined) { if (next) next(); return; }
  joinNext = next || null;
  const n = settings.name && settings.name !== 'Player' ? settings.name : '';
  $('join-name').value = n;
  $('join-batch').value = profile().batch || '';
  $('join-err').hidden = true;
  $('join-err').classList.add('hidden');
  syncJoinAccount();
  $('join').classList.remove('hidden');
}
function openOnboardingIfReady() {
  if (onboardShown || current !== 'menu') return;
  if (profile().joined || profile().matches > 0 || (settings.name && settings.name !== 'Player')) return;
  if (!$('help').classList.contains('hidden') || !$('cup').classList.contains('hidden') || !$('mappick').classList.contains('hidden')) return;
  onboardShown = true;
  askName(null);
}
export function promptNewPlayer() {
  if (onboardShown || profile().joined || profile().matches > 0 || (settings.name && settings.name !== 'Player')) return;
  const st = cupApi ? cupApi.cloudState() : { enabled: false, ready: true };
  if (!st.enabled || st.ready) { openOnboardingIfReady(); return; }
  clearTimeout(onboardTimer);
  onboardTimer = setTimeout(() => { onboardTimer = 0; openOnboardingIfReady(); }, 900);
}

function openMapPick() {
  const list = $('map-list');
  list.innerHTML = '';
  MAPS.forEach((m, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'map-card';
    // a picture rendered from the real map; the drawn outline is the fallback
    b.innerHTML = `<img class="map-shot" src="assets/maps/map-${i}.jpg" alt=""><b>${escapeHtml(m.name)}</b><small>${MAP_NOTES[i] || ''}</small>`;
    b.querySelector('img').addEventListener('error', (e) => {
      const cv = document.createElement('canvas');
      drawMapThumb(cv, m);
      e.target.replaceWith(cv);
    }, { once: true });
    b.addEventListener('click', () => {
      $('mappick').classList.add('hidden');
      settings.map = String(i);
      saveSettings();
      onPlay();
    });
    list.appendChild(b);
  });
  $('map-train').hidden = !!profile().trained;
  $('mappick').classList.remove('hidden');
}

// ---------- character choice ----------
function renderChars() {
  const box = $('chars');
  if (!box.children.length) {
    box.innerHTML = CHARS.map((k) => `<button type="button" data-v="${k}" aria-label="${CHAR_NAMES[k]}"><canvas width="96" height="96"></canvas><span>${CHAR_NAMES[k]}</span></button>`).join('');
  }
  for (const b of box.children) {
    const k = b.dataset.v;
    b.classList.toggle('on', k === (settings.skin || CHARS[0]));
    const cv = b.querySelector('canvas');
    const im = IMG[`${k}.head`];
    const g = cv.getContext('2d');
    g.clearRect(0, 0, 96, 96);
    if (im && !im.stub && im.naturalWidth) {
      g.imageSmoothingQuality = 'high';
      g.drawImage(im, 6, 4, 84, 84 * (im.naturalHeight / im.naturalWidth));
    }
  }
}
