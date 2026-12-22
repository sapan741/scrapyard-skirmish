// Big-screen spectator mode is kept as a backup but switched off (Watch button and ?watch= link).
export const SPECTATE_ENABLED = false;
export const VERSION = '3.76.2';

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
  FUEL_USE: 26, // 100% baseline jetpack burn rate
  FUEL_REGEN_GROUND: 60,
  FUEL_REGEN_AIR: 16,
  FUEL_DELAY: 0.45,
  DRY_GLIDE: 0.8, // seconds of eased fall after the jetpack runs dry
};

// Simulation speed presets; timers (respawn, match clock) always run in real seconds.
// Normal is real time, like online matches; Slow is for younger or newer players.
export const SPEEDS = { slow: 0.8, normal: 1, fast: 1.12 };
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
  pistol: { name: 'Pistol', dmg: 20, rate: 0.26, mag: 12, reserve: -1, spread: 0.03, speed: 1500, life: 0.6, auto: false, reload: 1.0, len: 14, kick: 20, rank: 0, pref: 320, range: 700, snd: 'pistol', color: '#c9d1d9', shake: 1, zoom: 1.5 },
  smg: { name: 'SMG', dmg: 10, rate: 0.065, mag: 55, reserve: 128, spread: 0.09, speed: 1450, life: 0.45, auto: true, reload: 1.3, len: 20, kick: 10, rank: 2, pref: 260, range: 560, snd: 'smg', color: '#8e9aa6', shake: 0.8, zoom: 1.5 },
  assault: { name: 'Assault', dmg: 15, rate: 0.11, mag: 30, reserve: 120, spread: 0.045, speed: 1700, life: 0.7, auto: true, reload: 1.6, len: 28, kick: 14, rank: 4, pref: 360, range: 1000, snd: 'rifle', color: '#6f7d58', shake: 1.2, zoom: 2 },
  // AKM: hits harder than the assault rifle, kicks more and spreads wider
  akm: { name: 'AKM', dmg: 20, rate: 0.13, mag: 30, reserve: 120, spread: 0.06, speed: 1650, life: 0.7, auto: true, reload: 1.8, len: 30, kick: 18, rank: 4, pref: 380, range: 1000, snd: 'akm', color: '#8a5a32', shake: 1.5, zoom: 2 },
  shotgun: { name: 'Shotgun', dmg: 11, pellets: 7, rate: 0.8, mag: 6, reserve: 24, spread: 0.2, speed: 1300, life: 0.28, auto: false, reload: 1.9, len: 30, kick: 140, rank: 3, pref: 120, range: 340, snd: 'shotgun', color: '#7a5a3a', shake: 3, zoom: 1.5 },
  // botMult: bots hit softer with the heavy guns, so the player is not one-shot by a bot
  sniper: { name: 'Sniper', dmg: 150, botMult: 0.65, headMult: 2, rate: 1.25, mag: 5, reserve: 15, spread: 0.004, speed: 3200, life: 0.8, auto: false, reload: 2.2, len: 38, kick: 90, rank: 4, pref: 700, range: 2600, snd: 'sniper', color: '#3f4a3c', shake: 3, scope: true, zoom: 6 },
  rocket: { name: 'Rocket', dmg: 150, botMult: 0.6, direct: 2, splash: 115, rate: 1.1, mag: 1, reserve: 5, spread: 0.01, speed: 1050, life: 2.2, auto: false, reload: 2.0, autoReload: true, len: 32, kick: 120, rank: 5, pref: 450, range: 1300, snd: 'rocket', color: '#55613f', shake: 2, proj: 'rocket', zoom: 3 },
  flamer: { name: 'Flamer', dmg: 5, rate: 0.035, mag: 120, reserve: 120, spread: 0.16, speed: 520, life: 0.42, auto: true, reload: 2.0, len: 34, kick: 4, rank: 2, pref: 130, range: 240, snd: 'flame', color: '#a0532d', shake: 0.3, proj: 'flame', zoom: 1 },
  rail: { name: 'Railgun', dmg: 70, headMult: 1.6, rate: 0.95, mag: 4, reserve: 12, spread: 0, auto: false, reload: 2.0, len: 34, kick: 100, rank: 4, pref: 600, range: 1700, snd: 'rail', color: '#2f6f86', shake: 2.5, hitscan: true, zoom: 4 },
  gada: { name: 'Iron Gada', dmg: 48, closeDmg: 78, rate: 0.48, mag: 8, reserve: -1, spread: 0.015, speed: 1060, life: 0.36, auto: false, reload: 0.9, len: 34, kick: 0, rank: 4, pref: 170, range: 350, snd: 'gada', color: '#f5c242', shake: 2.8, proj: 'gada', zoom: 1.2 },
  chakra: { name: 'War Chakra', dmg: 29, rate: 0.42, mag: 6, reserve: 36, spread: 0.02, speed: 1120, life: 1.38, auto: false, reload: 1.35, len: 18, kick: 14, rank: 4, pref: 335, range: 760, snd: 'chakra', color: '#f4c242', shake: 1.6, proj: 'chakra', zoom: 2 },
  trishul: { name: 'Wind Trishul', dmg: 85, botMult: 0.68, headMult: 1.6, rate: 0.9, mag: 4, reserve: 16, spread: 0.008, speed: 2100, life: 0.7, auto: false, reload: 1.8, len: 34, kick: 62, rank: 4, pref: 520, range: 1200, snd: 'trishul', color: '#9ab0c4', shake: 2.8, proj: 'trishul', zoom: 4 },
  katar: { name: 'Katar Claws', dmg: 24, pellets: 2, closeDmg: 32, closeRange: 150, rate: 0.38, mag: 8, reserve: 48, spread: 0.035, speed: 1380, life: 0.25, auto: false, reload: 1.15, len: 24, kick: 14, rank: 4, pref: 160, range: 290, snd: 'katar', color: '#f0b848', shake: 1.5, proj: 'katar', zoom: 1.2 },
  mortar: { name: 'Bronze Mortar', dmg: 80, botMult: 0.75, direct: 1.35, splash: 100, grav: 340, rate: 0.96, mag: 2, reserve: 14, spread: 0.015, speed: 940, life: 1.8, auto: false, reload: 1.85, autoReload: true, len: 32, kick: 100, rank: 4, pref: 380, range: 860, snd: 'mortar', color: '#d88c3e', shake: 2.4, proj: 'mortar', zoom: 3 },
  dragonfire: { name: 'Dragonfire', dmg: 9.5, botMult: 0.92, burn: 2.4, rate: 0.038, mag: 96, reserve: 280, spread: 0.13, speed: 760, life: 0.56, auto: true, reload: 1.4, len: 32, kick: 4, rank: 4, pref: 210, range: 380, snd: 'dragonfire', color: '#ff6c2c', shake: 0.35, proj: 'flame', zoom: 1.2 },
  stinger: { name: 'Venom Stinger', dmg: 21, poison: 16, poisonDur: 2.6, rate: 0.23, mag: 12, reserve: 72, spread: 0.018, speed: 1480, life: 0.55, auto: true, reload: 1.3, len: 26, kick: 12, rank: 4, pref: 380, range: 680, snd: 'stinger', color: '#7cff4a', shake: 1.0, proj: 'stinger', zoom: 2 },
  warbow: { name: 'Nomad War-Bow', dmg: 22, pellets: 2, rate: 0.42, mag: 8, reserve: 48, spread: 0.022, speed: 1560, life: 0.55, auto: false, reload: 1.3, len: 26, kick: 16, rank: 4, pref: 400, range: 680, snd: 'warbow', color: '#e8b848', shake: 1.4, proj: 'warbow', zoom: 3 },
  horncannon: { name: 'Horn Cannon', dmg: 26, falloffAt: 420, falloffMult: 0.8, rate: 0.26, mag: 12, reserve: 72, spread: 0.03, speed: 1580, life: 0.45, auto: true, reload: 1.55, len: 30, kick: 28, rank: 4, pref: 320, range: 540, snd: 'horncannon', color: '#de9644', shake: 1.8, proj: 'horncannon', zoom: 1.5 },
};

