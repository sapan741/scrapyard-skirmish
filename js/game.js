import { G, cam, view, resetWorld, message } from './state.js';
import { loadMapArt } from './terrain.js';
import { SPEEDS, ONLINE_SPEED, PHYS, BODY, MATCH, WEAPONS, BOT_NAMES, FFA_COLORS, TEAM_COLORS, SURV_COLOR, WAVES, NADES, NADE_TYPES, BOT_PACE, BOT_JET, RETIRED, HEROES, BUILT_HEROES, MOVE_TYPES, heroOf, zoomOf, zoomView } from './config.js';
import { MAPS, TRAINING } from './maps.js';
import { startTraining, updateTraining } from './training.js';
import { clamp, approach, shuffle, pick, store, lerp } from './util.js';
import { moveBody, overlapSolid } from './physics.js';
import { Snd } from './audio.js';
import { fire, updateParticles, landingFx, padFx, sparks, smoke, shakeAt } from './fx.js';
import {
  isEnemy, center, makeSoldier, spawnSoldier, tryFire, startReload, finishReload, swapWeapon, withOffhand, throwNade, melee, hurt, kill,
  triggerAbility, landVaultSlam, updateBullets, updateNades, updateTraps, updateItems, handlePickups, curW, volAt,
} from './combat.js';
import { botThink } from './ai.js';

function setCrouch(s, want) {
  if (want && !s.crouch) {
    s.y += BODY.H - BODY.CH;
    s.h = BODY.CH;
    s.crouch = true;
  } else if (!want && s.crouch) {
    const ny = s.y - (BODY.H - BODY.CH);
    if (!overlapSolid(s.x, ny, s.w, BODY.H)) {
      s.y = ny;
      s.h = BODY.H;
      s.crouch = false;
    }
  }
}

// Throttle, nozzle gimbal and body lean, smoothed so the jet reads as a physical engine.
function updateThrusters(s, dt) {
  const I = s.in;
  const lowFuel = s.fuel < 12;
  const target = s.jetting ? (lowFuel ? (Math.random() < 0.35 ? 0.15 : 0.75) : 1) : 0;
  s.thrust += (target - s.thrust) * Math.min(1, dt * (target > s.thrust ? 14 : 7));
  // Exhaust points away from where the pilot is pushing: fly right, flames angle back-left.
  const angT = clamp(-(I.mx * 0.5 + s.vx / 700), -0.75, 0.75);
  s.thrustAng += (angT - s.thrustAng) * Math.min(1, dt * 9);
  const leanT = s.onGround ? clamp(s.vx / PHYS.MOVE, -1, 1) * 0.06 : clamp(s.vx / 260, -1, 1) * 0.22;
  s.lean += (leanT - s.lean) * Math.min(1, dt * 8);
  thrusterFx(s);
}

// Jet-boot ignition sound. Everyone flies on clean jet boots: the flames are drawn by the
// renderer, with no smoke puff, trail or ground dust. The server skips it.
export function thrusterFx(s) {
  if (G.headless) { s.wasJetting = s.jetting; return; }
  if (s.jetting && !s.wasJetting) Snd.play('ignite', s === G.player ? 0.8 : volAt(s.x, s.y) * 0.4, s.x);
  s.wasJetting = s.jetting;
}

// Reusable list of living centaurs for warband aura checks (rebuilt once per tick or match).
const centaurs = [];
let centaurTime = -1;
let centaurRef = null;
function refreshCentaurs() {
  centaurTime = G.time;
  centaurRef = G.soldiers;
  centaurs.length = 0;
  for (let i = 0; i < G.soldiers.length; i++) {
    const c = G.soldiers[i];
    if (c.alive && c.hero === 'centaur') centaurs.push(c);
  }
}

function warbandBonus(s) {
  if (centaurTime !== G.time || centaurRef !== G.soldiers) refreshCentaurs();
  if (!centaurs.length) return null;
  const scx = s.x + s.w / 2;
  const scy = s.y + s.h / 2;
  const h = HEROES.centaur;
  const r2 = h.passive.auraRange * h.passive.auraRange;
  for (let i = 0; i < centaurs.length; i++) {
    const c = centaurs[i];
    if (!c.alive || isEnemy(s, c)) continue;
    const dx = c.x + c.w / 2 - scx;
    const dy = c.y + c.h / 2 - scy;
    if (dx * dx + dy * dy <= r2) return h.passive;
  }
  return null;
}

