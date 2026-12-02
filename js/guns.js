// Weapon sprites: our own vector art (tools/gun-art.mjs, rendered by tools/render-guns.mjs).
// Drawn with the hand grip at the origin and the muzzle toward +x, in gun units.
import { WEAPONS } from './config.js';
import { IMG } from './sprites.js';

// grip: where the hand holds the gun, as a fraction of the image width and height
export const GUN_ART = {
  pistol: { img: 'gun_pistol', grip: [0.279, 0.485] },
  smg: { img: 'gun_smg', grip: [0.497, 0.543] },
  assault: { img: 'gun_assault', grip: [0.342, 0.53] },
  akm: { img: 'gun_akm', grip: [0.333, 0.515] },
  shotgun: { img: 'gun_shotgun', grip: [0.182, 0.509] },
  sniper: { img: 'gun_sniper', grip: [0.332, 0.591] },
  rocket: { img: 'gun_rocket', grip: [0.597, 0.591] },
  flamer: { img: 'gun_flamer', grip: [0.141, 0.556] },
  rail: { img: 'gun_rail', grip: [0.324, 0.58] },
};

// Whole gun fitted into a box and centred, at full image quality (for prompts and buttons).
export function drawGunFit(ctx, key, cx, cy, maxW, maxH) {
  const art = GUN_ART[key] || GUN_ART.pistol;
  const im = IMG[art.img];
  if (!im || im.stub || !im.width) return;
  const k = Math.min(maxW / im.width, maxH / im.height);
  const w = im.width * k;
  const h = im.height * k;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h);
  ctx.restore();
}

// Where the loaded rocket starts on the launcher art, as a fraction of the image width:
// an empty launcher is drawn cut off there, so the warhead vanishes after a shot.
const ROCKET_LOADED_FROM = 0.745;

// Gun drawn so the grip-to-muzzle distance matches the weapon's length.
export function drawGunSprite(ctx, key, s = 1, empty = false) {
  const art = GUN_ART[key] || GUN_ART.pistol;
  const im = IMG[art.img];
  if (!im || im.stub || !im.width) return;
  const d = WEAPONS[key] || WEAPONS.pistol;
  const k = ((d.len + 4) * s) / (im.width * (1 - art.grip[0]));
  const w = im.width * k;
  const h = im.height * k;
  if (empty && key === 'rocket') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-art.grip[0] * w, -art.grip[1] * h, w * ROCKET_LOADED_FROM, h);
    ctx.clip();
    ctx.drawImage(im, -art.grip[0] * w, -art.grip[1] * h, w, h);
    ctx.restore();
    return;
  }
  ctx.drawImage(im, -art.grip[0] * w, -art.grip[1] * h, w, h);
}
