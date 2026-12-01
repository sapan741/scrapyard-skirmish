// Weapon sprites ("Pixel Guns" by datDev). Drawn with the hand grip at the origin and the
// muzzle toward +x, in gun units (one unit is one world pixel at scale 1).
import { WEAPONS } from './config.js';
import { IMG } from './sprites.js';

// grip: where the hand holds the gun, as a fraction of the image width and height
export const GUN_ART = {
  pistol: { img: 'gun_pistol', grip: [0.25, 0.55] },
  smg: { img: 'gun_smg', grip: [0.25, 0.55] },
  assault: { img: 'gun_assault', grip: [0.25, 0.6] },
  shotgun: { img: 'gun_shotgun', grip: [0.1, 0.62] },
  sniper: { img: 'gun_sniper', grip: [0.18, 0.72] },
  rocket: { img: 'gun_rocket', grip: [0.3, 0.62] },
  flamer: { img: 'gun_flamer', grip: [0.22, 0.62] },
  rail: { img: 'gun_rail', grip: [0.25, 0.62] },
};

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