function updateHeroActive(s, dt, h) {
  s.pounceKillT = Math.max(0, (s.pounceKillT || 0) - dt);
  s.slowT = Math.max(0, (s.slowT || 0) - dt);
  s.dazzleT = Math.max(0, (s.dazzleT || 0) - dt);
  if (s.pounceT > 0) {
    s.pounceT = Math.max(0, s.pounceT - dt);
    if (!s.pounceHit) {
      const sc = center(s);
      for (const v of G.soldiers) {
        if (!v.alive || v === s || !isEnemy(s, v)) continue;
        const vc = center(v);
        if (Math.hypot(vc.x - sc.x, vc.y - sc.y) > 36) continue;
        s.pounceHit = true;
        hurt(v, h.ability.dmg, s, 'pounce', { kx: Math.cos(s.aim) * 240, ky: -150, hx: sc.x });
        sparks(vc.x, vc.y, 10, '#ffda70', 240);
        Snd.play('punch', s === G.player || v === G.player ? 0.85 : volAt(vc.x, vc.y) * 0.5, vc.x);
        break;
      }
    }
  }
  if (s.stampedeT > 0) {
    s.stampedeT = Math.max(0, s.stampedeT - dt);
    const probeX = s.x + s.w / 2 + s.facing * 24;
    const nearPit = s.bot && s.onGround && (G.map.pits || []).some((p) => probeX >= p[0] - 8 && probeX <= p[1] + 8 && s.y + s.h >= p[2] - 40);
    if (nearPit) {
      s.stampedeT = 0;
      s.dashT = 0;
    } else {
      s.vx = s.facing * h.ability.dashV;
      if (Math.random() < 0.6) smoke(s.x + s.w / 2 - s.facing * 12, s.y + s.h - 4, 1, 8, 'rgba(200,180,140,');
      for (const v of G.soldiers) {
        if (!v.alive || v === s || !isEnemy(s, v) || s.stampedeHit.has(v.id)) continue;
        if (v.x + v.w < s.x - 10 || v.x > s.x + s.w + 10 || v.y + v.h < s.y - 4 || v.y > s.y + s.h + 8) continue;
        s.stampedeHit.add(v.id);
        const wallSlam = overlapSolid(v.x + s.facing * 24, v.y + 4, v.w, v.h - 8);
        hurt(v, h.ability.dmg + (wallSlam ? h.ability.wallDmg : 0), s, 'stampede', { kx: s.facing * h.ability.push, ky: -220, hx: s.x + s.w / 2 });
        if (wallSlam) v.stunT = Math.max(v.stunT || 0, 0.5);
        shakeAt(v.x + v.w / 2, v.y + v.h / 2, 7);
        Snd.play('punch', s === G.player || v === G.player ? 0.95 : volAt(v.x, v.y) * 0.6, v.x);
      }
    }
  }
  if (s.swoopT > 0) {
    s.swoopT = Math.max(0, s.swoopT - dt);
    if (Math.random() < 0.75) fire(s.x + s.w / 2, s.y + s.h / 2, 1, 8);
  }
  if (s.bulwarkT > 0) {
    s.bulwarkT = Math.max(0, s.bulwarkT - dt);
    const sc = center(s);
    for (const v of G.soldiers) {
      if (!v.alive || v === s || !isEnemy(s, v) || s.bulwarkHit.has(v.id)) continue;
      const vc = center(v);
      if ((vc.x - sc.x) * s.facing < -6 || Math.hypot(vc.x - sc.x, vc.y - sc.y) > 40) continue;
      s.bulwarkHit.add(v.id);
      hurt(v, h.ability.bashDmg, s, 'bulwark', { kx: s.facing * h.ability.push, ky: -175, hx: sc.x });
      sparks(vc.x, vc.y, 8, '#ffd27a', 220);
      Snd.play('punch', s === G.player || v === G.player ? 0.9 : volAt(vc.x, vc.y) * 0.55, vc.x);
    }
  }
}

