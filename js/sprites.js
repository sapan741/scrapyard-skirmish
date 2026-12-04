// Image sprites (Kenney CC0 packs, see assets/sprites/LICENSE.txt).
// Outside a browser (headless tests, game server) every entry is a blank stand-in.
const BASE = 'assets/sprites/';

// Animal-warrior hero sprites (rendered at 4x) and fallback skins.
export const HERO_SKINS = ['langur', 'bear', 'tiger', 'elephant', 'dragon', 'scorpion', 'centaur', 'rhino'];
export const CHARS = ['langur', 'bear', 'tiger', 'elephant', 'dragon', 'scorpion', 'centaur', 'rhino'];
export const CHAR_NAMES = {
  langur: 'Langur',
  bear: 'Bear',
  tiger: 'Tiger',
  elephant: 'Elephant',
  dragon: 'Dragon',
  scorpion: 'Scorpion King',
  centaur: 'Centaur Warlord',
  rhino: 'Rhino',
};
// Bots also use animal-warrior hero skins; legacy trooper skins stay mapped cleanly if referenced.
export const BOT_SKINS = ['robo_cyan', 'robo_lime', 'robo_pink', 'robo_amber'];
export const LEGACY_SKINS = ['trooper', 'nova', 'brute', 'ghost', 'cyber', 'ranger'];
export const SKINS = [...CHARS, ...LEGACY_SKINS, ...BOT_SKINS];
const HD_SKINS = SKINS;
const HD = 4;
const PARTS = ['head', 'head_hurt', 'head_focus', 'body_front', 'arm', 'hand', 'leg'];

const LIST = {
  flame: 'fx/flame.png',
};
for (const k of ['pistol', 'smg', 'assault', 'akm', 'shotgun', 'sniper', 'rocket', 'flamer', 'rail', 'gada', 'chakra', 'trishul', 'katar', 'mortar', 'dragonfire', 'stinger', 'warbow', 'horncannon']) LIST[`gun_${k}`] = `guns/${k}.png`;
for (const k of ['frag', 'gas', 'prox']) LIST[`nade_${k}`] = `guns/nade_${k}.png`;
export const SMOKE_FRAMES = 5;
for (let i = 0; i < SMOKE_FRAMES; i++) LIST[`smoke${i}`] = `fx/smoke_${i}.png`;
for (const s of SKINS) for (const p of PARTS) LIST[`${s}.${p}`] = `chars/${s}/${p}.png`;
for (const s of HERO_SKINS) LIST[`${s}.tail`] = `chars/${s}/tail.png`;
LIST['dragon.wings'] = 'chars/dragon/wings.png';
LIST['centaur.horse'] = 'chars/centaur/horse.png';

export const IMG = {};
const browser = typeof Image !== 'undefined';
let loaded = !browser;

export function spritesReady() {
  return loaded;
}

export function loadSprites() {
  const keys = Object.keys(LIST);
  if (!browser) {
    for (const k of keys) IMG[k] = { width: 128, height: 128, stub: true };
    return Promise.resolve();
  }
  return Promise.all(keys.map((k) => new Promise((resolve) => {
    const im = new Image();
    im.onload = () => {
      if (HD_SKINS.some((s) => k.startsWith(s + '.'))) {
        im.width = im.naturalWidth / HD;
        im.height = im.naturalHeight / HD;
      }
      resolve();
    };
    im.onerror = () => resolve();
    im.src = BASE + LIST[k];
    IMG[k] = im;
  }))).then(() => { loaded = true; });
}

if (!browser) loadSprites();

// A repeating fill of `img` where one tile covers `size` world units, anchored to world 0,0.
export function tilePattern(g, img, size) {
  if (!img || img.stub || !img.width) return null;
  const p = g.createPattern(img, 'repeat');
  if (p && p.setTransform && typeof DOMMatrix !== 'undefined') {
    const k = size / img.width;
    p.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0]));
  }
  return p;
}
