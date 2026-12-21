// Card 110: stranded colorwork. Three rows knitted with two colours, seen from the front (knit V's)
// and from the back, where the colour not in use runs as floats behind the stitches of the other.
// The pattern is symmetric left-right, so the back (a mirror image of the front) shows the same
// columns.
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const A = palette.primary, B = palette.series[1];
const n = 12, cell = 20, gx = 70;
const rowsB = [[1, 4, 7, 10], [2, 3, 8, 9], [1, 4, 7, 10]];   // stitches in colour B
const colour = (r, c) => (rowsB[r].includes(c) ? B : A);
const X = (c) => gx + c * cell + cell / 2;

const knit = (x, y, col) => `<path d="M${x - 5} ${y - 6} L${x} ${y + 6} L${x + 5} ${y - 6}" fill="none" stroke="${col}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`;
const bump = (x, y, col) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="4.5" fill="none" stroke="${col}" stroke-width="2"/>`;
const panel = (y) => `<rect x="${gx - 4}" y="${y - 4}" width="${n * cell + 8}" height="${3 * cell + 8}" rx="4" fill="${palette.bg}"/>`;

const parts = [];
// Front
const fy = 30;
parts.push(panel(fy), text(10, fy + 35, 'front', { size: 15, weight: 600 }));
for (let r = 0; r < 3; r++) for (let c = 0; c < n; c++) parts.push(knit(X(c), fy + r * cell + cell / 2, colour(r, c)));

// Back: purl bumps, and below them, for each colour, the floats that leave one of its stitches,
// run behind the stitches of the other colour and enter its next stitch.
const by = 124, rh = 24;
const backPanel = `<rect x="${gx - 4}" y="${by - 4}" width="${n * cell + 8}" height="${3 * rh + 8}" rx="4" fill="${palette.bg}"/>`;
parts.push(backPanel, text(10, by + 41, 'back', { size: 15, weight: 600 }));
for (let r = 0; r < 3; r++) {
  const y = by + r * rh + 9, yf = y + 9;   // bumps, floats
  for (let c = 0; c < n; c++) parts.push(bump(X(c), y, colour(r, c)));
  for (const col of [A, B]) {
    const cols = [...Array(n).keys()].filter((c) => colour(r, c) === col);
    for (let i = 0; i + 1 < cols.length; i++) {
      if (cols[i + 1] - cols[i] > 1) {
        const [x1, x2] = [X(cols[i]), X(cols[i + 1])];
        const fy2 = col === A ? yf + 3 : yf - 1;   // the two colours' floats at slightly different heights
        parts.push(`<path d="M${x1 + 2} ${y + 4} L${x1 + 6} ${fy2} L${x2 - 6} ${fy2} L${x2 - 2} ${y + 4}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`);
      }
    }
  }
}
// Label one long float (row 1 of the back, colour B between columns 1 and 4).
const lx = (X(1) + X(4)) / 2, ly = by + 18;
parts.push(line(lx, ly - 1, lx + 24, by - 14, { stroke: palette.grey, width: 1 }));
parts.push(text(lx + 28, by - 12, 'floats carried behind', { size: 14 }));

process.stdout.write(svgDocument({
  height: by + 3 * rh + 14,
  title: 'Stranded colorwork in two colours: the front shows the coloured knit stitches; on the back, the colour not in use runs as floats behind the stitches of the other colour.',
  body: parts.join('\n'),
}));