// Movement physics for one soldier: running, crouch, leaps, jetpack, gravity, fuel and collisions.
// The server and offline matches run it inside updateSoldier; online, each phone also runs it for its
// own hero (predict = true, no sounds or landing effects) so the hero answers the sticks at once
// instead of waiting a round trip for the server (see net.js).
export function stepMovement(s, dt, predict = false) {
  const I = s.in;
  const h = s.hero ? HEROES[s.hero] : null;
  const mt = MOVE_TYPES[(h && h.moveType) || 'fly'] || MOVE_TYPES.fly;
  const maxFuel = s.maxFuel || (h ? h.fuel : 100);
  s.leapCD = Math.max(0, (s.leapCD || 0) - dt);
  s.wallFuelCD = Math.max(0, (s.wallFuelCD || 0) - dt);
  // stagger after being shoved: no jetpack and little control for a moment
  let mxIn = I.mx;
  let jetIn = I.jet;
  if (s.stunT > 0) {
    s.stunT -= dt;
    mxIn *= 0.15;
    jetIn = false;
  }
  if (s.braceT > 0 && jetIn) s.braceT = 0; // using thrusters cancels Earthen Brace early
  setCrouch(s, I.crouch && s.onGround && !jetIn);

  // wading through a shallow pool slows you down
  const wading = (G.map.pools || []).some((P) => s.x + s.w > P[0] && s.x < P[1] && s.y + s.h > P[2] + 4 && s.y < P[3]);
  const baseSpeed = h ? h.speed : PHYS.MOVE;
  const aura = warbandBonus(s);
  const pace = (s.bot ? BOT_PACE : 1) * (wading ? 0.55 : 1) * (s.slowT > 0 ? 0.45 : 1) * (aura ? 1 + aura.speedBonus : 1);
  if (mt.chargeMult > 1 && s.onGround && Math.abs(mxIn) > 0.3 && !s.crouch && s.braceT <= 0) {
    s.chargeT = Math.min(1, (s.chargeT || 0) + dt * 1.5);
  } else {
    s.chargeT = Math.max(0, (s.chargeT || 0) - dt * 3);
  }
  const chargeMul = 1 + (mt.chargeMult - 1) * (s.chargeT || 0);
  const braceMul = s.braceT > 0 ? 0.72 : 1;
  const bulwarkMul = s.bulwarkT > 0 && s.onGround ? 1.85 : 1;
  const max = (s.crouch ? PHYS.CROUCH_MOVE : baseSpeed) * pace * chargeMul * braceMul * bulwarkMul;
  const target = mxIn * max;
  const groundAcc = PHYS.GROUND_ACC * (mt.chargeMult > 1 ? 1.3 : 1);
  const airAcc = PHYS.AIR_ACC * (mt.hoverDamp && jetIn ? mt.hoverDamp : 1);
  const acc = Math.abs(s.vx) > max * 1.05 ? PHYS.KNOCK_DECAY : (s.onGround ? groundAcc : airAcc) * pace;
  // during a punch lunge the body keeps its forward speed
  if (s.dashT > 0) s.dashT -= dt;
  else s.vx = approach(s.vx, target, acc * dt);

  // Movement modes on top of jetpack physics:
  // high_leap launches sharply from ground/walls plus small hover jets;
  // hover slows lift for steady hovering; glide caps falling speed cleanly;
  // ground_charge surges along floors with light hop jets; fly uses classic thrusters.
  s.jetting = false;
  // a leap needs a fresh press: holding the jetpack on the ground lifts off on thrusters instead of bouncing
  const jetPressed = jetIn && !s.jetHeld;
  s.jetHeld = jetIn;
  if (mt.jumpV > 0 && jetPressed && s.onGround && s.leapCD <= 0 && s.fuel >= (mt.leapCost || 0)) {
    s.vy = -mt.jumpV;
    s.onGround = false;
    s.leapCD = 0.45;
    s.fuel = Math.max(0, s.fuel - (mt.leapCost || 0));
    if (!G.headless && !predict) Snd.play('leap', s === G.player ? 0.65 : volAt(s.x, s.y) * 0.3, s.x);
  }
  // boots without a leap kick off the ground on a fresh press instead of creeping up
  if (mt.jumpV <= 0 && jetPressed && s.onGround && s.fuel > 0) s.vy = Math.min(s.vy, -210);
  // Acrobat passive: wall touch mid-air refreshes stamina burst cleanly
  if (h && h.passive && h.passive.id === 'acrobat' && !s.onGround && s.hitWall !== 0 && s.wallFuelCD <= 0) {
    s.fuel = Math.min(maxFuel, s.fuel + h.passive.wallFuel);
    s.wallFuelCD = h.passive.wallCD;
    if (jetIn && s.leapCD <= 0) {
      s.vy = Math.min(s.vy, -mt.jumpV * 0.72);
      s.leapCD = 0.28;
    }
  }
  // running dry in the air: the fall starts gently and builds up to full gravity
  if (jetIn && s.fuel <= 0 && s.wasJetting && !s.onGround) s.dryT = PHYS.DRY_GLIDE;
  if (s.onGround || (jetIn && s.fuel > 0)) s.dryT = 0;
  const want = jetIn && s.fuel > 0 ? 1 : 0;
  // the boots reach full thrust in about 60 ms, so a push of the stick lifts at once
  s.jetPow = approach(s.jetPow || 0, want, dt * (want ? 16 : 10));
  if (want) {
    s.jetting = true;
    const drainMul = h && h.fuelDrainScale ? h.fuelDrainScale : 1;
    const burn = (PHYS.FUEL_USE * mt.fuelUseScale * drainMul) / (s.bot ? BOT_JET : 1);
    s.fuel = Math.max(0, s.fuel - burn * dt);
  }
  if (s.jetPow > 0.01) {
    const k = s.jetPow * mt.jetScale * (s.onGround ? 1.2 : 1);
    s.vy -= PHYS.JET_ACC * k * dt;
    if (s.onGround && s.vy < -40) s.onGround = false;
  }
  let grav = PHYS.GRAV;
  if (s.pounceT > 0 || s.swoopT > 0) grav *= 0.22;
  if (s.slamming && s.slamT > 0) {
    s.slamT -= dt;
    if (s.vy > -40) grav *= 1.65;
    if (s.slamT <= 0) s.slamming = false;
  }
  if (s.dryT > 0) {
    // gravity ramps from 25% to full over the glide, and the fall speed is held down
    const k = 1 - s.dryT / PHYS.DRY_GLIDE;
    grav *= 0.25 + 0.75 * k * k;
    if (s.vy > 120 + 600 * k) s.vy = 120 + 600 * k;
    s.dryT = Math.max(0, s.dryT - dt);
  }
  const baseRiseMax = mt.jumpV > 0 ? Math.min(PHYS.MAX_RISE, -mt.jumpV) : h && h.moveType === 'hover' ? PHYS.MAX_RISE * 0.85 : PHYS.MAX_RISE;
  const riseMax = s.bot ? baseRiseMax * 0.85 : baseRiseMax;
  const fallMax = mt.glideFall > 0 && jetIn && s.vy > 0 ? mt.glideFall : PHYS.MAX_FALL;
  s.vy = clamp(s.vy + grav * dt, riseMax, fallMax);
  s.wasJetting = s.jetting;
  if (s.jetting) s.fuelWait = h && h.airFuelRegen ? 0.18 : PHYS.FUEL_DELAY;
  else {
    s.fuelWait -= dt;
    if (s.fuelWait <= 0) {
      const airRate = PHYS.FUEL_REGEN_AIR + (h && h.airFuelRegen ? PHYS.FUEL_REGEN_GROUND * h.airFuelRegen : 0);
      const regen = (s.onGround ? PHYS.FUEL_REGEN_GROUND : airRate) * (h ? h.fuelRegen : 1) * (aura ? 1 + aura.fuelRegenBonus : 1) * (s.bot ? BOT_JET : 1);
      s.fuel = Math.min(maxFuel, s.fuel + regen * dt);
    }
  }

  const vyBefore = s.vy;
  const wasGround = s.onGround;
  moveBody(s, dt);
  if (s.slamming && !wasGround && s.onGround && !predict) landVaultSlam(s);
  if (!G.headless && !predict && !wasGround && s.onGround && vyBefore > 480) landingFx(s.x + s.w / 2, s.y + s.h, Math.min(1.5, vyBefore / 600));
  if (!predict && !wasGround && s.onGround && vyBefore > 260) Snd.play('land', s === G.player ? Math.min(1, vyBefore / 700) : volAt(s.x, s.y) * 0.4, s.x);
  updateThrusters(s, dt);
  // open sky: soft limit at the top of the world instead of a ceiling
  if (s.y < 12) { s.y = 12; if (s.vy < 0) s.vy = 0; }
  return jetIn;
}

