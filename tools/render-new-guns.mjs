// Renders the 6 additional signature weapon sprites for the 8-warrior roster (4x via cdp-render).
import { writeFileSync, mkdirSync } from 'node:fs';
import { openRenderer } from './cdp-render.mjs';

const O = '#141216';
const L = (w = 2) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

const WEAPON_SVGS = {
  // Twin-blade Indian katar punch-dagger
  katar: {
    w: 44, h: 20, grip: [10, 10],
    svg: `<defs><linearGradient id="kb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dfe6ed"/><stop offset="1" stop-color="#96a4b3"/></linearGradient></defs>
      <path d="M4 5 L16 5 L16 15 L4 15 Z" fill="#c48622" ${L(1.8)}/>
      <line x1="9" y1="5" x2="9" y2="15" stroke="#ffe27a" stroke-width="2.4"/>
      <path d="M16 4 L40 8.5 L16 10 Z" fill="url(#kb)" ${L(1.8)}/>
      <path d="M16 10 L40 11.5 L16 16 Z" fill="url(#kb)" ${L(1.8)}/>`,
  },
  // Heavy bronze artillery mortar cannon
  mortar: {
    w: 50, h: 22, grip: [16, 14],
    svg: `<defs><linearGradient id="mb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffdc75"/><stop offset="0.5" stop-color="#c88224"/><stop offset="1" stop-color="#6e400a"/></linearGradient></defs>
      <rect x="6" y="5" width="38" height="12" rx="4" fill="url(#mb)" ${L(2)}/>
      <rect x="38" y="3.5" width="8" height="15" rx="2" fill="#9a5e18" ${L(1.8)}/>
      <rect x="16" y="5" width="4" height="12" fill="#8a1e16" ${L(1.4)}/>
      <path d="M12 16 L16 20 L21 16" fill="#5a340a" ${L(1.6)}/>`,
  },
  // Dragonfire bronze nozzle brazier
  dragonfire: {
    w: 48, h: 20, grip: [14, 12],
    svg: `<defs><linearGradient id="df" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ec5434"/><stop offset="1" stop-color="#6e160c"/></linearGradient></defs>
      <rect x="4" y="6" width="32" height="9" rx="3" fill="url(#df)" ${L(1.8)}/>
      <path d="M34 4 L46 2 L43 10.5 L46 18 L34 16 Z" fill="#e6aa3e" ${L(1.8)}/>
      <circle cx="40" cy="10" r="2.2" fill="#ffe966" stroke="none"/>`,
  },
  // Venom stinger repeater
  stinger: {
    w: 44, h: 18, grip: [13, 11],
    svg: `<defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#634678"/><stop offset="1" stop-color="#281636"/></linearGradient></defs>
      <path d="M4 6 L34 6 L42 9 L34 12 L16 12 L12 16 L6 16 L8 11 L4 11 Z" fill="url(#sg)" ${L(1.8)}/>
      <rect x="18" y="7" width="10" height="3.5" rx="1" fill="#7cff4a" ${L(1.1)}/>`,
  },
  // Curved nomad horse-bow
  warbow: {
    w: 36, h: 42, grip: [16, 21],
    svg: `<defs><linearGradient id="wb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8b848"/><stop offset="1" stop-color="#7a4612"/></linearGradient></defs>
      <path d="M10 3 Q28 8 22 21 Q28 34 10 39" fill="none" stroke="${O}" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M10 3 Q28 8 22 21 Q28 34 10 39" fill="none" stroke="url(#wb)" stroke-width="3.6" stroke-linecap="round"/>
      <line x1="10" y1="4" x2="10" y2="38" stroke="#e8dfd0" stroke-width="1.3"/>
      <line x1="10" y1="21" x2="34" y2="21" stroke="#c88a3a" stroke-width="2"/>
      <path d="M30 18 L35 21 L30 24 Z" fill="#dfe6ed" ${L(1.2)}/>`,
  },
  // Heavy riveted rhino slug cannon
  horncannon: {
    w: 46, h: 20, grip: [15, 13],
    svg: `<defs><linearGradient id="hc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#909ca8"/><stop offset="1" stop-color="#3c444d"/></linearGradient></defs>
      <rect x="5" y="5" width="36" height="10" rx="2.5" fill="url(#hc)" ${L(1.9)}/>
      <path d="M34 5 L44 2 L42 15 L34 15 Z" fill="#de9644" ${L(1.8)}/>
      <path d="M11 15 L15 19 L19 15 Z" fill="#7d4a18" ${L(1.5)}/>
      <circle cx="12" cy="10" r="1.3" fill="#ffe288"/><circle cx="24" cy="10" r="1.3" fill="#ffe288"/>`,
  },
};

mkdirSync('assets/guns-src', { recursive: true });
mkdirSync('assets/sprites/guns', { recursive: true });
const SCALE = 4;
const r = await openRenderer();
try {
  for (const [key, g] of Object.entries(WEAPON_SVGS)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.w} ${g.h}" width="${g.w}" height="${g.h}">${g.svg}</svg>`;
    writeFileSync(`assets/guns-src/${key}.svg`, svg);
    await r.renderSvg(svg, g.w, g.h, SCALE, `assets/sprites/guns/${key}.png`);
    console.log(key, 'grip', (g.grip[0] / g.w).toFixed(3), (g.grip[1] / g.h).toFixed(3));
  }
} finally {
  await r.close();
}
