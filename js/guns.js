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
  rocket: { img: 'gun_rocket', grip: [0.579, 0.603] },
  flamer: { img: 'gun_flamer', grip: [0.141, 0.556] },
  rail: { img: 'gun_rail', grip: [0.324, 0.58] },
  gada: { img: 'gun_gada', grip: [0.216, 0.500] },
  chakra: { img: 'gun_chakra', grip: [0.500, 0.500] },
  trishul: { img: 'gun_trishul', grip: [0.341, 0.500] },
  katar: { img: 'gun_katar', grip: [0.227, 0.500] },
  mortar: { img: 'gun_mortar', grip: [0.320, 0.636] },
  dragonfire: { img: 'gun_dragonfire', grip: [0.292, 0.600] },
  stinger: { img: 'gun_stinger', grip: [0.295, 0.611] },
  warbow: { img: 'gun_warbow', grip: [0.444, 0.500] },
  horncannon: { img: 'gun_horncannon', grip: [0.326, 0.650] },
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

// Gun drawn so the grip-to-muzzle distance matches the weapon's length.
export function drawGunSprite(ctx, key, s = 1) {
  const art = GUN_ART[key] || GUN_ART.pistol;
  const im = IMG[art.img];
  if (!im || im.stub || !im.width) return;
  const d = WEAPONS[key] || WEAPONS.pistol;
  const k = ((d.len + 4) * s) / (im.width * (1 - art.grip[0]));
  const w = im.width * k;
  const h = im.height * k;
  ctx.drawImage(im, -art.grip[0] * w, -art.grip[1] * h, w, h);
}