export const NADES = {
  frag: { name: 'Frag', max: 3, dmg: 330, r: 60, fuse: 2.0 },
  prox: { name: 'Mine', max: 2, dmg: 360, r: 55, arm: 1.0, trigger: 75, life: 30 },
  gas: { name: 'Gas', max: 2, fuse: 1.6, r: 100, dps: 48, dur: 6 },
};
export const NADE_TYPES = ['frag', 'prox', 'gas'];

// Bots move and turn at this fraction of a player's pace (0.7 = 30% slower).
export const BOT_PACE = 0.7;
// bots get part of the jetpack: this share of the fuel, refilled at this share of the rate
// (enough to climb after a flying player and fight in the air)
// bots burn jetpack fuel faster and refill it at half the player rate (50% bot jetpack share)
export const BOT_JET = 0.5;
// how a gun is drawn in the hands: arm pivot below the gameplay shoulder, and size
// Each gun's zoom level, 1x to 6x (1 = no zoom button). The scope gun also gets a laser.
export const zoomOf = (key) => (WEAPONS[key] && WEAPONS[key].zoom) || 1;
// What a zoom level does to the view: pulls the camera out smoothly across 1x-6x and gives
// moderate look-ahead along aim without pushing the hero out of frame.
export const zoomView = (z) => {
  const level = Math.max(1, Math.min(6, z || 1));
  return { out: 1 + (level - 1) * 0.22, far: Math.min(340, (level - 1) * 70) };
};

