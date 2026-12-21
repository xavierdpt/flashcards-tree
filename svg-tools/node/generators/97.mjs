// Card 97: k2tog. In a knitted swatch seen from the right side, two stitches of one row are
// knitted together into one stitch of the next row: one stitch fewer, and the new stitch leans to
// the right.
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const hi = palette.primary, lo = palette.greyLight;
const cell = 32, rowH = 26, gx = 24, rows = 5, decRow = 3;   // decRow: the row worked with k2tog (0 = bottom)
const y0 = 32 + rows * rowH;                                  // baseline of the bottom row
const X = (c) => gx + c * cell + cell / 2;
const Y = (r) => y0 - r * rowH - rowH / 2;

// A knit V centred on (x, y); `lean` shifts its top to the right (a stitch leaning right), `w` is
// its half-width.
const knit = (x, y, col, lean = 0, w = 7) => `<path d="M${x - w + lean} ${y - 9} L${x} ${y + 9} L${x + w + lean} ${y - 9}" fill="none" stroke="${col}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`;

const parts = [];
for (let r = 0; r < rows; r++) {
  // below the decrease: 5 stitches; from the decrease row up: columns 2 and 3 have become one
  const cols = r < decRow ? [0, 1, 2, 3, 4] : [0, 1, 2.5, 4];
  for (const c of cols) {
    const merged = r === decRow && c === 2.5;
    const pair = r === decRow - 1 && (c === 2 || c === 3);
    parts.push(merged ? knit(X(c) - 5, Y(r), hi, 11, 5) : knit(X(c), Y(r), pair ? hi : lo));
  }
}
// labels on the right, with leaders
const lx = 216;
parts.push(line(X(3) + 10, Y(decRow - 1), lx - 6, Y(decRow - 1) + 10, { stroke: palette.grey, width: 1 }));
parts.push(text(lx, Y(decRow - 1) + 15, '2 stitches', { size: 14 }));
parts.push(line(X(2.5) + 22, Y(decRow) - 4, lx - 6, Y(decRow) - 18, { stroke: palette.grey, width: 1 }));
parts.push(text(lx, Y(decRow) - 22, 'knitted as 1,', { size: 14 }));
parts.push(text(lx, Y(decRow) - 4, 'leans right', { size: 14, fill: hi, weight: 600 }));
parts.push(text(12, 20, 'k2tog', { size: 15, weight: 600 }));

process.stdout.write(svgDocument({
  height: y0 + 10,
  title: 'A k2tog in knitted fabric: two stitches of one row are knitted together into a single stitch of the next row, which leans to the right.',
  body: parts.join('\n'),
}));