function updateSoldier(s, dt) {
  if (!s.alive) {
    if (Number.isFinite(s.respawnT)) {
      s.respawnT -= dt / G.speed;
      if (s.respawnT <= 0) spawnSoldier(s);
    }
    return;
  }
  const I = s.in;
  const h = s.hero ? HEROES[s.hero] : null;
  const mt = MOVE_TYPES[(h && h.moveType) || 'fly'] || MOVE_TYPES.fly;
  const maxFuel = s.maxFuel || (h ? h.fuel : 100);
  s.spawnProt = Math.max(0, s.spawnProt - dt);
  s.fireCD -= dt;
  s.nadeCD -= dt;
  s.meleeCD -= dt;
  s.meleeAnim = Math.max(0, s.meleeAnim - dt);
  s.abilityCD = Math.max(0, (s.abilityCD || 0) - dt);
  if (s.braceT > 0) s.braceT = Math.max(0, s.braceT - dt);
  if (h) updateHeroActive(s, dt, h);
  // a held aim stick (I.rep) re-arms single-shot guns each time they are ready, like the bots
  if (!I.fire || I.rep || (s.bot && s.fireCD <= 0)) s.latch = false;
  if (s.dual) { s.fireCD2 -= dt; if (!I.fire || I.rep) s.latch2 = false; }

  const jetIn = stepMovement(s, dt);

  s.facing = Math.cos(s.aim) >= 0 ? 1 : -1;
  if (s.onGround) {
    const before = s.walk;
    s.walk += Math.abs(s.vx) * dt * 0.06;
    // a footstep each half stride
    if (Math.abs(s.vx) > 40 && Math.floor(before / Math.PI) !== Math.floor(s.walk / Math.PI)) {
      Snd.play('step', s === G.player ? (s.crouch ? 0.35 : 0.7) : volAt(s.x, s.y) * 0.35, s.x);
    }
  }

  if (s.reloadT > 0) {
    s.reloadT -= dt;
    if (s.reloadT <= 0) { s.reloadT = 0; finishReload(s); }
  }
  if (s.dual && s.reloadT2 > 0) {
    s.reloadT2 -= dt;
    if (s.reloadT2 <= 0) withOffhand(s, () => { s.reloadT = 0; finishReload(s); });
  }
  if (I.swap) { I.swap = false; swapWeapon(s); }
  if (I.reload) { I.reload = false; startReload(s); withOffhand(s, () => startReload(s)); }
  if (I.fire) { tryFire(s); withOffhand(s, () => tryFire(s)); }
  if (I.nade) { I.nade = false; throwNade(s); }
  if (I.melee) { I.melee = false; melee(s); }
  if (I.ability) { I.ability = false; triggerAbility(s); }

  if (h && h.passive && h.passive.glideHeal && !s.onGround && jetIn && s.vy > 10 && s.hp < s.maxHp && (s.venomT || 0) <= 0) {
    s.hp = Math.min(s.maxHp, s.hp + h.passive.glideHeal * dt);
  }
  if (G.time - s.lastHurt > MATCH.regenDelay && s.hp < s.maxHp && (s.venomT || 0) <= 0) {
    s.hp = Math.min(s.maxHp, s.hp + s.maxHp * MATCH.regenRate * dt);
  }
  if (s.venomT > 0) {
    s.venomT = Math.max(0, s.venomT - dt);
    hurt(s, 5.6 * dt, s.venomBy, 'venom', { silent: true });
    if (!s.alive) return;
  }
  if (s.burnT > 0) {
    s.burnT -= dt;
    hurt(s, 12 * dt, s.burnBy, 'burn', { silent: true });
    if (Math.random() < 0.5) fire(s.x + Math.random() * s.w, s.y + Math.random() * s.h, 1, 6);
  }
  if (!s.alive) return;
  // map features: toxic sludge and jump pads
  for (const hz of G.map.hazards) {
    if (s.x < hz.x + hz.w && s.x + s.w > hz.x && s.y < hz.y + hz.h && s.y + s.h > hz.y) {
      s.lastHurt = G.time;
      hurt(s, hz.dps * dt, null, 'toxic', { silent: true });
      if (Math.random() < 0.3) fire(s.x + Math.random() * s.w, s.y + s.h - 4, 1, 4);
      if (!s.alive) return;
    }
  }
  if (s.onGround) {
    const feet = s.y + s.h;
    for (const pd of G.map.pads) {
      if (Math.abs(feet - pd.y) < 3 && s.x + s.w > pd.x + 4 && s.x < pd.x + pd.w - 4) {
        s.vy = -pd.power;
        s.onGround = false;
        padFx(pd.x + pd.w / 2, pd.y);
        Snd.play('pad', s === G.player ? 0.9 : volAt(s.x, s.y) * 0.5);
      }
    }
  }
  handlePickups(s);
  // the falling whoosh as a soldier drops out of the bottom of the map
  if (s.y < G.map.h - 400) s.fallSfx = false;
  else if (!s.fallSfx && s.y > G.map.h - 120) {
    s.fallSfx = true;
    Snd.sample('fall', s === G.player ? 1 : volAt(s.x, s.y) * 0.6);
  }
  if (s.y > G.map.h + 200) {
    // name the drop in the kill feed ("Fell into the well")
    const cx = s.x + s.w / 2;
    const pit = (G.map.pits || []).find((q) => cx >= q[0] - 20 && cx <= q[1] + 20);
    s.fellInto = pit && pit[3] ? pit[3] : null;
    kill(s, null, 'fall', false);
    if (s === G.player) message(s.fellInto ? `YOU FELL INTO ${s.fellInto.toUpperCase()}` : 'YOU FELL', '#ff8a5c', 2.2, 26);
  }
}