export const GUN_VIEW = {
  drop: 6,
  scale: 0.8,
  // how far the barrel sits above the hand, per gun, so shots leave the drawn muzzle
  lift: { pistol: 3.8, smg: 3.8, assault: 2.7, akm: 2.6, shotgun: 2.6, sniper: 2.9, rocket: 4.7, flamer: 1.1, rail: 3, chakra: 0, trishul: 0, gada: 0, katar: 0, mortar: 2.5, dragonfire: 1, stinger: 1.5, warbow: 0, horncannon: 2 },
};

// Character roster: stats, movement physics mode, signature weapon, ability, passive, and body rig.
export const MOVE_TYPES = {
  fly: { name: 'Fly', jetScale: 1.0, fuelUseScale: 1.0, jumpV: 0, glideFall: 0, chargeMult: 1 },
  glide: { name: 'Glide', jetScale: 0.85, fuelUseScale: 0.9, jumpV: 0, glideFall: 230, chargeMult: 1 },
  high_leap: { name: 'High Leap', jetScale: 0.95, fuelUseScale: 0.68, jumpV: 520, leapCost: 6, glideFall: 0, chargeMult: 1 },
  hover: { name: 'Hover', jetScale: 0.93, fuelUseScale: 0.80, jumpV: 0, glideFall: 0, hoverDamp: 1.25, chargeMult: 1 },
  ground_charge: { name: 'Ground Charge', jetScale: 0.82, fuelUseScale: 1.0, jumpV: 360, glideFall: 0, chargeMult: 1.45 },
};

