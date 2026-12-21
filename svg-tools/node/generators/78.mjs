// Card 78: understitching, in cross-section. A faced edge after turning: the garment (outside) on
// top wraps round the edge, so the seam sits on the inside; the allowances lie between garment and
// facing. The understitching goes through the facing and the allowances, close to the seam, but
// not through the garment, so it shows only on the inside and the facing rolls inwards.
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const G = palette.primary, F = palette.grey, S = palette.series[1];
const g = 12, a = 50;            // spacing between layers, y of the garment's top layer
const yb = a + 3 * g;            // y of the bottom (inside) layer
const xr = 240, xEdge = 46, xSeam = 70;
const p = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;

// garment: along the top, round the edge, along the underside to the seam, then folding up into its
// allowance; facing: from the right along the bottom to the seam, then up into its allowance.
const R = (yb - a) / 2;
const garment = `M${xr} ${a} L${xEdge + R} ${a} A${R} ${R} 0 0 0 ${xEdge + R} ${yb} L${xSeam} ${yb}` +
  ` Q${xSeam + 6} ${yb} ${xSeam + 8} ${a + g + 6} Q${xSeam + 10} ${a + g} ${xSeam + 22} ${a + g} L170 ${a + g}`;
const facing = `M${xr} ${yb} L${xSeam + 2} ${yb} Q${xSeam + 14} ${yb} ${xSeam + 18} ${a + 2 * g} L150 ${a + 2 * g}`;

const xu = xSeam + 34;           // understitching, close to the seam
const body = [
  p(facing, F),
  p(garment, G),
  // the seam, rolled to the inside
  `<circle cx="${xSeam + 1}" cy="${yb}" r="3.5" fill="${palette.text}"/>`,
  // understitching: through the facing and both allowances, not the garment
  line(xu, a + g - 7, xu, yb + 7, { stroke: S, width: 3, strokeDasharray: '4 3' }),
  text(xr + 8, a + 5, 'outside', { size: 14, fill: G }),
  text(xr + 8, yb + 5, 'facing', { size: 14, fill: F }),
  text(xr + 8, yb + 23, '(inside)', { size: 14, fill: F }),
  line(xSeam, yb + 6, 54, yb + 28, { stroke: palette.grey, width: 1 }),
  text(54, yb + 44, 'seam', { size: 14, anchor: 'middle', fill: palette.grey }),
  line(xu, yb + 10, 140, yb + 28, { stroke: palette.grey, width: 1 }),
  text(110, yb + 44, 'understitching:', { size: 14, fill: S, weight: 600 }),
  text(110, yb + 62, 'facing + allowances only', { size: 14 }),
  text(12, 22, 'the facing rolls to the inside', { size: 14, fill: palette.grey }),
].join('\n');

process.stdout.write(svgDocument({
  height: yb + 74,
  title: 'Understitching in cross-section: a line of stitching through the facing and the seam allowances, close to the seam and not through the garment, so the facing rolls to the inside.',
  body,
}));
