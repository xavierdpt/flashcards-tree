// Card 98: ssk leans to the left, the mirror image of k2tog (card 97 shows k2tog alone).
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const hi = palette.primary, lo = palette.greyLight, md = palette.grey;
const cell = 27, rowH = 25, rows = 4, dec = 2, y0 = 34 + rows * rowH;
const Y = (r) => y0 - r * rowH - rowH / 2;
const knit = (x, y, col, lean = 0, w = 7) => `<path d="M${x - w + lean} ${y - 8.5} L${x} ${y + 8.5} L${x + w + lean} ${y - 8.5}" fill="none" stroke="${col}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`;
// dir: -1 leans left, +1 leans right
const swatch = (cx, dir, col) => {
  const out = [];
  for (let r = 0; r < rows; r++) for (const c of r < dec ? [-1.5, -0.5, 0.5, 1.5] : [-1.5, 0, 1.5]) {
    const x = cx + c * cell;
    out.push(r === dec && c === 0 ? knit(x - dir * 5, Y(r), col, dir * 11, 5) : knit(x, Y(r), r === dec - 1 && Math.abs(c) < 1 ? col : lo));
  }
  return out.join('');
};
const parts = [
  text(84, 22, 'ssk', { size: 16, weight: 600, anchor: 'middle', fill: hi }), text(236, 22, 'k2tog', { size: 16, weight: 600, anchor: 'middle', fill: md }),
  swatch(84, -1, hi), swatch(236, 1, md),
  line(160, 12, 160, y0 + 30, { stroke: palette.greyLight, width: 1.5, strokeDasharray: '5 4' }),
  text(84, y0 + 22, 'leans left', { size: 15, anchor: 'middle', fill: hi, weight: 600 }), text(236, y0 + 22, 'leans right', { size: 15, anchor: 'middle', fill: md }),
];
process.stdout.write(svgDocument({
  height: y0 + 36,
  title: 'The ssk decrease turns two stitches into one that leans to the left; it is the mirror image of k2tog, which leans to the right.',
  body: parts.join('\n'),
}));