export const HEROES = {
  langur: {
    id: 'langur',
    name: 'Langur',
    role: 'Agile Skirmisher',
    built: true,
    hp: 102,
    speed: 240,
    fuel: 72,
    fuelRegen: 1.25,
    moveType: 'high_leap',
    weapon: 'gada',
    ability: { id: 'vault_slam', name: 'Vault Slam', cd: 8.5, dmg: 48, radius: 110, launch: 490, pop: 230, desc: 'Leaps skyward then crashes down in a golden shockwave that knocks back nearby enemies.' },
    passive: { id: 'acrobat', name: 'Acrobat', wallFuel: 22, wallCD: 1.2, desc: 'Touch walls in mid-air to restore burst jet fuel and vault upward.' },
    weaponDesc: 'Close-range mace strike with massive point-blank knockback plus a sweeping golden wave.',
    strong: ['Elephant', 'Scorpion King', 'Rhino'],
    weak: ['Tiger', 'Bear', 'Dragon'],
    rig: { scale: 0.97, bodyW: 1.0, tail: 'prehensile', jet: 'compact' },
    palette: { primary: '#c7b698', accent: '#c93f2b', trim: '#e09a24' },
    summary: 'High Leap | Iron Gada | Vault Slam (8.5s)',
  },
  bear: {
    id: 'bear',
    name: 'Bear',
    role: 'Anchor Tank',
    built: true,
    hp: 138,
    speed: 178,
    fuel: 82,
    fuelRegen: 1.02,
    moveType: 'hover',
    weapon: 'chakra',
    ability: { id: 'earthen_brace', name: 'Earthen Brace', cd: 11, dur: 3.2, dr: 0.40, desc: 'Fortifies inside an amber barrier dome for 3.2s, reducing damage by 40% and ignoring knockback.' },
    passive: { id: 'ironpelt', name: 'Ironpelt', splashDR: 0.12, knockMult: 0.5, desc: 'Takes reduced splash damage and resists enemy pushback.' },
    weaponDesc: 'Heavy spinning disc that bounces off stone walls once before curving back to Bear.',
    strong: ['Dragon', 'Tiger', 'Centaur Warlord'],
    weak: ['Scorpion King', 'Elephant', 'Langur'],
    rig: { scale: 1.08, bodyW: 1.18, tail: 'stub', jet: 'heavy' },
    palette: { primary: '#55484c', accent: '#c46224', trim: '#d88c3e' },
    summary: 'Hover Tank | War Chakra | Earthen Brace (11s)',
  },
  tiger: {
    id: 'tiger',
    name: 'Tiger',
    role: 'Close Assassin',
    built: true,
    hp: 96,
    speed: 235,
    fuel: 90,
    fuelRegen: 1.12,
    moveType: 'fly',
    weapon: 'katar',
    ability: { id: 'pounce', name: 'Pounce Dash', cd: 6.5, dur: 0.22, dashV: 590, dmg: 34, refund: 0.5, desc: 'Claw-dashes along aim at 590 px/s; refunds 50% cooldown on a quick kill.' },
    passive: { id: 'stalker', name: "Stalker's Scent", reloadMult: 1.2, senseRange: 270, desc: 'Reloads 20% faster and hunts low-HP targets down tunnels.' },
    weaponDesc: 'Twin razor claws that burst for bonus critical damage inside ambush range.',
    strong: ['Dragon', 'Centaur Warlord', 'Langur'],
    weak: ['Rhino', 'Bear', 'Scorpion King'],
    rig: { scale: 0.98, bodyW: 1.0, tail: 'striped', jet: 'compact' },
    palette: { primary: '#ff993b', accent: '#c2342e', trim: '#ffda70' },
    summary: 'Fly Assassin | Katar Claws | Pounce Dash (6.5s)',
  },
  elephant: {
    id: 'elephant',
    name: 'Elephant',
    role: 'Heavy Bruiser',
    built: true,
    hp: 142,
    speed: 185,
    fuel: 56,
    fuelRegen: 1.0,
    moveType: 'ground_charge',
    weapon: 'mortar',
    ability: { id: 'stampede', name: 'Tusk Stampede', cd: 9, dur: 0.58, dashV: 425, dmg: 60, wallDmg: 18, push: 520, desc: 'Lowers tusks and charges across platforms, trampling enemies and slamming them into walls.' },
    passive: { id: 'juggernaut', name: 'Juggernaut', knockMult: 0, snareRange: 56, desc: 'Immune to ground knockback and crushes floor snares on contact.' },
    weaponDesc: 'Gravity-lobbed bronze cannon shell bursting over walls for heavy area splash.',
    strong: ['Rhino', 'Bear', 'Scorpion King'],
    weak: ['Dragon', 'Langur', 'Centaur Warlord'],
    rig: { scale: 1.14, bodyW: 1.24, tail: 'short', jet: 'heavy' },
    palette: { primary: '#6c727d', accent: '#c83c30', trim: '#e6aa3e' },
    summary: 'Ground Charge | Bronze Mortar | Tusk Stampede (9s)',
  },
  dragon: {
    id: 'dragon',
    name: 'Dragon',
    role: 'Aerial Pyromancer',
    built: true,
    hp: 118,
    speed: 222,
    fuel: 150,
    fuelRegen: 1.42,
    airFuelRegen: 0.46,
    fuelDrainScale: 0.68,
    moveType: 'fly',
    weapon: 'dragonfire',
    ability: { id: 'cinder_swoop', name: 'Cinder Swoop', cd: 7.5, dur: 0.24, dashV: 540, dmg: 40, radius: 105, burn: 2.4, desc: 'Sheds venom/slows and erupts in a 360-degree wing-jet fire nova while swooping.' },
    passive: { id: 'furnace_scales', name: 'Furnace Scales', burnImmune: true, desc: 'Immune to fire afterburn, burns 32% less fuel, and recharges mid-air.' },
    weaponDesc: 'Continuous roaring flamethrower stream that engulfs targets and leaves burning damage over time.',
    strong: ['Elephant', 'Scorpion King', 'Centaur Warlord'],
    weak: ['Bear', 'Rhino', 'Tiger'],
    rig: { scale: 1.0, bodyW: 1.04, tail: 'drake', wings: true, jet: 'flame' },
    palette: { primary: '#d9442b', accent: '#f5c058', trim: '#e6aa3e' },
    summary: 'True Flyer | Dragonfire | Cinder Swoop (7.5s)',
  },
  scorpion: {
    id: 'scorpion',
    name: 'Scorpion King',
    role: 'Venom Warlord',
    built: true,
    hp: 102,
    speed: 220,
    fuel: 76,
    fuelRegen: 1.06,
    moveType: 'glide',
    weapon: 'stinger',
    ability: { id: 'pincer_snare', name: 'Pincer Snare', cd: 9, max: 2, life: 25, trigger: 72, r: 95, dps: 18, dur: 3.0, slowDur: 0.85, desc: 'Plants up to 2 chitin floor traps that clamp intruders and vent a lingering poison cloud.' },
    passive: { id: 'chitin', name: 'Chitin Carapace', gasImmune: true, glideHeal: 4, desc: 'Immune to poison/gas and heals slowly while gliding through the air.' },
    weaponDesc: 'Fast toxin darts that inflict lingering venom and halt enemy health regeneration.',
    strong: ['Bear', 'Tiger', 'Rhino'],
    weak: ['Elephant', 'Langur', 'Dragon'],
    rig: { scale: 1.02, bodyW: 1.06, tail: 'stinger', jet: 'vent' },
    palette: { primary: '#4d385e', accent: '#7cff4a', trim: '#e8a83e' },
    summary: 'Glide Trickster | Venom Stinger | Pincer Snare (9s)',
  },
  centaur: {
    id: 'centaur',
    name: 'Centaur Warlord',
    role: 'Nomad Support',
    built: true,
    hp: 112,
    speed: 226,
    fuel: 105,
    fuelRegen: 1.12,
    moveType: 'glide',
    weapon: 'warbow',
    ability: { id: 'war_horn', name: 'War-Horn Flash', cd: 10, range: 280, dazzle: 1.5, selfHeal: 20, allyHeal: 35, auraRange: 240, fuelGain: 25, desc: 'Heals self and allies while blasting a solar cone that blinds foes and restores fuel on hit.' },
    passive: { id: 'warband', name: 'Warband Momentum', auraRange: 220, speedBonus: 0.10, fuelRegenBonus: 0.20, desc: 'Grants +10% move speed and +20% fuel regen to nearby allies.' },
    weaponDesc: 'Twin compound war-arrows fired cleanly on the gallop or mid-bound across courtyards.',
    strong: ['Elephant', 'Scorpion King', 'Rhino'],
    weak: ['Tiger', 'Dragon', 'Bear'],
    rig: { scale: 1.04, bodyW: 1.04, tail: 'equine', horse: true, jet: 'bronze' },
    palette: { primary: '#7a3420', accent: '#b82e26', trim: '#e8b848' },
    summary: 'Glide Nomad | War-Bow | War-Horn Flash (10s)',
  },
  rhino: {
    id: 'rhino',
    name: 'Rhino',
    role: 'Armoured Charger',
    built: true,
    hp: 134,
    speed: 184,
    fuel: 62,
    fuelRegen: 1.24,
    moveType: 'ground_charge',
    weapon: 'horncannon',
    ability: { id: 'bulwark', name: 'Bulwark Rush', cd: 9, dur: 2.2, dashV: 340, dr: 0.68, bashDmg: 44, push: 420, desc: 'Raises a frontal bronze barrier reducing incoming hits by 68% while bashing forward.' },
    passive: { id: 'front_plate', name: 'Front Plate', dr: 0.20, desc: 'Mitigates 20% frontal damage when facing attackers without firing.' },
    weaponDesc: 'Punchy automatic iron-spike cannon built for holding bridges and narrow lanes.',
    strong: ['Tiger', 'Dragon', 'Scorpion King'],
    weak: ['Centaur Warlord', 'Elephant', 'Langur'],
    rig: { scale: 1.08, bodyW: 1.18, tail: 'stub', jet: 'heavy' },
    palette: { primary: '#5d666e', accent: '#de9644', trim: '#d4c6aa' },
    summary: 'Ground Charge | Horn Cannon | Bulwark Rush (9s)',
  },
};

