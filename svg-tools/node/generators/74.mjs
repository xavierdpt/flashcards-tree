// Card 74: the flat-felled seam, in cross-section, outside up. Piece A (blue) and piece B (orange)
// meet at the seam. A's allowance is trimmed; B's allowance is folded over it, its raw edge turned
// under, and the fold is stitched flat to A. Both raw edges are enclosed. A second row is
// topstitched near the seam; both rows go through every layer, so both show on the outside (one
// common way to make it: in the classic method only the fold is stitched through all layers).
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const A = palette.primary, B = palette.series[1], ST = palette.text;
const d = 10, a = 70, S = 214;                  // spacing between layers, y of the outside, seam x
const lw = 4;
const p = (path, c) => `<path d="${path}" fill="none" stroke="${c}" stroke-width="${lw}" stroke-linecap="round" stroke-linejoin="round"/>`;

const aEnd = S - 34;                            // A's trimmed allowance
const bFold = S - 82, bEnd = S - 42;            // B's fold, and its raw edge turned under
// A: from the left along the outside, round the seam, back as its short allowance
const pieceA = `M20 ${a} L${S} ${a} A${d / 2} ${d / 2} 0 0 1 ${S} ${a + d} L${aEnd} ${a + d}`;
// B: from the right along the outside, round A's fold, back as its allowance under everything,
// then folded up and back, its raw edge tucked in next to A's trimmed edge
const pieceB = `M300 ${a} L${S} ${a} A${d} ${d} 0 0 1 ${S} ${a + 2 * d} L${bFold} ${a + 2 * d}` +
  ` A${d / 2} ${d / 2} 0 0 1 ${bFold} ${a + d} L${bEnd} ${a + d}`;

const rows = [S - 14, bFold + 12];              // the two rows of stitching, through all layers
const stitch = (x) => line(x, a - 9, x, a + 2 * d + 9, { stroke: ST, width: 2, strokeDasharray: '3 2.5' });

const body = [
  text(12, 18, 'outside on top', { size: 14, fill: palette.grey }),
  p(pieceB, B),
  p(pieceA, A),
  ...rows.map(stitch),
  // the two rows of stitching, both through all the layers, so both show on the outside
  line(rows[1], a - 12, rows[1] - 10, 50, { stroke: palette.grey, width: 1 }),
  text(rows[1] - 6, 44, 'fold stitched down', { size: 14, anchor: 'end' }),
  line(rows[0], a - 12, rows[0] + 8, 52, { stroke: palette.grey, width: 1 }),
  text(rows[0] + 4, 30, 'topstitched', { size: 14 }),
  text(rows[0] + 4, 46, 'near the seam', { size: 14 }),
  text(24, a - 8, 'A', { size: 15, fill: A, weight: 600 }),
  text(296, a - 8, 'B', { size: 15, fill: B, weight: 600, anchor: 'end' }),
  // annotations underneath
  line(aEnd + 2, a + d + 4, aEnd + 30, a + 2 * d + 30, { stroke: palette.grey, width: 1 }),
  text(aEnd + 30, a + 2 * d + 46, 'A trimmed', { size: 14, fill: A, anchor: 'middle' }),
  line(bFold - 6, a + 1.5 * d, 70, a + 2 * d + 30, { stroke: palette.grey, width: 1 }),
  text(70, a + 2 * d + 46, 'B folded over,', { size: 14, fill: B, anchor: 'middle' }),
  text(70, a + 2 * d + 64, 'edge turned under', { size: 14, fill: B, anchor: 'middle' }),
  text(304, a + 2 * d + 46, 'seam', { size: 14, fill: palette.grey, anchor: 'end' }),
  line(286, a + 2 * d + 30, S + d + 1, a + d + 2, { stroke: palette.grey, width: 1 }),
].join('\n');

process.stdout.write(svgDocument({
  height: a + 2 * d + 76,
  title: 'Flat-felled seam in cross-section: one seam allowance is trimmed, the other is folded over it with its edge turned under and stitched flat, enclosing both raw edges; two rows of stitching show on the outside.',
  body,
}));
