// Original mythic weapon art (side view, facing +x): Gulel, bows, Agni Baan, Agni Shwas, Chakra, Trishul, Gada.
const O = '#0e1015';
const L = (w = 2.8) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const thin = L(1.9);
const rect = (x, y, w, h, fill, r = 2, s = L()) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${s}/>`;
const path = (d, fill, s = L()) => `<path d="${d}" fill="${fill}" ${s}/>`;
const circ = (cx, cy, r, fill, s = L()) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${s}/>`;
const ln = (d, col, w = 2) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const vg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.45" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
const hg = (id, a, b, cc) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="0.45" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></linearGradient>`;
const rg = (id, a, b, cc) => `<radialGradient id="${id}" cx="0.38" cy="0.35" r="0.72"><stop offset="0" stop-color="${a}"/><stop offset="0.55" stop-color="${b}"/><stop offset="1" stop-color="${cc}"/></radialGradient>`;

const WOOD = ['#c8864c', '#965a28', '#583010'];
const GOLD = ['#fff08c', '#eba924', '#945d08'];
const STEEL = ['#eaf0f6', '#98a4b2', '#4c5662'];
const FIRE = ['#fff096', '#ff8c2e', '#cc3016'];

function bowSvg({ id, w, h, grip, limb, trim = GOLD, stringCol = '#f2e8cf', arrowCol = STEEL, flame = false, heavy = false, great = false, celestial = false }) {
  const [gx, gy] = grip;
  const topY = 9;
  const botY = h - 9;
  const tipX = gx + (great ? 22 : heavy ? 18 : 13);
  const bowX = gx + (great ? 44 : heavy ? 36 : 28);
  const strX = gx - (great ? 38 : heavy ? 34 : 28);
  const tipLen = w - 7;
  const midT = (topY + gy) * 0.5;
  const midB = (botY + gy) * 0.5;
  const defs = `<defs>
    ${vg(`${id}lb`, limb[0], limb[1], limb[2])}
    ${vg(`${id}gd`, trim[0], trim[1], trim[2])}
    ${vg(`${id}st`, arrowCol[0], arrowCol[1], arrowCol[2])}
    ${rg(`${id}fm`, FIRE[0], FIRE[1], FIRE[2])}
  </defs>`;
  const u = (s) => `url(#${id}${s})`;
  const out = [defs];

  // Taut bowstring pulled to nock
  out.push(ln(`M${tipX} ${topY} L${strX} ${gy} L${tipX} ${botY}`, stringCol, 2.1));

  // Upper & lower recurve sculpted bow limbs with double curve
  out.push(path(
    `M${tipX} ${topY} Q${tipX - 8} ${topY + 12} ${bowX + 12} ${midT} Q${bowX + 16} ${gy - 12} ${gx + 11} ${gy - 13} ` +
    `L${gx + 11} ${gy + 13} Q${bowX + 16} ${gy + 12} ${bowX + 12} ${midB} Q${tipX - 8} ${botY - 12} ${tipX} ${botY} ` +
    `Q${tipX - 15} ${botY - 12} ${bowX + 1} ${midB} Q${bowX + 4} ${gy + 12} ${gx + 1} ${gy + 13} ` +
    `L${gx + 1} ${gy - 13} Q${bowX + 4} ${gy - 12} ${bowX + 1} ${midT} Q${tipX - 15} ${topY + 12} ${tipX} ${topY} Z`,
    u('lb'), L(2.6),
  ));

  // Specular highlight along outer limb curve
  out.push(ln(`M${gx + 8} ${gy - 13} Q${bowX + 10} ${gy - 11} ${bowX + 8} ${midT} Q${tipX - 10} ${topY + 12} ${tipX - 2} ${topY + 3}`, limb[0], 1.6));
  out.push(ln(`M${gx + 8} ${gy + 13} Q${bowX + 10} ${gy + 11} ${bowX + 8} ${midB} Q${tipX - 10} ${botY - 12} ${tipX - 2} ${botY - 3}`, limb[0], 1.6));

  // Ornate carved riser & grip collar
  out.push(path(`M${gx - 4} ${gy - 16} Q${gx + 6} ${gy - 19} ${gx + 14} ${gy - 15} L${gx + 14} ${gy + 15} Q${gx + 6} ${gy + 19} ${gx - 4} ${gy + 16} Z`, u('gd'), L(2.6)));
  out.push(rect(gx - 2, gy - 9, 14, 18, '#7e2018', 2.5, thin));
  out.push(ln(`M${gx} ${gy - 4} L${gx + 10} ${gy - 4} M${gx} ${gy + 4} L${gx + 10} ${gy + 4}`, trim[0], 1.4));

  // Gold lotus horn-tips (nocks)
  out.push(path(`M${tipX - 5} ${topY + 2} L${tipX + 2} ${topY - 6} L${tipX + 6} ${topY + 3} Z`, u('gd'), thin));
  out.push(path(`M${tipX - 5} ${botY - 2} L${tipX + 2} ${botY + 6} L${tipX + 6} ${botY - 3} Z`, u('gd'), thin));

  // Great bow ornate integrated sight / sun-crest on the riser
  if (great) {
    out.push(path(`M${gx + 13} ${gy - 14} Q${gx + 26} ${gy - 22} ${gx + 29} ${gy - 10} Q${gx + 22} ${gy - 6} ${gx + 13} ${gy - 8} Z`, u('gd'), thin));
    out.push(circ(gx + 22, gy - 13, 3.2, '#ff3a2a', L(1.3)));
    out.push(circ(gx + 21.2, gy - 13.8, 1, '#ffffff', 'stroke="none"'));
  }
  if (celestial) {
    out.push(ln(`M${gx + 15} ${gy - 12} L${gx + 24} ${gy - 18} M${gx + 15} ${gy + 12} L${gx + 24} ${gy + 18}`, '#9ff2ff', 2));
  }

  // Nocked arrow shaft with highlight
  const shY = gy;
  const sw = heavy ? 4.4 : 3.4;
  out.push(rect(strX - 2, shY - sw / 2, tipLen - strX - 10, sw, '#b87638', 1.2, thin));
  out.push(ln(`M${strX + 4} ${shY - sw * 0.25} L${tipLen - 18} ${shY - sw * 0.25}`, '#eab87c', 1.1));

  // Feathered fletching
  const f1 = flame ? '#ff5224' : celestial ? '#5ce4ff' : '#d63428';
  const f2 = flame ? '#ffba38' : celestial ? '#ffffff' : '#f4c648';
  out.push(path(`M${strX + 4} ${shY} L${strX - 9} ${shY - 8.5} L${strX + 16} ${shY - 2} Z`, f1, thin));
  out.push(path(`M${strX + 4} ${shY} L${strX - 9} ${shY + 8.5} L${strX + 16} ${shY + 2} Z`, f2, thin));

  // Sculpted arrowhead (barbed broadhead or blazing Agni tip)
  if (flame) {
    out.push(path(`M${tipLen - 25} ${shY - 11} Q${tipLen - 6} ${shY - 14} ${tipLen + 2} ${shY} Q${tipLen - 6} ${shY + 14} ${tipLen - 25} ${shY + 11} Q${tipLen - 14} ${shY} ${tipLen - 25} ${shY - 11} Z`, u('fm'), L(2.4)));
    out.push(path(`M${tipLen - 17} ${shY - 5} Q${tipLen - 6} ${shY - 6} ${tipLen - 2} ${shY} Q${tipLen - 6} ${shY + 6} ${tipLen - 17} ${shY + 5} Z`, '#fff5b0', 'stroke="none"'));
  } else {
    const ah = heavy ? 9.5 : 7.5;
    out.push(path(`M${tipLen - 22} ${shY - ah} L${tipLen + 1} ${shY} L${tipLen - 22} ${shY + ah} L${tipLen - 15} ${shY} Z`, u('st'), L(2.3)));
    out.push(ln(`M${tipLen - 14} ${shY} L${tipLen - 3} ${shY}`, '#ffffff', 1.4));
  }
  return out.join('');
}

