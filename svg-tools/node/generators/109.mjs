// Card 109: cable lean. The held stitches (blue) start on the right and end on the left. Held in
// front they cross over the others: the strand on top leans left. Held behind, the other strand is
// on top and leans right.
import { svgDocument, text, palette } from '../lib/svg.mjs';

const hi = palette.primary, lo = palette.greyLight, yt = 58, yb = 168, d = 24;
const strand = (cx, dir, fill, edge) => {      // dir -1: from bottom right to top left
  const a = cx - dir * d, b = cx + dir * d, m = (yt + yb) / 2;
  const p = `M${a} ${yb} L${a} ${yb - 18} C${a} ${m} ${b} ${m} ${b} ${yt + 18} L${b} ${yt}`;
  return `<path d="${p}" fill="none" stroke="${palette.bg}" stroke-width="30"/><path d="${p}" fill="none" stroke="${edge}" stroke-width="24"/><path d="${p}" fill="none" stroke="${fill}" stroke-width="19"/>`;
};
const held = (cx) => strand(cx, -1, palette.primaryLight, hi), other = (cx) => strand(cx, 1, palette.white, palette.grey);
const panel = (cx) => `<rect x="${cx - 60}" y="${yt}" width="120" height="${yb - yt}" fill="${palette.bg}"/>`;
const L = 84, R = 236, t = (x, y, s, o) => text(x, y, s, { anchor: 'middle', size: 14, ...o });
const parts = [
  t(L, 22, 'held in front', { size: 15, weight: 600 }), t(R, 22, 'held behind', { size: 15, weight: 600 }),
  t(L, 42, 'C4F', { fill: palette.grey }), t(R, 42, 'C4B', { fill: palette.grey }),
  panel(L), other(L), held(L), panel(R), held(R), other(R),
  t(L, yb + 22, 'leans left', { size: 15, weight: 600 }), t(R, yb + 22, 'leans right', { size: 15, weight: 600 }),
  t(160, yb + 46, 'blue: the stitches on the cable needle', { fill: hi }),
];
process.stdout.write(svgDocument({
  height: yb + 58,
  title: 'Two cable crossings: when the held stitches are in front they cross over the others and the cable leans left; when they are held behind, the other stitches pass on top and it leans right.',
  body: parts.join('\n'),
}));