// ---------------- Match flow ----------------

export function startMatch(settings) {
  resetWorld();
  G.settings = settings;
  G.mode = ['ffa', 'tdm', 'surv', 'train'].includes(settings.mode) ? settings.mode : 'ffa';
  // adaptive bots carry half of the last match's shift into the next one, so a struggling player
  // keeps some help and a strong player keeps some challenge
  G.adapt = (G.adapt || 0) * 0.5;
  G.map = G.mode === 'train' ? TRAINING : MAPS[+settings.map] || MAPS[0];
  loadMapArt(G.map);
  G.solids = G.map.solids;
  G.spots = G.map.spots.map((s) => ({ ...s, active: true, timer: 0 }));
  G.clock = MATCH.time;
  // Quick Play counts for the Vanveer Cup, so it always runs at normal speed: every score is earned the same way
  G.speed = settings.mode === 'surv' ? SPEEDS.normal : SPEEDS[settings.speed] || SPEEDS.normal;
  const skill = +settings.skill;
  const nb = 3; // fixed: Deathmatch is you vs 3 bots, Team Battle is 2 vs 2
  const names = shuffle(BOT_NAMES);

  const pHero = heroOf(settings.hero || settings.skin);
  const player = makeSoldier({
    name: (settings.name || 'Player').slice(0, 12),
    color: G.mode === 'tdm' ? TEAM_COLORS.A : settings.color,
    team: 'A',
    bot: false,
    hero: pHero.id,
    skin: pHero.id,
    backup: settings.loadout,
    lives: G.mode === 'surv' ? MATCH.survLives : Infinity,
  });
  G.player = player;
  G.soldiers.push(player);

  const botPool = shuffle(BUILT_HEROES.slice());
  const pickBotHero = (i) => (settings.botHeroes && settings.botHeroes[i]) || botPool[i % botPool.length];
  if (G.mode === 'ffa') {
    const colors = shuffle(FFA_COLORS.filter((c) => c !== settings.color));
    for (let i = 0; i < nb; i++) {
      const bh = heroOf(pickBotHero(i));
      G.soldiers.push(makeSoldier({ name: names[i % names.length], color: colors[i % colors.length], team: 'b' + i, bot: true, skill, hero: bh.id, skin: bh.id }));
    }
  } else if (G.mode === 'tdm') {
    const aBots = Math.ceil((nb + 1) / 2) - 1;
    for (let i = 0; i < nb; i++) {
      const team = i < aBots ? 'A' : 'B';
      const bh = heroOf(pickBotHero(i));
      G.soldiers.push(makeSoldier({ name: names[i % names.length], color: TEAM_COLORS[team], team, bot: true, skill, hero: bh.id, skin: bh.id }));
    }
  }
  for (const s of G.soldiers) spawnSoldier(s);
  if (G.mode === 'train') startTraining();
  else if (G.mode === 'surv') startWave(1);
  else message(G.mode === 'ffa' ? `DEATHMATCH  -  FIRST TO ${MATCH.ffaLimit}` : `TEAM DEATHMATCH  -  FIRST TO ${MATCH.tdmLimit}`, '#ffffff', 2.4, 24);

  cam.scale = computeScale();
  cam.vw = view.W / cam.scale;
  cam.vh = view.H / cam.scale;
  const m = G.map;
  cam.x = cam.vw >= m.w ? m.w / 2 : clamp(player.x + player.w / 2, cam.vw / 2, m.w - cam.vw / 2);
  cam.y = cam.vh >= m.h ? m.h / 2 : clamp(player.y + player.h / 2, cam.vh / 2, m.h - cam.vh / 2);
  cam.fid = player.id;
  cam.fx = player.x + player.w / 2;
  cam.fy = player.y + player.h / 2;
  cam.zoom = false;
  G.state = 'play';
}

