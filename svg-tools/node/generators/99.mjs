// Card 99: a yarn over. The wrap (blue) between two stitches becomes a stitch on the next row,
// with a hole (eyelet) under it: one stitch more from there up.
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const hi = palette.primary, lo = palette.greyLight, cell = 34, rowH = 27, gx = 30, y0 = 20 + 5 * rowH;
const X = (c) => gx + c * cell, Y = (r) => y0 - r * rowH - rowH / 2;
const knit = (x, y, col) => `<path d="M${x - 7} ${y - 9} L${x} ${y + 9} L${x + 7} ${y - 9}" fill="none" stroke="${col}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`;
const rows = [[0.5, 1.5, 2.5, 3.5], [0.4, 1.4, 2.6, 3.6], [0.1, 1.1, 2.9, 3.9], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4]];
const parts = [];
rows.forEach((cs, r) => cs.forEach((c) => parts.push(knit(X(c), Y(r), r === 3 && c === 2 ? hi : lo))));
// the wrap: a strand arching between its neighbours, around the hole
const hx = X(2), hy = Y(2) + 1;
parts.push(`<ellipse cx="${hx}" cy="${hy}" rx="10" ry="9" fill="${palette.text}"/>`);
parts.push(`<path d="M${hx - 19} ${hy + 11} C${hx - 13} ${hy - 20} ${hx + 13} ${hy - 20} ${hx + 19} ${hy + 11}" fill="none" stroke="${hi}" stroke-width="3.5" stroke-linecap="round"/>`);
const lx = 200;
const lead = (x1, y1, y2) => line(x1, y1, lx - 5, y2, { stroke: palette.grey, width: 1 });
parts.push(lead(hx + 10, Y(3) - 3, 28), text(lx, 33, 'worked as a', { size: 14 }), text(lx, 50, 'stitch: 1 more', { size: 14 }));
parts.push(lead(hx + 14, hy - 5, 78), text(lx, 83, 'yarn over', { size: 15, fill: hi, weight: 600 }));
parts.push(lead(hx + 6, hy + 5, 112), text(lx, 117, 'eyelet (hole)', { size: 14 }));

process.stdout.write(svgDocument({
  height: y0 + 10,
  title: 'A yarn over in knitted fabric: the yarn wrapped between two stitches is worked as a stitch on the next row, adding a stitch and leaving a hole, the eyelet.',
  body: parts.join('\n'),
}));
