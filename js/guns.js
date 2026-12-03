// Weapon sprites: our own vector art (tools/gun-art.mjs, rendered by tools/render-guns.mjs).
// Drawn with the hand grip at the origin and the muzzle toward +x, in gun units.
import { WEAPONS } from './config.js';
import { IMG } from './sprites.js';

// grip: where the hand holds the gun, as a fraction of the image width and height
export const GUN_ART = {
  pistol: { img: 'gun_pistol', grip: [0.302, 0.591] },
  smg: { img: 'gun_smg', grip: [0.400, 0.500] },
  assault: { img: 'gun_assault', grip: [0.398, 0.500] },
  akm: { img: 'gun_akm', grip: [0.395, 0.500] },
  shotgun: { img: 'gun_shotgun', grip: [0.328, 0.520] },
  sniper: { img: 'gun_sniper', grip: [0.374, 0.500] },
  rocket: { img: 'gun_rocket', grip: [0.368, 0.500] },
  flamer: { img: 'gun_flamer', grip: [0.274, 0.519] },
  chakra: { img: 'gun_chakra', grip: [0.500, 0.500] },
  trishul: { img: 'gun_trishul', grip: [0.341, 0.500] },
  gada: { img: 'gun_gada', grip: [0.216, 0.500] },
  rail: { img: 'gun_rail', grip: [0.387, 0.500] },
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
