import sharp from 'sharp';
const { MAPS } = await import('/home/claude/scrapyard-skirmish/js/maps.js');
const { solidAt } = await import('/home/claude/scrapyard-skirmish/js/terrain.js');
for (const [i, m] of MAPS.entries()) {
  const S = 2; const w = Math.ceil(m.w / S), h = Math.ceil(m.h / S);
  const buf = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = solidAt(m.terrain, x * S, y * S); const o = (y * w + x) * 3;
    const c = s ? [120, 90, 60] : [210, 230, 240]; buf[o] = c[0]; buf[o + 1] = c[1]; buf[o + 2] = c[2];
  }
  const mark = (x, y, c) => { for (let dy = -3; dy <= 0; dy++) for (let dx = -2; dx <= 2; dx++) { const px = Math.round(x / S) + dx, py = Math.round(y / S) + dy - 18; for (let k = 0; k < 18; k++) { const yy = py + k; if (px >= 0 && px < w && yy >= 0 && yy < h) { const o = (yy * w + px) * 3; buf[o] = c[0]; buf[o + 1] = c[1]; buf[o + 2] = c[2]; } } } };
  for (const s of m.spawns) mark(s.x, s.y, [20, 160, 40]);
  for (const s of m.spots) mark(s.x, s.y, s.kind === 'health' ? [230, 40, 40] : [30, 60, 230]);
  for (const [a, b] of m.pits) for (let x = a; x <= b; x += 4) { const o = ((h - 2) * w + Math.round(x / S)) * 3; buf[o] = 255; buf[o + 1] = 0; buf[o + 2] = 0; }
  await sharp(buf, { raw: { width: w, height: h, channels: 3 } }).png().toFile(`/tmp/mask-${i}.png`);
}
console.log('ok');