export const HERO_ORDER = ['langur', 'bear', 'tiger', 'elephant', 'dragon', 'scorpion', 'centaur', 'rhino'];
export const BUILT_HEROES = HERO_ORDER.filter((id) => HEROES[id].built);
// The hero a new player starts with.
export const DEFAULT_HERO = HEROES.bear && HEROES.bear.built ? 'bear' : BUILT_HEROES[0];
export const heroOf = (id) => HEROES[id] || HEROES[DEFAULT_HERO];

// Melee: an instant jab that kills any enemy in reach in one hit.
// lunge: forward speed the punch throws the body to; dash: how long that speed is held
export const MELEE = { anim: 0.14, cooldown: 0.4, reach: 60, height: 40, lunge: 420, dash: 0.08 };

export const SKILL = [
  // err: aim wobble (radians), turn: aim speed, react: delay before first shot, spread: extra bullet spread,
  // burst/pause: seconds of firing then holding fire
  { err: 0.32, turn: 3, react: 1.0, nade: 0.08, spread: 1.9, burst: 0.5, pause: 0.9 },
  { err: 0.21, turn: 4.8, react: 0.7, nade: 0.15, spread: 1.6, burst: 0.7, pause: 0.7 },
  { err: 0.13, turn: 7, react: 0.45, nade: 0.25, spread: 1.3, burst: 0.9, pause: 0.5 },
];