export const GUNS = {
  // Gulel (sculpted hardwood sling with taut twin bands & leather pouch)
  pistol: {
    w: 118, h: 80, grip: [34, 48],
    svg: () => `<defs>${vg('glw', WOOD[0], WOOD[1], WOOD[2])}${rg('glr', '#c8d0da', '#7c848e', '#464d56')}${vg('glg', GOLD[0], GOLD[1], GOLD[2])}</defs>` + [
      // Back band
      ln('M66 13 L21 31', '#6e4220', 3.4),
      // Y-shaped carved wooden fork
      path('M24 72 L28 45 Q30 35 44 26 L62 8 L71 13 L53 33 L70 40 L63 48 L43 43 L37 72 Z', 'url(#glw)', L(2.8)),
      ln('M32 68 L35 44 L59 15', '#e4ab72', 1.8),
      // Brass fork collars & grip wrap
      rect(24, 51, 14, 15, '#c63628', 2.5, thin),
      ln('M25 56 L37 56 M25 61 L37 61', '#6d1610', 1.4),
      rect(25, 45, 13, 6, 'url(#glg)', 1.5, thin),
      // Front band & cupped leather pouch holding beveled stone
      ln('M65 44 L21 33', '#8a542a', 3.4),
      path('M10 25 Q22 21 29 31 Q22 41 10 38 Q7 31 10 25 Z', '#482814', thin),
      circ(23, 31.5, 6.2, 'url(#glr)', thin),
      circ(21, 29.5, 1.8, '#ffffff', 'stroke="none" opacity="0.6"'),
    ].join(''),
  },

  // Baan Varsha (agile recurve shortbow)
  smg: {
    w: 172, h: 98, grip: [68, 49],
    svg: () => bowSvg({ id: 'smg', w: 172, h: 98, grip: [68, 49], limb: ['#d89046', '#a45e22', '#64340c'] }),
  },

  // Dhanush (royal war bow)
  assault: {
    w: 208, h: 116, grip: [82, 58],
    svg: () => bowSvg({ id: 'asl', w: 208, h: 116, grip: [82, 58], limb: WOOD }),
  },

  // Vajra Dhanush (heavy steel-and-gold war bow)
  akm: {
    w: 220, h: 120, grip: [86, 60],
    svg: () => bowSvg({ id: 'akm', w: 220, h: 120, grip: [86, 60], limb: ['#728092', '#444e5c', '#222830'], arrowCol: GOLD, heavy: true }),
  },

  // Shila Varsha (heavy twin-pronged stone-burst sling staff)
  shotgun: {
    w: 230, h: 92, grip: [74, 48],
    svg: () => `<defs>${vg('svw', WOOD[0], WOOD[1], WOOD[2])}${vg('svgd', GOLD[0], GOLD[1], GOLD[2])}${rg('svs', '#ced6e0', '#7e8690', '#484f58')}</defs>` + [
      // Heavy iron-bound wooden staff
      path('M10 42 L176 34 L178 54 L10 58 Z', 'url(#svw)', L(2.8)),
      ln('M16 45 L168 38', '#e6ad72', 2.2),
      // Gold grip & rear pommel cap
      rect(8, 40, 10, 20, 'url(#svgd)', 2.5, thin),
      rect(64, 36, 20, 22, 'url(#svgd)', 3, L(2.4)),
      rect(158, 32, 14, 24, '#4e5662', 2.5, thin),
      // Twin iron prongs + taut leather cradle
      path('M170 34 L212 16 L218 25 L178 42 Z', '#48505a', L(2.4)),
      path('M170 54 L212 72 L218 63 L178 46 Z', '#48505a', L(2.4)),
      ln('M212 22 L192 44 L212 66', '#6e4220', 3),
      // Clustered jagged stones ready to erupt
      circ(198, 34, 7, 'url(#svs)', thin),
      circ(210, 44, 7.6, 'url(#svs)', thin),
      circ(197, 54, 6.5, 'url(#svs)', thin),
      circ(218, 34, 5.2, 'url(#svs)', thin),
    ].join(''),
  },

  // Maha Dhanush (tall crimson-lacquered & gilded great bow)
  sniper: {
    w: 254, h: 142, grip: [94, 71],
    svg: () => bowSvg({ id: 'snp', w: 254, h: 142, grip: [94, 71], limb: ['#c8482c', '#8c2818', '#4e1108'], arrowCol: GOLD, heavy: true, great: true }),
  },

  // Agni Baan (blazing fire-arrow war bow)
  rocket: {
    w: 242, h: 126, grip: [88, 63],
    svg: () => bowSvg({ id: 'rkt', w: 242, h: 126, grip: [88, 63], limb: ['#de5628', '#a02c16', '#5a1208'], flame: true, heavy: true }),
  },

  // Agni Shwas (ornate brass-bound terracotta fire-kalash wand)
  flamer: {
    w: 204, h: 96, grip: [54, 50],
    svg: () => `<defs>${vg('flw', WOOD[0], WOOD[1], WOOD[2])}${vg('flg', GOLD[0], GOLD[1], GOLD[2])}${rg('flp', '#e47c48', '#b04822', '#64200c')}${rg('flf', FIRE[0], FIRE[1], FIRE[2])}</defs>` + [
      // Carved handle shaft + pommel + grip collar
      path('M10 44 L134 39 L134 55 L10 58 Z', 'url(#flw)', L(2.8)),
      circ(10, 51, 7.5, 'url(#flg)', thin),
      rect(46, 40, 18, 22, 'url(#flg)', 3, L(2.4)),
      // Embossed terracotta fire-pot with brass cage straps
      path('M124 25 Q150 14 174 28 Q186 46 174 66 Q150 78 124 67 Q110 46 124 25 Z', 'url(#flp)', L(2.8)),
      path('M131 30 Q149 22 167 31', 'none', 'stroke="#f6a270" stroke-width="2.6" stroke-linecap="round"'),
      rect(136, 22, 8, 48, 'url(#flg)', 2, thin),
      rect(166, 30, 16, 32, '#863216', 3, L(2.4)),
      // Layered blazing flame tongue emerging from pot mouth
      path('M180 31 Q202 36 198 46 Q202 56 180 61 Q186 46 180 31 Z', 'url(#flf)', thin),
      path('M180 38 Q192 42 190 46 Q192 50 180 54 Z', '#fff8c4', 'stroke="none"'),
    ].join(''),
  },

  // Divya Astra (celestial lightning bow)
  rail: {
    w: 230, h: 118, grip: [88, 59],
    svg: () => bowSvg({ id: 'ril', w: 230, h: 118, grip: [88, 59], limb: ['#52b4e6', '#286c96', '#143854'], stringCol: '#b8f8ff', arrowCol: ['#ffffff', '#7ee8ff', '#2498c8'], heavy: true, celestial: true }),
  },

  // Chakra (beveled celestial Sudarshana disc with curved razor teeth & lotus hub)
  chakra: {
    w: 98, h: 98, grip: [49, 49],
    svg: () => {
      const cx = 49;
      const cy = 49;
      const pts = [];
      const blades = 12;
      for (let i = 0; i < blades; i++) {
        const a0 = (i / blades) * Math.PI * 2;
        const a1 = a0 + 0.14;
        const a2 = a0 + 0.34;
        const x1 = cx + Math.cos(a1) * 44;
        const y1 = cy + Math.sin(a1) * 44;
        const x2 = cx + Math.cos(a2) * 34;
        const y2 = cy + Math.sin(a2) * 34;
        const qx = cx + Math.cos(a0 + 0.06) * 41;
        const qy = cy + Math.sin(a0 + 0.06) * 41;
        pts.push(`Q${qx.toFixed(1)} ${qy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`);
      }
      return `<defs>${rg('ckg', '#fff6a8', '#eba822', '#8a5406')}${rg('ckc', '#ffe898', '#ff9e2c', '#c83416')}</defs>` + [
        path(`M${cx + 34} ${cy} ${pts.join(' ')} Z`, 'url(#ckg)', L(2.6)),
        circ(cx, cy, 29, 'url(#ckg)', L(2.4)),
        circ(cx, cy, 22, '#9a5e0a', thin),
        circ(cx, cy, 16, '#18202a', thin),
        // Lotus spokes
        ...[0, 1, 2, 3].map((k) => {
          const a = (k * Math.PI) / 4;
          const x = Math.cos(a) * 15;
          const y = Math.sin(a) * 15;
          return ln(`M${(cx - x).toFixed(1)} ${(cy - y).toFixed(1)} L${(cx + x).toFixed(1)} ${(cy + y).toFixed(1)}`, GOLD[0], 2.4);
        }),
        circ(cx, cy, 6.5, 'url(#ckc)', thin),
        circ(cx - 1.5, cy - 1.5, 2, '#ffffff', 'stroke="none" opacity="0.8"'),
      ].join('');
    },
  },

  // Trishul (heavy sculpted three-pronged trident with lotus bolster & damaru)
  trishul: {
    w: 256, h: 86, grip: [86, 43],
    svg: () => `<defs>${vg('trw', WOOD[0], WOOD[1], WOOD[2])}${vg('trg', GOLD[0], GOLD[1], GOLD[2])}${vg('trs', STEEL[0], STEEL[1], STEEL[2])}</defs>` + [
      // Polished hardwood shaft + gold pommel & grip ring
      rect(10, 39, 174, 8, 'url(#trw)', 3, L(2.6)),
      ln('M16 41.5 L178 41.5', '#ebb47c', 1.4),
      circ(10, 43, 6.5, 'url(#trg)', thin),
      rect(76, 35, 20, 16, 'url(#trg)', 2.5, L(2.2)),
      // Crimson cloth & tiny damaru drum tied below bolster
      path('M152 34 L168 34 L166 52 L154 52 Z', '#c82e24', thin),
      path('M155 52 L144 68 L158 63 L166 72 L166 52 Z', '#c82e24', thin),
      // Sweeping outer curved trident prongs
      path('M182 40 Q196 14 234 9 Q214 24 198 40 Z', 'url(#trs)', L(2.4)),
      path('M182 46 Q196 72 234 77 Q214 62 198 46 Z', 'url(#trs)', L(2.4)),
      // Heavy sculpted central spearhead
      path('M186 38 L216 37 L252 43 L216 49 L186 48 Z', 'url(#trs)', L(2.6)),
      ln('M192 43 L244 43', '#ffffff', 1.5),
      // Golden lotus bolster collar
      path('M176 31 Q186 28 192 34 L192 52 Q186 58 176 55 Z', 'url(#trg)', L(2.4)),
    ].join(''),
  },

  // Gada (Bali's royal fluted golden war mace with lotus guard, studded belt & kalash finial)
  gada: {
    w: 214, h: 108, grip: [44, 54],
    svg: () => `<defs>${rg('gdh', '#fff8b8', '#f0aa22', '#8a5004')}${vg('gdg', GOLD[0], GOLD[1], GOLD[2])}${vg('gdk', '#fff29c', '#d88c14', '#6d3c02')}</defs>` + [
      // Carved lotus-bud pommel & flared end cap
      circ(14, 54, 10, 'url(#gdg)', L(2.6)),
      path('M18 44 Q24 41 27 46 L27 62 Q24 67 18 64 Z', 'url(#gdk)', L(2.2)),
      // Tapered royal golden shaft with crimson silk & gold-thread grip
      path('M26 47 L116 44 L116 64 L26 61 Z', 'url(#gdg)', L(2.6)),
      rect(34, 45, 34, 18, '#b8241c', 3, L(2)),
      ln('M38 46 L48 62 M48 46 L58 62 M58 46 L66 59', '#f7cf58', 1.7),
      ln('M48 46 L38 62 M58 46 L48 62', '#70100c', 1.4),
      // Gold grip collar rings
      rect(68, 44, 6, 20, 'url(#gdk)', 1.5, thin),
      rect(30, 45, 5, 18, 'url(#gdk)', 1.5, thin),
      // Ornate lotus-petal bolster guard at neck
      path('M98 35 Q110 28 119 36 L119 72 Q110 80 98 73 Z', 'url(#gdk)', L(2.6)),
      path('M102 41 Q109 38 114 43 M102 54 L115 54 M102 67 Q109 70 114 65', 'none', 'stroke="#7a4604" stroke-width="1.8" stroke-linecap="round"'),
      // Heavy sculpted fluted golden war-mace head
      circ(154, 54, 36, 'url(#gdh)', L(3)),
      // Fluted melon ribs & specular sheen
      path('M131 24 Q154 14 177 24 Q169 54 177 84 Q154 94 131 84 Q139 54 131 24 Z', 'none', 'stroke="#945a08" stroke-width="2.4"'),
      ln('M154 19 L154 89', '#945a08', 2.4),
      ln('M123 39 Q154 34 184 39 M123 69 Q154 74 184 69', '#fff6b2', 1.7),
      // Studded equatorial battle band + ruby jewel
      rect(147, 19, 14, 70, 'url(#gdk)', 3, L(2)),
      circ(154, 32, 3.2, '#e2342c', thin),
      circ(154, 54, 4.4, '#e2342c', L(1.6)),
      circ(154, 76, 3.2, '#e2342c', thin),
      // Crown kalash finial spike at tip
      path('M186 44 Q194 44 210 54 Q194 64 186 64 Z', 'url(#gdk)', L(2.6)),
      circ(188, 54, 4, '#fff2a4', thin),
    ].join(''),
  },
};

export const svgOf = (key) => {
  const g = GUNS[key];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${g.w + 8} ${g.h + 8}" width="${g.w + 8}" height="${g.h + 8}">${g.svg()}</svg>`;
};
