// Card 77: grading a seam allowance. Cross-section of a faced edge after turning: the garment
// (outside) on top, the facing below, each folding at the seam into its allowance, the two
// allowances between them. Same widths: the edges end together and make a ridge on the outside.
// Graded: the allowance next to the outside is left widest, the edges are staggered.
import { svgDocument, text, palette } from '../lib/svg.mjs';

const G = palette.primary, F = palette.grey;
const xs = 44, xe = 230, gap = 9, rr = gap / 2;   // seam x, layers' end, spacing between layers

function panel(a, end1, end2, ridge) {
  // garment: from the right along the top, fold at the seam, back as the first allowance
  const bump = ridge ? ` L${end1 + 10} ${a} Q${end1} ${a - 9} ${end1 - 10} ${a}` : '';
  const garment = `M${xe} ${a}${bump} L${xs} ${a} A${rr} ${rr} 0 0 0 ${xs} ${a + gap} L${end1} ${a + gap}`;
  const facing = `M${xe} ${a + 3 * gap} L${xs} ${a + 3 * gap} A${rr} ${rr} 0 0 1 ${xs} ${a + 2 * gap} L${end2} ${a + 2 * gap}`;
  const p = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  return [
    p(facing, F), p(garment, G),
    // the seam: stitches through both layers at the fold
    `<line x1="${xs - 2}" y1="${a + gap - 3}" x2="${xs - 2}" y2="${a + 2 * gap + 3}" stroke="${palette.text}" stroke-width="2" stroke-dasharray="3 2"/>`,
    text(xe + 8, a + 5, 'outside', { size: 14, fill: G }),
    text(xe + 8, a + 3 * gap + 5, 'facing', { size: 14, fill: F }),
  ].join('');
}

const a1 = 44, a2 = 136;
const body = [
  text(12, 22, 'same widths', { size: 15, weight: 600 }),
  panel(a1, 150, 150, true),
  text(150, a1 - 12, 'ridge', { size: 14, anchor: 'middle', fill: palette.series[3] }),
  text(12, 114, 'graded', { size: 15, weight: 600 }),
  text(76, 114, 'widest next to the outside', { size: 14, fill: palette.grey }),
  panel(a2, 175, 115, false),
  text(xs, a2 + 3 * gap + 24, 'seam', { size: 14, anchor: 'middle', fill: palette.grey }),
].join('\n');

process.stdout.write(svgDocument({
  height: a2 + 3 * gap + 36,
  title: 'Cross-section of a turned facing seam: with allowances of the same width their edges end together and make a ridge on the outside; graded, the allowance next to the outside is widest and the edges are staggered.',
  body,
}));
