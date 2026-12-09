// Shared mutable game state. Kept in one place so systems stay decoupled.
export const G = {
  state: 'menu', // menu | play | end
  paused: false,
  mode: 'ffa', // ffa | tdm | surv
  settings: null,
  map: null,
  solids: [],
  soldiers: [],
  player: null,
  bullets: [],
  nades: [],
  traps: [],
  clouds: [],
  drops: [],
  spots: [],
  particles: [],
  decals: [],
  corpses: [],
  beams: [],
  dmgNums: [],
  feed: [],
  msgs: [],
  hurtDirs: [],
  time: 0,
  clock: 0,
  teamScore: { A: 0, B: 0 },
  wave: 0,
  waveQueue: 0,
  waveT: 0,
  spawnT: 0,
  score: 0,
  ending: 0,
  shake: 0,
  hitMark: 0,
  hurtFlash: 0,
  killer: null,
  pickPrompt: null,
  nadeHold: false,
  touch: false,
  showBoard: false,
  nextId: 1,
  sndBudget: 0,
  hooks: {},
  lowFx: false,
  hitStop: 0,
  speed: 0.8,
};

export const cam = { x: 0, y: 0, scale: 1, vw: 1300, vh: 740, zoom: false };

export const view = { W: 800, H: 450, DPR: 1, safe: { l: 0, r: 0, t: 0, b: 0 } };

export function resetWorld() {
  cam.lx = 0;
  cam.vy = 0;
  cam.ly = 0;
  cam.fid = null;
  cam.fx = 0;
  cam.fy = 0;
  G.spectate = false;
  G.specTarget = null;
  G.bullets = [];
  G.nades = [];
  G.traps = [];
  G.clouds = [];
  G.drops = [];
  G.particles = [];
  G.decals = [];
  G.corpses = [];
  G.beams = [];
  G.dmgNums = [];
  G.feed = [];
  G.msgs = [];
  G.hurtDirs = [];
  G.soldiers = [];
  G.player = null;
  G.killer = null;
  G.pickPrompt = null;
  G.nadeHold = false;
  G.time = 0;
  G.teamScore = { A: 0, B: 0 };
  G.wave = 0;
  G.won = false;
  G.waveQueue = 0;
  G.waveT = 0;
  G.spawnT = 0;
  G.score = 0;
  G.speedBonus = 0;
  G.ending = 0;
  G.shake = 0;
  G.hitMark = 0;
  G.hurtFlash = 0;
  G.showBoard = false;
  G.paused = false;
  G.train = null;
}

export function message(text, color = '#fff', dur = 1.6, size = 28) {
  G.msgs.push({ text, color, t: dur, dur, size });
  if (G.msgs.length > 3) G.msgs.shift();
}