// Adaptive bots (offline only): each death of the player makes the bots a little easier, each kill
// a little harder, within these limits, measured in skill levels on top of the chosen difficulty.
export const ADAPT = { min: -1, max: 0.5, onDeath: -0.2, onKill: 0.05 };
// Skill blended between the levels above, for a fractional level (for example 0.6).
export function skillAt(level) {
  const x = Math.max(0, Math.min(2, level));
  const i = Math.min(1, Math.floor(x));
  const f = x - i;
  const a = SKILL[i];
  const b = SKILL[i + 1];
  const out = {};
  for (const k of Object.keys(a)) out[k] = a[k] + (b[k] - a[k]) * f;
  return out;
}

// Bots fire these guns (SMG and the rifles) one shot at a time instead of in bursts.
// gap: seconds between shots, picked at random in this range.
export const BOT_SINGLE = { guns: ['smg', 'assault', 'akm'], gap: [0.4, 0.7] };

export const BOT_NAMES = ['Rook', 'Vexa', 'Gizmo', 'Tank', 'Moth', 'Blitz', 'Kilo', 'Zinc', 'Rust', 'Pike', 'Dozer', 'Echo', 'Flint', 'Sable', 'Crank', 'Bolt'];
export const FFA_COLORS = ['#e8564a', '#3d8bf0', '#5cc46a', '#b36ae0', '#e0d24a', '#4ad3d3', '#f07ab0', '#9aa3ad', '#f2a93b'];
export const PLAYER_COLORS = ['#f2a93b', '#5cc46a', '#b36ae0', '#4ad3d3', '#f07ab0', '#e0d24a'];
export const TEAM_COLORS = { A: '#e8564a', B: '#3d8bf0' };
export const TEAM_NAMES = { A: 'Red', B: 'Blue' };
export const SURV_COLOR = '#8f9aa5';

// Weapons bots may start a survival wave with, unlocked by wave number.
// Weapons kept in the code but not offered in the game for now.
export const RETIRED = ['rail'];

// Quick Play waves: you against bots that get more numerous and better armed each wave.
// bots: how many in the wave; guns: what they spawn with; cap: best gun rank they may pick up;
// skill: added to the chosen difficulty; nades: grenades each bot carries.
export const WAVES = [
  { bots: 1, guns: ['pistol'], cap: 0, skill: -1, nades: 0 },
  { bots: 2, guns: ['pistol', 'smg'], cap: 2, skill: -1, nades: 0 },
  { bots: 3, guns: ['smg', 'shotgun', 'assault'], cap: 4, skill: 0, nades: 1 },
  { bots: 4, guns: ['assault', 'akm', 'shotgun', 'smg'], cap: 4, skill: 0, nades: 1 },
  { bots: 6, guns: ['assault', 'akm', 'shotgun', 'sniper', 'flamer', 'rocket'], cap: 9, skill: 1, nades: 2 },
];