function startWave(n) {
  G.wave = n;
  if (n > 1) Snd.sample('wave', 0.9);
  G.soldiers = G.soldiers.filter((s) => s === G.player || s.alive);
  G.waveQueue = WAVES[Math.min(n, WAVES.length) - 1].bots;
  G.spawnT = 1.2;
  G.waveT = 0;
  const p = G.player;
  if (n > 1) {
    if (p.alive) {
      p.hp = p.maxHp;
      for (const w of p.weapons) if (w && w.res >= 0) w.res = Math.max(w.res, WEAPONS[w.key].reserve);
      for (const t of NADE_TYPES) p.nades[t] = Math.min(NADES[t].max, p.nades[t] + 1);
    }
    if (n === 4) { p.lives++; message('+1 LIFE', '#7dff9a', 1.6, 22); }
    G.score += 250 * (n - 1);
  }
  const W = WAVES[n - 1];
  message(n === WAVES.length ? `FINAL WAVE  -  ${W.bots} BOTS` : `WAVE ${n} / ${WAVES.length}  -  ${W.bots} BOT${W.bots > 1 ? 'S' : ''}`, '#ffd25a', 2.2, 32);
  Snd.play('wave', 0.9);
}

function spawnWaveBot() {
  const n = G.wave;
  const W = WAVES[Math.min(n, WAVES.length) - 1];
  const base = +G.settings.skill;
  const used = new Set(G.soldiers.map((s) => s.name));
  const bh = heroOf(pick(BUILT_HEROES));
  const b = makeSoldier({
    name: pick(BOT_NAMES.filter((x) => !used.has(x))) || pick(BOT_NAMES),
    color: SURV_COLOR,
    team: 'X',
    bot: true,
    hero: bh.id,
    skin: bh.id,
    skill: clamp(base + W.skill, 0, 2),
    maxHp: Math.round(MATCH.botHp * (bh.hp / 100) * (1 + (n - 1) * 0.08)),
    primary: pick(W.guns),
  });
  b.gunCap = W.cap;
  G.soldiers.push(b);
  spawnSoldier(b);
  b.nades = { frag: 0, prox: 0, gas: 0 };
  b.spawnProt = 1;
}

// Online match: every human from the room roster plus bots to fill, all on the server.
export function startNetMatch(cfg) {
  resetWorld();
  const mi = MAPS[+cfg.map] ? +cfg.map : 0;
  G.settings = { mode: cfg.mode, map: String(mi), speed: 'fast', skill: String(cfg.skill ?? 1) };
  G.mode = cfg.mode === 'tdm' ? 'tdm' : 'ffa';
  G.map = MAPS[mi];
  loadMapArt(G.map);
  G.solids = G.map.solids;
  G.spots = G.map.spots.map((s) => ({ ...s, active: true, timer: 0 }));
  G.clock = cfg.time || MATCH.time;
  G.speed = ONLINE_SPEED;
  const humans = cfg.players || [];
  const nb = Math.max(0, Math.min(10 - humans.length, cfg.bots ?? 0));
  const names = shuffle(BOT_NAMES);
  const colors = shuffle(FFA_COLORS);
  let ci = 0;
  const used = new Set();
  humans.forEach((h, i) => {
    const team = G.mode === 'tdm' ? (i % 2 === 0 ? 'A' : 'B') : 'p' + i;
    let color = h.color || colors[ci++ % colors.length];
    if (G.mode === 'ffa' && used.has(color)) color = colors[ci++ % colors.length];
    used.add(color);
    const pHero = heroOf(h.skin);
    const s = makeSoldier({
      name: String(h.name || 'Player').slice(0, 12), color: G.mode === 'tdm' ? TEAM_COLORS[team] : color, team, bot: false, hero: pHero.id, skin: pHero.id,
      // the hero's signature weapon first, the Armory gun as the second weapon
      primary: pHero.weapon,
      backup: h.loadout && WEAPONS[h.loadout] && !RETIRED.includes(h.loadout) ? h.loadout : null,
    });
    s.pid = h.pid;
    G.soldiers.push(s);
  });
  let a = G.soldiers.filter((s) => s.team === 'A').length;
  let b = G.soldiers.filter((s) => s.team === 'B').length;
  for (let i = 0; i < nb; i++) {
    let team = 'b' + i;
    if (G.mode === 'tdm') { team = a <= b ? 'A' : 'B'; if (team === 'A') a++; else b++; }
    let color = colors[ci++ % colors.length];
    const bh = heroOf(BUILT_HEROES[i % BUILT_HEROES.length]);
    G.soldiers.push(makeSoldier({ name: names[i % names.length], color: G.mode === 'tdm' ? TEAM_COLORS[team] : color, team, bot: true, hero: bh.id, skin: bh.id, skill: +G.settings.skill }));
  }
  for (const s of G.soldiers) spawnSoldier(s);
  message(G.mode === 'ffa' ? `DEATHMATCH  -  FIRST TO ${MATCH.ffaLimit}` : `TEAM DEATHMATCH  -  FIRST TO ${MATCH.tdmLimit}`, '#ffffff', 2.4, 24);
  G.state = 'play';
}

