// Card 120: ease. The body (grey) and the finished garment's own width (blue): wider than the body
// for positive ease, narrower for negative ease.
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const G = palette.primary, B = palette.grey, y0 = 36;
const body = (cx) => `<path d="M${cx - 9} ${y0} V${y0 + 14} Q${cx - 12} ${y0 + 20} ${cx - 34} ${y0 + 26} V${y0 + 128} H${cx + 34} V${y0 + 26} Q${cx + 12} ${y0 + 20} ${cx + 9} ${y0 + 14} V${y0}Z" fill="${palette.greyLight}" opacity="0.6"/>`;
const garment = (cx, h) => `<path d="M${cx - 13} ${y0 + 20} L${cx - h} ${y0 + 27} V${y0 + 116} H${cx + h} V${y0 + 27} L${cx + 13} ${y0 + 20} Q${cx} ${y0 + 34} ${cx - 13} ${y0 + 20}Z" fill="${G}" fill-opacity="0.12" stroke="${G}" stroke-width="2.5" stroke-linejoin="round"/>`;
const bar = (cx, h, y, c) => line(cx - h, y, cx + h, y, { stroke: c, width: 3 }) + line(cx - h, y - 5, cx - h, y + 5, { stroke: c, width: 2 }) + line(cx + h, y - 5, cx + h, y + 5, { stroke: c, width: 2 });
const t = (x, y, s, o) => text(x, y, s, { size: 14, anchor: 'middle', ...o });
const L = 70, R = 250, yb = y0 + 142, yg = yb + 20;
const parts = [
  t(L, 22, 'positive ease', { size: 15, weight: 600 }), t(R, 22, 'negative ease', { size: 15, weight: 600 }),
  body(L), garment(L, 48), body(R), garment(R, 25),
  bar(L, 34, yb, B), bar(L, 48, yg, G), bar(R, 34, yb, B), bar(R, 25, yg, G),
  t(160, yb + 5, 'body', { fill: B, weight: 600 }), t(160, yg + 5, 'garment', { fill: G, weight: 600 }),
  t(L, yg + 28, 'looser than body'), t(R, yg + 28, 'stretches to fit'),
];
process.stdout.write(svgDocument({
  height: yg + 40,
  title: 'Ease compares the finished garment with the body: with positive ease the garment is wider than the body, with negative ease it is narrower and stretches to fit.',
  body: parts.join('\n'),
}));
