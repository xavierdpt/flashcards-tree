// Card 52: basting in three steps, seen from the top: long temporary stitches in a contrasting
// thread hold the layers, the final stitching is sewn, then the basting is pulled out.
import { svgDocument, text, line, arrowMarker, palette } from '../lib/svg.mjs';

const baste = palette.series[1], final = palette.primary, x0 = 12, x1 = 308, h = 36;
const parts = [`<defs>${arrowMarker('a', baste, 6)}</defs>`];
// two layers: the lower one shows along the bottom edge
const fabric = (y) => `<rect x="${x0}" y="${y + 5}" width="${x1 - x0}" height="${h}" fill="${palette.greyLight}"/><rect x="${x0}" y="${y}" width="${x1 - x0}" height="${h}" fill="${palette.bg}"/>`;
const stitches = (y, len, gap, color, w, from = x0 + 10, to = x1 - 10) => {
  const o = [];
  for (let x = from; x + len <= to + 0.1; x += len + gap) o.push(line(x, y, x + len, y, { stroke: color, width: w, strokeLinecap: 'round' }));
  return o.join('');
};
const long = (y, to = x1 - 6) => stitches(y, 26, 16, baste, 3.5, x0 + 10, to);
const short = (y) => stitches(y, 6, 5, final, 3);
const title = (y, s) => text(x0, y, s, { size: 15, weight: 600 });

let y = 30;
parts.push(title(y - 9, '1. baste: long temporary stitches'), fabric(y), long(y + 12));
y = 106;
parts.push(title(y - 9, '2. sew the final stitching'), fabric(y), long(y + 12), short(y + 25));
y = 182;
parts.push(title(y - 9, '3. pull the basting out'), fabric(y), long(y + 12, 180), short(y + 25));
// the thread already pulled out of its holes, leaving to the right
for (let x = 190; x < 290; x += 42) parts.push(`<circle cx="${x}" cy="${y + 12}" r="1.6" fill="${palette.grey}"/><circle cx="${x + 26}" cy="${y + 12}" r="1.6" fill="${palette.grey}"/>`);
parts.push(`<path d="M190 ${y + 12} C206 ${y - 6} 226 ${y + 16} 246 ${y + 2} S276 ${y - 10} 300 ${y - 12}" fill="none" stroke="${baste}" stroke-width="3" stroke-linecap="round" marker-end="url(#a)"/>`);

process.stdout.write(svgDocument({
  height: y + h + 14,
  title: 'Basting in three steps: long temporary stitches in a contrasting thread hold the layers, the final stitching is sewn, then the basting is pulled out.',
  body: parts.join('\n'),
}));
