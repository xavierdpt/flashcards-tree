// Card 117: reading a knitting chart worked flat. The chart is read from the bottom up; right-side
// rows from right to left, wrong-side rows from left to right, following the order in which the
// stitches are worked.
import { svgDocument, text, line, arrowMarker, palette } from '../lib/svg.mjs';

const cols = 6, rows = 4, cell = 30;
const gx = (320 - cols * cell) / 2, gy = 14;          // top-left corner of the grid
const cx = (c) => gx + c * cell + cell / 2;            // centre of column c (0 = left)
const cy = (r) => gy + (rows - r) * cell + cell / 2;   // centre of row r (1 = bottom)
const rs = palette.primary, ws = palette.series[1];

const grid = [];
for (let c = 0; c <= cols; c++) grid.push(line(gx + c * cell, gy, gx + c * cell, gy + rows * cell, { stroke: palette.greyLight, width: 1 }));
for (let r = 0; r <= rows; r++) grid.push(line(gx, gy + r * cell, gx + cols * cell, gy + r * cell, { stroke: palette.greyLight, width: 1 }));

const parts = [];
for (let r = 1; r <= rows; r++) {
  const right = r % 2 === 1;          // odd rows are right-side rows, read from right to left
  const color = right ? rs : ws;
  const [x1, x2] = right ? [cx(cols - 1) + 6, cx(0) - 6] : [cx(0) - 6, cx(cols - 1) + 6];
  parts.push(line(x1, cy(r), x2, cy(r), { stroke: color, width: 2.5, markerEnd: `url(#${right ? 'rs' : 'ws'})` }));
  // label on the side where the row starts
  const lx = right ? gx + cols * cell + 8 : gx - 8;
  parts.push(text(lx, cy(r) + 5, `${r} ${right ? 'RS' : 'WS'}`, { size: 14, fill: color, weight: 600, anchor: right ? 'start' : 'end' }));
  // turn to the next row (dashed), at the end of this row
  if (r < rows) {
    const x = right ? cx(0) - 6 : cx(cols - 1) + 6;
    parts.push(line(x, cy(r) - 4, x, cy(r + 1) + 4, { stroke: palette.grey, width: 1.5, strokeDasharray: '3 3' }));
  }
}
// start of the chart
parts.push(`<circle cx="${cx(cols - 1) + 6}" cy="${cy(1)}" r="4" fill="${rs}"/>`);

const yb = gy + rows * cell;
const body = [
  `<defs>${arrowMarker('rs', rs)}${arrowMarker('ws', ws)}</defs>`,
  ...grid,
  ...parts,
  text(160, yb + 24, 'start at the bottom right,', { size: 14, anchor: 'middle' }),
  text(160, yb + 42, 'read the rows from the bottom up', { size: 14, anchor: 'middle' }),
].join('\n');

process.stdout.write(svgDocument({
  height: yb + 54,
  title: 'A knitting chart worked flat, read from the bottom up: right-side rows 1 and 3 from right to left, wrong-side rows 2 and 4 from left to right.',
  body,
}));