function onKill(v, a) {
  if (G.mode === 'train') {
    if (v !== G.player) v.respawnT = Infinity; // targets and the practice bot stay down
    return;
  }
  if (G.mode === 'surv') {
    if (v !== G.player) v.respawnT = Infinity;
    else {
      v.lives--;
      if (v.lives <= 0) {
        v.respawnT = Infinity;
        G.ending = 2.5;
      }
    }
    return;
  }
  if (G.ending) return;
  if (G.mode === 'ffa' && a && a !== v && a.kills >= MATCH.ffaLimit) G.ending = 2.5;
  if (G.mode === 'tdm' && (G.teamScore.A >= MATCH.tdmLimit || G.teamScore.B >= MATCH.tdmLimit)) G.ending = 2.5;
}
G.hooks.onKill = onKill;

export function standings() {
  return G.soldiers
    .filter((s) => (G.mode !== 'surv' && G.mode !== 'train') || s === G.player)
    .slice()
    .sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
}

export function endMatch() {
  G.state = 'end';
  Snd.silence();
  const p = G.player;
  const res = {
    mode: G.mode,
    map: G.map.name,
    rows: standings().map((s) => ({ id: s.id, name: s.name, color: s.color, team: s.team, kills: s.kills, deaths: s.deaths, you: s === p, shots: s.shots, hits: s.hits, acc: s.shots ? Math.round((100 * s.hits) / s.shots) : 0, streak: s.bestStreak })),
    teamScore: { ...G.teamScore },
    wave: G.wave,
    score: G.score,
    best: 0,
    winner: null,
  };
  if (G.mode === 'ffa') {
    const top = standings()[0];
    res.winner = top === p ? 'You win' : `${top.name} wins`;
  } else if (G.mode === 'tdm') {
    const { A, B } = G.teamScore;
    res.winner = A === B ? 'Draw' : A > B ? 'Red team wins' : 'Blue team wins';
  } else if (G.mode === 'train') {
    res.winner = 'Training complete';
  } else {
    const best = store.get('survBest', 0);
    if (G.score > best) store.set('survBest', G.score);
    res.best = Math.max(best, G.score);
    res.won = !!G.won;
    res.winner = G.won ? 'You win  -  all waves cleared' : `Reached wave ${G.wave} of ${WAVES.length}`;
  }
  // the victory War Call when the player (or the player's team) wins
  const won = G.mode === 'ffa' ? res.winner === 'You win' : G.mode === 'tdm' ? (p && ((p.team === 'A' && G.teamScore.A > G.teamScore.B) || (p.team === 'B' && G.teamScore.B > G.teamScore.A))) : G.mode === 'train' ? false : !!G.won;
  if (won) Snd.brandPlay('victory');
  if (G.hooks.onEnd) G.hooks.onEnd(res);
}

// ---------------- Per-frame ----------------

export function update(realDt) {
  let dt = realDt * G.speed;
  if (G.ending > 0) {
    G.ending -= realDt;
    if (G.ending <= 0) { endMatch(); return; }
    dt *= 0.35;
  }
  G.time += dt;
  refreshCentaurs();
  if (G.mode !== 'surv' && G.mode !== 'train' && !G.ending) {
    G.clock -= realDt;
    if (G.clock <= 0) { G.clock = 0; G.ending = 1.5; }
  }

  for (const s of G.soldiers) if (s.bot && s.alive && !s.dummy) botThink(s, dt);
  if (G.mode === 'train') updateTraining(dt);
  for (const s of G.soldiers) updateSoldier(s, dt);
  updateBullets(dt);
  updateNades(dt);
  updateTraps(dt);
  updateItems(dt);

  if (G.mode === 'surv' && !G.ending) {
    const alive = G.soldiers.filter((s) => s !== G.player && s.alive).length;
    if (G.waveQueue > 0) {
      G.spawnT -= realDt;
      if (G.spawnT <= 0 && alive < 6) { spawnWaveBot(); G.waveQueue--; G.spawnT = 1.3; }
    } else if (alive === 0 && G.wave >= WAVES.length) {
      G.won = true;
      G.score += 1000;
      // speed bonus: 5 points for every second under 8 minutes, so fast clears rank higher in the Cup
      G.speedBonus = Math.max(0, Math.round((480 - G.time) * 5));
      G.score += G.speedBonus;
      message(G.speedBonus ? `ALL WAVES CLEARED  -  SPEED BONUS +${G.speedBonus}` : 'ALL WAVES CLEARED', '#7dff9a', 2.5, 34);
      G.ending = 2.5;
    } else if (alive === 0) {
      if (G.waveT <= 0) { G.waveT = 3.5; message('WAVE CLEARED', '#7dff9a', 2, 28); }
      G.waveT -= realDt;
      if (G.waveT <= 0.0001) startWave(G.wave + 1);
    }
  }
}

export function frameTimers(dt) {
  updateParticles(dt);
  G.shake = Math.max(0, G.shake - dt * 30);
  G.hitMark = Math.max(0, G.hitMark - dt);
  G.hurtFlash = Math.max(0, G.hurtFlash - dt * 0.8);
  for (let i = G.msgs.length - 1; i >= 0; i--) { G.msgs[i].t -= dt; if (G.msgs[i].t <= 0) G.msgs.splice(i, 1); }
  for (let i = G.feed.length - 1; i >= 0; i--) { G.feed[i].t -= dt; if (G.feed[i].t <= 0) G.feed.splice(i, 1); }
  for (let i = G.hurtDirs.length - 1; i >= 0; i--) { G.hurtDirs[i].t -= dt * 1.2; if (G.hurtDirs[i].t <= 0) G.hurtDirs.splice(i, 1); }
  Snd.setJet(G.state === 'play' && !G.paused && G.player && G.player.alive ? G.player.thrust : 0);
  Snd.setAmbience(G.state === 'play' && !G.paused, dt);
}

