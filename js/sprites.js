// Image sprites (Kenney CC0 packs, see assets/sprites/LICENSE.txt).
// Outside a browser (headless tests, game server) every entry is a blank stand-in.
const BASE = 'assets/sprites/';

// Characters players can choose (our own vector art, rendered at 4x) and the skins bots wear.
export const CHARS = ['trooper', 'nova', 'brute', 'ghost', 'cyber', 'ranger'];
export const CHAR_NAMES = { trooper: 'Trooper', nova: 'Nova', brute: 'Brute', ghost: 'Ghost', cyber: 'Cyber', ranger: 'Ranger' };
// Bots are friendly white robots in four eye-light colours.
export const BOT_SKINS = ['robo_cyan', 'robo_lime', 'robo_pink', 'robo_amber'];
export const SKINS = [...CHARS, ...BOT_SKINS];
// All skins are our vector art at 4x; their images report their rig size.
const HD_SKINS = SKINS;
const HD = 4;
const PARTS = ['head', 'head_hurt', 'head_focus', 'body_front', 'arm', 'hand', 'leg'];

const LIST = {
  flame: 'fx/flame.png',
};
for (const k of ['pistol', 'smg', 'assault', 'akm', 'shotgun', 'sniper', 'rocket', 'flamer', 'rail']) LIST[`gun_${k}`] = `guns/${k}.png`;
for (const k of ['frag', 'gas', 'prox']) LIST[`nade_${k}`] = `guns/nade_${k}.png`;
export const SMOKE_FRAMES = 5;
for (let i = 0; i < SMOKE_FRAMES; i++) LIST[`smoke${i}`] = `fx/smoke_${i}.png`;
for (const s of SKINS) for (const p of PARTS) LIST[`${s}.${p}`] = `chars/${s}/${p}.png`;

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
