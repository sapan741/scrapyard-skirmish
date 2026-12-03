export const VERSION = '3.36.0';

export const PHYS = {
  GRAV: 1375,
  MOVE: 210,
  CROUCH_MOVE: 100,
  GROUND_ACC: 2300,
  AIR_ACC: 1150,
  KNOCK_DECAY: 1100,
  JUMP_V: 470,
  JET_ACC: 2420,
  MAX_FALL: 830,
  MAX_RISE: -495,
  FUEL_USE: 26 / 3, // jetpack flight time x3
  FUEL_REGEN_GROUND: 60,
  FUEL_REGEN_AIR: 16,
  FUEL_DELAY: 0.45,
};

// Simulation speed presets; timers (respawn, match clock) always run in real seconds.
export const SPEEDS = { slow: 0.68, normal: 0.8, fast: 1 };
// online matches always run at full speed
export const ONLINE_SPEED = 1;

export const BODY = { W: 22, H: 42, CH: 30, HEAD: 12 };

export const MATCH = {
  time: 300,
  ffaLimit: 20,
  tdmLimit: 40,
  respawn: 10,
  spawnProt: 2,
  regenDelay: 4,
  playerHp: 300, // the human player only
  botHp: 100,
  regenRate: 0.14, playerSpread: 0.5 /* player bullet spread multiplier: 0.5 = twice as accurate */, // fraction of max health per second
  survLives: 3,
};

// reserve -1 means unlimited.
// range: fixed maximum travel distance in pixels (10 px = 1 m). Bullets stop there.
export const WEAPONS = {
  pistol: { name: 'Gulel', dmg: 20, rate: 0.26, mag: 12, reserve: -1, spread: 0.03, speed: 1400, life: 0.6, auto: false, reload: 1.0, len: 14, kick: 22, rank: 0, pref: 320, range: 700, snd: 'pistol', color: '#c9a66b', shake: 1.4, zoom: 1.2 },
  smg: { name: 'Baan Varsha', dmg: 10, rate: 0.065, mag: 55, reserve: 128, spread: 0.09, speed: 1450, life: 0.45, auto: true, reload: 1.3, len: 20, kick: 12, rank: 2, pref: 260, range: 560, snd: 'smg', color: '#d49a4e', shake: 1.0, zoom: 1.3 },
  assault: { name: 'Dhanush', dmg: 15, rate: 0.11, mag: 30, reserve: 120, spread: 0.045, speed: 1700, life: 0.7, auto: true, reload: 1.6, len: 28, kick: 18, rank: 4, pref: 360, range: 1000, snd: 'rifle', color: '#e8b048', shake: 1.6, zoom: 1.8 },
  akm: { name: 'Vajra Dhanush', dmg: 20, rate: 0.13, mag: 30, reserve: 120, spread: 0.06, speed: 1650, life: 0.7, auto: true, reload: 1.8, len: 30, kick: 24, rank: 4, pref: 380, range: 1000, snd: 'akm', color: '#8a5a32', shake: 2.1, zoom: 1.8 },
  shotgun: { name: 'Shila Varsha', dmg: 11, pellets: 7, rate: 0.8, mag: 6, reserve: 24, spread: 0.2, speed: 1250, life: 0.28, auto: false, reload: 1.9, len: 30, kick: 115, rank: 3, pref: 120, range: 340, snd: 'shotgun', color: '#8a7a64', shake: 4.2, zoom: 1.25 },
  sniper: { name: 'Maha Dhanush', dmg: 150, botMult: 0.65, headMult: 2, rate: 1.25, mag: 5, reserve: 15, spread: 0.004, speed: 2800, life: 0.8, auto: false, reload: 2.2, len: 36, kick: 90, rank: 4, pref: 700, range: 2600, snd: 'sniper', color: '#b84228', shake: 4.5, scope: true, zoom: 3 },
  rocket: { name: 'Agni Baan', dmg: 150, botMult: 0.6, direct: 2, splash: 115, rate: 1.1, mag: 1, reserve: 5, spread: 0.01, speed: 1050, life: 2.2, auto: false, reload: 1.7, len: 32, kick: 105, rank: 5, pref: 450, range: 1300, snd: 'rocket', color: '#d84824', shake: 3.5, proj: 'rocket', zoom: 2.2 },
  flamer: { name: 'Agni Shwas', dmg: 5, rate: 0.035, mag: 120, reserve: 120, spread: 0.16, speed: 520, life: 0.42, auto: true, reload: 2.0, len: 32, kick: 6, rank: 2, pref: 130, range: 240, snd: 'flame', color: '#c45a2d', shake: 0.6, proj: 'flame', zoom: 1.1 },
  chakra: { name: 'Chakra', dmg: 22, rate: 0.34, mag: 6, reserve: 36, spread: 0.02, speed: 1150, life: 1.4, auto: false, reload: 1.4, len: 18, kick: 14, rank: 4, pref: 340, range: 760, snd: 'chakra', color: '#f4c242', shake: 1.6, proj: 'chakra', zoom: 1.5 },
  trishul: { name: 'Trishul', dmg: 95, botMult: 0.65, headMult: 1.8, rate: 0.9, mag: 4, reserve: 16, spread: 0.008, speed: 2100, life: 0.7, auto: false, reload: 1.8, len: 34, kick: 62, rank: 4, pref: 520, range: 1200, snd: 'trishul', color: '#9ab0c4', shake: 3.0, proj: 'trishul', zoom: 2.0 },
  gada: { name: 'Bali Gada', dmg: 65, closeDmg: 155, rate: 0.46, mag: 8, reserve: -1, spread: 0.015, speed: 980, life: 0.35, auto: false, reload: 0.7, len: 34, kick: 0, rank: 4, pref: 145, range: 340, snd: 'gada', color: '#f5c242', shake: 3.4, proj: 'gada', zoom: 1.15 },
  rail: { name: 'Divya Astra', dmg: 70, headMult: 1.6, rate: 0.95, mag: 4, reserve: 12, spread: 0, auto: false, reload: 2.0, len: 34, kick: 85, rank: 4, pref: 600, range: 1700, snd: 'rail', color: '#2f6f86', shake: 3.5, hitscan: true, zoom: 1.5 },
};

