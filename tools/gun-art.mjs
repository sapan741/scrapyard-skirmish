// Our own gun art: vector sources for every weapon, side view, muzzle to the right.
// Each gun lists its viewBox size and the hand grip point; tools/render-guns.mjs turns
// these into the PNG sprites the game draws.
import * as assault from './guns/assault.mjs';
import * as pistol from './guns/pistol.mjs';
import * as smg from './guns/smg.mjs';
import * as shotgun from './guns/shotgun.mjs';
import * as sniper from './guns/sniper.mjs';
import * as rocket from './guns/rocket.mjs';
import * as flamer from './guns/flamer.mjs';
import * as akm from './guns/akm.mjs';
import { lighten } from './guns/tone.mjs';

const O = '#16181d'; // outline
const M = { base: '#4b5462', hi: '#7c8798', lo: '#323843' };
const P = { base: '#2c3038', hi: '#4a505b' };
const W = { base: '#9a5f33', hi: '#c98a50', lo: '#6c3f1f' };
const line = `stroke="${O}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const thin = `stroke="${O}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const rect = (x, y, w, h, fill, r = 2, s = line) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${s}/>`;
const path = (d, fill, s = line) => `<path d="${d}" fill="${fill}" ${s}/>`;
const hi = (x, y, w, h, fill, r = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const guard = (x, y) => path(`M${x} ${y} h18 q2 10 -6 14 h-6 q-4 -2 -4 -6`, 'none', thin);

export const GUNS = {
  pistol: {
    w: 124, h: 72, grip: [34, 34],
    svg: () => [
      path('M22 30 h24 l-4 34 q-1 4 -5 4 h-14 q-4 0 -4 -4 l-3 -26 z', P.base),
      hi(19, 40, 4, 22, P.hi),
      ...[44, 50, 56].map((y) => hi(22, y, 18, 1.6, '#1d2026')),
      guard(44, 32),
      path('M24 28 h76 v8 h-76 z', M.lo),
      rect(10, 10, 104, 20, M.base, 3),
      hi(14, 13, 94, 4, M.hi),
      ...[18, 23, 28, 33].map((x) => hi(x, 18, 2, 9, M.lo)),
      rect(110, 14, 10, 12, '#1f2228', 1.5),
      rect(98, 6, 6, 6, M.lo, 1, thin),
    ].join(''),
  },
  smg: {
    w: 204, h: 92, grip: [74, 46],
    svg: () => [
      path('M40 24 H8 V44 H40', 'none', `stroke="${O}" stroke-width="7" stroke-linejoin="round" fill="none"`),
      path('M40 24 H8 V44 H40', 'none', `stroke="${M.base}" stroke-width="3" stroke-linejoin="round" fill="none"`),
      rect(98, 42, 16, 46, P.base, 2),
      hi(101, 46, 3, 38, P.hi),
      path('M64 42 h20 l-4 36 q-1 4 -5 4 h-10 q-4 0 -4 -4 z', P.base),
      hi(66, 48, 3, 26, P.hi),
      guard(84, 42),
      rect(150, 26, 48, 10, M.lo, 2),
      ...[158, 168, 178, 188].map((x) => `<circle cx="${x}" cy="31" r="2.2" fill="#14161a"/>`),
      rect(38, 16, 116, 28, M.base, 4),
      hi(42, 19, 108, 5, M.hi),
      rect(136, 8, 6, 9, M.lo, 1, thin),
      rect(48, 9, 8, 8, M.lo, 1, thin),
      rect(196, 24, 6, 14, '#1f2228', 1.5, thin),
    ].join(''),
  },
  assault: { w: assault.W, h: assault.H, grip: assault.GRIP, svg: () => assault.carbine('as') },
  shotgun: {
    w: 282, h: 82, grip: [98, 44],
    svg: () => [
      path('M4 32 Q2 26 10 26 H84 V44 Q70 46 60 54 L18 62 Q6 62 4 54 Z', W.base),
      path('M12 31 H78 V36 L16 44 Z', W.hi, 'stroke="none"'),
      guard(100, 42),
      rect(138, 20, 140, 10, M.lo, 2),
      hi(142, 22, 132, 3, M.hi),
      rect(138, 32, 104, 9, M.base, 2),
      rect(270, 15, 5, 7, M.lo, 1, thin),
      rect(82, 18, 60, 26, M.base, 3),
      hi(86, 21, 52, 5, M.hi),
      rect(168, 29, 58, 16, W.base, 4),
      ...[176, 184, 192, 200, 208, 216].map((x) => hi(x, 32, 3, 10, W.lo)),
      hi(170, 30, 54, 3, W.hi),
    ].join(''),
  },
  sniper: {
    w: 302, h: 104, grip: [104, 60],
    svg: () => [
      path('M4 46 Q4 40 10 40 H98 V60 Q92 62 86 70 L72 84 Q60 92 40 90 L12 86 Q4 84 4 76 Z', P.base),
      path('M30 58 Q30 52 38 52 H62 Q70 52 66 60 L58 70 Q54 74 46 74 H38 Q30 74 30 66 Z', '#9fc6e6', thin),
      hi(8, 44, 86, 4, P.hi),
      rect(134, 56, 16, 14, '#2a2d33', 2),
      guard(108, 58),
      path('M176 44 H292 V50 H176 Z', M.lo),
      hi(180, 45, 108, 1.8, M.hi),
      rect(288, 41, 12, 12, '#1f2228', 2),
      rect(96, 38, 82, 22, M.base, 3),
      hi(100, 41, 74, 4, M.hi),
      `<circle cx="150" cy="64" r="5" fill="${M.hi}" ${thin}/>`,
      rect(116, 30, 8, 10, M.lo, 1, thin),
      rect(156, 30, 8, 10, M.lo, 1, thin),
      rect(104, 22, 76, 12, '#22262d', 5),
      path('M176 20 L194 14 V42 L176 36 Z', '#22262d'),
      path('M104 20 L94 17 V39 L104 36 Z', '#22262d'),
      hi(110, 24, 62, 3, '#3d434d'),
      path('M192 16 L193 40', 'none', `stroke="#7fd0ff" stroke-width="2.5"`),
    ].join(''),
  },
  rocket: {
    w: 262, h: 92, grip: [110, 52],
    svg: () => [
      path('M102 48 h18 l-3 30 q-1 5 -6 5 h-8 q-5 0 -5 -5 z', P.base),
      path('M150 48 h14 l-2 24 q-1 4 -5 4 h-4 q-4 0 -4 -4 z', P.base),
      guard(118, 48),
      path('M2 16 L26 22 V52 L2 58 Z', '#4c5a30'),
      rect(22, 22, 210, 28, '#5d6e3a', 6),
      hi(26, 25, 202, 5, '#86995a'),
      rect(60, 22, 10, 28, '#d8b23a', 1, thin),
      rect(190, 22, 10, 28, '#d8b23a', 1, thin),
      path('M230 24 Q252 26 260 36 Q252 46 230 48 Z', '#c9a46a'),
      path('M246 28 Q256 31 260 36 Q256 41 246 44 Z', '#c0442d', 'stroke="none"'),
      rect(124, 10, 30, 13, '#3d4824', 2),
      rect(142, 4, 6, 7, '#3d4824', 1, thin),
    ].join(''),
  },
  flamer: {
    w: 242, h: 92, grip: [60, 40],
    svg: () => [
      rect(2, 22, 42, 18, P.base, 4),
      hi(6, 25, 34, 3, P.hi),
      path('M52 38 h16 l-3 32 q-1 5 -6 5 h-6 q-5 0 -5 -5 z', P.base),
      guard(66, 38),
      rect(64, 42, 108, 30, '#c9382a', 14),
      hi(72, 46, 92, 6, '#ef6b4f', 3),
      rect(110, 40, 8, 34, '#8c2419', 1, thin),
      `<circle cx="88" cy="57" r="6" fill="#f4d35e" ${thin}/>`,
      path('M88 53 L90 57', 'none', thin),
      rect(42, 24, 160, 14, M.base, 4),
      hi(46, 27, 152, 3, M.hi),
      path('M200 22 L232 16 V46 L200 40 Z', M.lo),
      hi(204, 24, 24, 3, M.hi),
      rect(176, 36, 12, 20, P.base, 3),
      `<circle cx="234" cy="50" r="3.5" fill="#5fb8ff" ${thin}/>`,
    ].join(''),
  },
  rail: {
    w: 282, h: 92, grip: [90, 54],
    svg: () => [
      rect(2, 26, 40, 20, '#2a2f3a', 4),
      path('M82 50 h18 l-3 30 q-1 5 -6 5 h-8 q-5 0 -5 -5 z', '#22262e'),
      guard(98, 50),
      rect(196, 24, 82, 7, '#3a4150', 2),
      rect(196, 41, 82, 7, '#3a4150', 2),
      ...[206, 222, 238, 254].map((x) => rect(x, 20, 9, 32, '#4b5568', 2, thin)),
      `<rect x="200" y="33" width="76" height="6" rx="3" fill="#39e0ff"/>`,
      `<rect x="200" y="34.5" width="76" height="3" rx="1.5" fill="#e9fdff"/>`,
      path('M40 22 H190 Q204 22 204 36 Q204 52 190 52 H40 Z', '#2a2f3a'),
      hi(46, 26, 140, 4, '#4a5466'),
      rect(60, 38, 120, 5, '#39e0ff', 2, 'stroke="none"'),
      rect(62, 39.5, 116, 2, '#e9fdff', 1, 'stroke="none"'),
      rect(130, 12, 34, 11, '#22262e', 3),
      `<circle cx="160" cy="17" r="2.5" fill="#39e0ff"/>`,
    ].join(''),
  },
};

// Detailed art for the current weapon set replaces the older simple drawings above.
const art = (m, tag, fn = 'draw') => ({ w: m.W, h: m.H, grip: m.GRIP, svg: () => lighten(m[fn](tag)) });
Object.assign(GUNS, {
  assault: art(assault, 'as', 'carbine'),
  pistol: art(pistol, 'ps'),
  smg: art(smg, 'sm'),
  shotgun: art(shotgun, 'sg'),
  sniper: art(sniper, 'sn'),
  rocket: art(rocket, 'rk'),
  flamer: art(flamer, 'fl'),
  akm: art(akm, 'ak'),
});

export function svgOf(key) {
  const g = GUNS[key];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${g.w + 8} ${g.h + 8}" width="${g.w + 8}" height="${g.h + 8}">${g.svg()}</svg>`;
}
