// Lifts the near-black greys of a gun drawing toward white by a fixed amount.
// Outlines (#07080a) and coloured parts are left as they are.
const OUTLINE = '#07080a';
export function lighten(svg, amt = 0.2) {
  return svg.replace(/#([0-9a-fA-F]{6})\b/g, (hex, h) => {
    if (hex.toLowerCase() === OUTLINE) return hex;
    const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    const hi = Math.max(...c);
    if (hi > 120 || hi - Math.min(...c) > 24) return hex;
    return '#' + c.map((v) => Math.round(v + (255 - v) * amt).toString(16).padStart(2, '0')).join('');
  });
}
