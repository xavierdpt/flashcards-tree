// Card 103: how stockinette curls, in two cross-sections with the knit side up. The side edges
// roll towards the purl side, the top and bottom edges towards the knit side.
import { svgDocument, text, palette } from '../lib/svg.mjs';

const K = palette.primary, U = palette.series[1], o = 2, cx = 160, half = 86;
// Half a section, from the centre outwards, ending in a spiral; dir +1 curls down, -1 curls up.
function half_(y, side, dir) {
  const pts = [[cx, y], [cx + side * half, y]];
  let x = cx + side * half, yy = y, a = 0, r = 17;
  for (let i = 0; i < 60; i++) {
    const da = 0.095; a += da; r -= 0.15;
    x += side * Math.cos(a) * r * da; yy += dir * Math.sin(a) * r * da;
    pts.push([x, yy]);
  }
  return pts;
}
const off = (pts, d) => pts.map((p, i) => {
  const q = pts[Math.max(0, i - 1)], s = pts[Math.min(pts.length - 1, i + 1)], tx = s[0] - q[0], ty = s[1] - q[1], n = Math.hypot(tx, ty);
  return [p[0] + d * ty / n, p[1] - d * tx / n];
});
const path = (pts, c) => `<path d="M${pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="${c}" stroke-width="3.5" stroke-linejoin="round"/>`;
const section = (y, dir) => [-1, 1].map((s) => { const h = half_(y, s, dir); return path(off(h, s * o), K) + path(off(h, -s * o), U); }).join('');
const lab = (y) => text(cx, y - 9, 'knit side', { size: 14, anchor: 'middle', fill: K }) + text(cx, y + 20, 'purl side', { size: 14, anchor: 'middle', fill: U });
const y1 = 58, y2 = 172;
const parts = [
  text(12, 22, 'side edges: roll to the purl side', { size: 15, weight: 600 }), section(y1, 1), lab(y1),
  text(12, 122, 'top and bottom: roll to the knit side', { size: 15, weight: 600 }), section(y2, -1), lab(y2),
];
process.stdout.write(svgDocument({
  height: 206,
  title: 'Stockinette fabric in cross-section: the side edges roll towards the purl side, while the top and bottom edges roll towards the knit side.',
  body: parts.join('\n'),
}));