export function computeScale() {
  const { W, H } = view;
  const tall = !!(G.map && G.map.h > 1500);
  const fit = G.map ? Math.max(W / G.map.w, H / G.map.h) : 0;
  let s = G.touch ? Math.max(W / (tall ? 900 : 833), H / (tall ? 433 : 400)) : Math.max(W / 1000, H / 575);
  s = Math.max(s, fit);
  const p = G.player;
  if (cam.zoom && p && p.alive && curW(p)) {
    const z = zoomOf(curW(p).key);
    const floor = G.touch ? H / 860 : 0;
    if (z > 1) s = Math.min(s, Math.max(s / zoomView(z).out, fit, floor));
  }
  return s;
}

// Spectator camera: follow the leading fighter, change every few seconds or when they die.
function spectateCamera(dt) {
  G.specT = (G.specT || 0) - dt;
  const t = G.specTarget;
  if (!t || !t.alive || G.specT <= 0) {
    const alive = G.soldiers.filter((s) => s.alive);
    if (alive.length) {
      const humans = alive.filter((s) => !s.bot);
      const pool = humans.length ? humans : alive;
      pool.sort((a, b) => (b.kills || 0) - (a.kills || 0));
      const best = pool.slice(0, 3);
      const next = best.length > 1 && best[0] === t ? best[1 + Math.floor(Math.random() * (best.length - 1))] : best[0];
      if (next !== t) G.specTarget = next;
      G.specT = 7;
    }
  }
  const f = G.specTarget;
  const targetScale = computeScale(); // same framing as a player sees, so fighters read well on a projector
  cam.scale = cam.scale ? lerp(cam.scale, targetScale, 1 - Math.exp(-4 * dt)) : targetScale;
  cam.vw = view.W / cam.scale;
  cam.vh = view.H / cam.scale;
  const m = G.map;
  const tx = f ? f.x + f.w / 2 : m.w / 2;
  const ty = f ? f.y + f.h / 2 : m.h / 2;
  const k = 1 - Math.exp(-3.5 * dt);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  cam.x = cam.vw >= m.w ? m.w / 2 : clamp(cam.x, cam.vw / 2, m.w - cam.vw / 2);
  cam.y = cam.vh >= m.h ? m.h / 2 : clamp(cam.y, cam.vh / 2, m.h - cam.vh / 2);
}

export function updateCamera(dt, look) {
  const p = G.player;
  if (!p) { if (G.spectate && G.map) spectateCamera(dt); return; }
  let focus = p;
  if (!p.alive && G.killer && G.killer.alive) focus = G.killer;
  const targetScale = computeScale() * (G.shotZoom || 1); // shotZoom: close-ups for store art
  cam.scale = cam.scale ? lerp(cam.scale, targetScale, 1 - Math.exp(-10 * dt)) : targetScale;
  cam.vw = view.W / cam.scale;
  cam.vh = view.H / cam.scale;
  const fx = focus.x + focus.w / 2;
  const fy = focus.y + focus.h / 2;
  const focusSwitched = cam.fid !== focus.id || Math.hypot(fx - (cam.fx || fx), fy - (cam.fy || fy)) > 350;
  cam.fid = focus.id;
  cam.fx = fx;
  cam.fy = fy;
  // Keep look-ahead bounded so the hero always remains comfortably inside the frame at every zoom level.
  const want = focus === p && p.alive
    ? { x: clamp(look.x, -cam.vw * 0.24, cam.vw * 0.24), y: clamp(look.y, -cam.vh * 0.20, cam.vh * 0.20) }
    : { x: 0, y: 0 };
  if (focusSwitched) {
    cam.lx = want.x;
    cam.ly = want.y;
    cam.x = fx + cam.lx;
    cam.y = fy + cam.ly;
    cam.vy = 0;
  } else {
    const kl = 1 - Math.exp(-4.5 * dt);
    cam.lx = (cam.lx || 0) + (want.x - (cam.lx || 0)) * kl;
    cam.ly = (cam.ly || 0) + (want.y - (cam.ly || 0)) * kl;
    const tx = fx + cam.lx;
    const ty = fy + cam.ly;
    cam.x += (tx - cam.x) * (1 - Math.exp(-20 * dt));
    const wy = 13;
    const ey = cam.y - ty;
    const tmp = ((cam.vy || 0) + wy * ey) * dt;
    const ex = Math.exp(-wy * dt);
    cam.vy = ((cam.vy || 0) - wy * tmp) * ex;
    cam.y = ty + (ey + tmp) * ex;
  }
  const m = G.map;
  cam.x = cam.vw >= m.w ? m.w / 2 : clamp(cam.x, cam.vw / 2, m.w - cam.vw / 2);
  cam.y = cam.vh >= m.h ? m.h / 2 : clamp(cam.y, cam.vh / 2, m.h - cam.vh / 2);
}