export const NADES = {
  frag: { name: 'Shila', max: 3, dmg: 330, r: 120, fuse: 2.0 },
  prox: { name: 'Naag Paash', max: 2, dmg: 360, r: 110, arm: 1.0, trigger: 75, life: 30 },
  gas: { name: 'Dhoom Kalash', max: 2, fuse: 1.6, r: 100, dps: 48, dur: 6 },
};
export const NADE_TYPES = ['frag', 'prox', 'gas'];

// Bots move and turn at this fraction of a player's pace (0.7 = 30% slower).
export const BOT_PACE = 0.7;
// bots get a quarter of the jetpack: a quarter of the fuel, refilled at a quarter of the rate
export const BOT_JET = 0.25;
// how a gun is drawn in the hands: arm pivot below the gameplay shoulder, and size
// How far each gun's zoom pulls the camera out (1 = no zoom). The scope gun also gets a laser.
export const zoomOf = (key) => (WEAPONS[key] && WEAPONS[key].zoom) || 1;

export const GUN_VIEW = {
  drop: 6,
  scale: 0.8,
  // how far the barrel sits above the hand, per gun, so shots leave the drawn muzzle
  lift: { pistol: 1.5, smg: 0, assault: 0, akm: 0, shotgun: 1.2, sniper: 0, rocket: 0, flamer: 0.8, chakra: 0, trishul: 0, gada: 0, rail: 0 },
};

// Melee: an instant jab that kills any enemy in reach in one hit.
// lunge: forward speed the punch throws the body to; dash: how long that speed is held
export const MELEE = { anim: 0.24, cooldown: 0.4, reach: 68, height: 42, lunge: 420, dash: 0.08 };

export const BALI_BOON = { range: 260, chargeTime: 2, duration: 8, dmgMult: 1.5 };

export const CHAR_PERKS = {
  bali: { starter: 'gada', desc: 'Bal: +50% damage for 8s after 2s close combat' },
  sugriva: { starter: 'assault', projSpeed: 1.1, desc: 'Swift Bow: projectiles fly 10% faster' },
  angad: { starter: 'smg', pranaRegen: 1.15, desc: 'Agile Leap: Prana refills 15% faster' },
  nala: { starter: 'assault', reloadMult: 0.88, desc: 'Builder Craft: reloads 12% faster' },
  neela: { starter: 'trishul', moveMult: 1.06, desc: 'Swift Stride: moves 6% faster, starts with Trishul' },
  jambavan: { starter: 'chakra', moveMult: 0.92, dmgTaken: 0.9, desc: 'Bear King: takes 10% less damage, starts with Chakra' },
};

export const SKILL = [
  // err: aim wobble (radians), turn: aim speed, react: delay before first shot, spread: extra bullet spread,
  // burst/pause: seconds of firing then holding fire
  { err: 0.32, turn: 3, react: 1.0, nade: 0.08, spread: 1.9, burst: 0.5, pause: 0.9 },
  { err: 0.21, turn: 4.8, react: 0.7, nade: 0.15, spread: 1.6, burst: 0.7, pause: 0.7 },
  { err: 0.13, turn: 7, react: 0.45, nade: 0.25, spread: 1.3, burst: 0.9, pause: 0.5 },
];

export const BOT_NAMES = ['Kumbhak', 'Dhumra', 'Vajra', 'Akampa', 'Prahasta', 'Mahodar', 'Trishira', 'Devantak', 'Narantak', 'Mahaparshva', 'Atikaya', 'Vidyut', 'Kalanemi', 'Makaraksha', 'Jambumali', 'Suparshva'];
export const FFA_COLORS = ['#e8564a', '#3d8bf0', '#5cc46a', '#b36ae0', '#e0d24a', '#4ad3d3', '#f07ab0', '#9aa3ad', '#f2a93b'];
export const PLAYER_COLORS = ['#f2a93b', '#5cc46a', '#b36ae0', '#4ad3d3', '#f07ab0', '#e0d24a'];
export const TEAM_COLORS = { A: '#e8564a', B: '#3d8bf0' };
export const TEAM_NAMES = { A: 'Red', B: 'Blue' };
export const SURV_COLOR = '#8f9aa5';

// Weapons bots may start a survival wave with, unlocked by wave number.
// Weapons kept in the code but not offered in the game for now.
export const RETIRED = ['rail'];

export const SURV_POOL = [
  [1, ['pistol', 'smg']],
  [2, ['shotgun', 'assault', 'akm']],
  [4, ['sniper', 'flamer']],
  [6, ['rocket']],
];
