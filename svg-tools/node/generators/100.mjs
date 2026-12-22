// Card 100: make one. The bar between two stitches (orange) is lifted onto the left needle, then
// knitted through the back loop, which crosses its two sides and closes the hole.
// The new stitch (blue) comes out in front of the bar's head.
import { svgDocument, text, palette } from '../lib/svg.mjs';

const S = palette.greyLight, BAR = palette.series[1], N = palette.primary, D = palette.grey, ny = 56;
const yarn = (d, c) => `<path d="${d}" fill="none" stroke="${palette.white}" stroke-width="7.5"/><path d="${d}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
const left = (x) => `<path d="M0 ${ny - 4}L${x - 7} ${ny - 4}L${x} ${ny}L${x - 7} ${ny + 4}L0 ${ny + 4}Z" fill="${D}"/>`;
const right = (x) => `<path d="M100 ${ny - 4}L${x + 7} ${ny - 4}L${x} ${ny}L${x + 7} ${ny + 4}L100 ${ny + 4}Z" fill="${D}"/>`;
const st = (x, c = S, yb = 108) => yarn(`M${x - 5} ${yb} C${x - 2} ${ny + 24} ${x - 8} ${ny + 18} ${x - 8} ${ny} C${x - 8} ${ny - 14} ${x + 8} ${ny - 14} ${x + 8} ${ny} C${x + 8} ${ny + 18} ${x + 2} ${ny + 24} ${x + 5} ${yb}`, c);
const steps = [
  ['1. find the bar', left(38) + right(62) + st(12) + st(88) + yarn('M17 108 C36 100 64 100 83 108', BAR)],
  ['2. lift it', left(67) + right(69) + st(12) + st(88) + yarn(`M17 108 C38 102 40 78 41 ${ny} C41 ${ny - 13} 57 ${ny - 13} 57 ${ny} C58 78 62 102 83 108`, BAR)],
  ['3. knit it twisted', left(32) + right(34) + st(12) + st(88) + yarn('M17 108 C70 106 66 78 50 78', BAR) + yarn('M50 78 C34 78 30 106 83 108', BAR) +
    st(50, N, 90)],
];
const parts = steps.map(([s, g], i) => {
  const x = 4 + i * 106;
  return text(x + 50, 22, s, { size: i === 2 ? 13 : 14, weight: 600, anchor: 'middle' }) + `<g transform="translate(${x} 0)">${g}</g>`;
});
parts.push(text(54, 132, 'bar', { size: 14, anchor: 'middle', fill: BAR, weight: 600 }), text(266, 132, '1 new stitch', { size: 14, anchor: 'middle', fill: N, weight: 600 }));
parts.push(text(160, 156, 'crossing the bar closes the hole', { size: 15, anchor: 'middle' }));
process.stdout.write(svgDocument({
  height: 168,
  title: 'Make one increase: find the horizontal bar between two stitches, lift it onto the left needle, and knit it through the back loop so that it twists and closes the hole.',
  body: parts.join('\n'),
}));
