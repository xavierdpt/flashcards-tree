// Card 67: needle tips in a knit, in cross-section (the yarns cut across). The rounded ballpoint
// tip pushes between the yarns; a sharp tip can pierce one.
import { svgDocument, text, palette } from '../lib/svg.mjs';

const ok = palette.primary, bad = palette.series[1], cy = 118, r = 12;
const yarn = (x, c = palette.primaryLight, e = palette.primaryDark) => `<circle cx="${x}" cy="${cy}" r="${r}" fill="${c}" stroke="${e}" stroke-width="1.5"/>`;
const needle = (cx, d) => `<path d="M${cx - 8} 34 L${cx - 8} 92 ${d} L${cx + 8} 34Z" fill="${palette.grey}" stroke="${palette.white}" stroke-width="1.5"/>`;
const L = 82, R = 238;
const parts = [
  text(L, 22, 'ballpoint', { size: 15, weight: 600, anchor: 'middle', fill: ok }), text(R, 22, 'sharp', { size: 15, weight: 600, anchor: 'middle', fill: bad }),
  ...[-46, -20, 20, 46].map((d) => yarn(L + d)), needle(L, `L${L - 6} 126 A6 6 0 0 0 ${L + 6} 126 L${L + 8} 92`),
  ...[-52, -26, 26, 52].map((d) => yarn(R + d)), yarn(R, '#fde6cc', bad), needle(R, `L${R} 134 L${R + 8} 92`),
  text(L, 160, 'slides between', { size: 14, anchor: 'middle' }), text(L, 178, 'the loops', { size: 14, anchor: 'middle' }),
  text(R, 160, 'pierces the yarn:', { size: 14, anchor: 'middle' }), text(R, 178, 'holes, runs', { size: 14, anchor: 'middle' }),
];
process.stdout.write(svgDocument({
  height: 190,
  title: 'Needle tips in a knit fabric: the rounded tip of a ballpoint needle slides between the loops, while a sharp tip pierces the yarn, which causes holes and runs.',
  body: parts.join('\n'),
}));
