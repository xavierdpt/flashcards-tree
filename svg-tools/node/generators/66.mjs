// Card 66: seam allowances, to scale (52 units per cm): the distance from the seam line to the cut
// edge, in US garment patterns, many European ones, and quilting.
import { svgDocument, text, line, arrowMarker, palette } from '../lib/svg.mjs';

const hi = palette.primary, cut = 200, cm = 52;
const parts = [`<defs>${arrowMarker('a', palette.text, 6)}<marker id="ab" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M10 0L0 5L10 10z" fill="${palette.text}"/></marker></defs>`];
const rows = [['US garments', '5/8 in (1.5 cm)', 1.5, hi], ['many European', '1 cm', 1, palette.grey], ['quilting', '1/4 in', 0.635, palette.grey]];
rows.forEach(([who, size, w, col], i) => {
  const y = 34 + i * 54, x = cut - w * cm;
  parts.push(`<rect x="12" y="${y}" width="${cut - 12}" height="44" fill="${palette.bg}"/><rect x="${x}" y="${y}" width="${w * cm}" height="44" fill="${i ? '#d5dae2' : palette.primaryLight}"/>`);
  parts.push(line(x, y, x, y + 44, { stroke: palette.series[1], width: 2.5, strokeDasharray: '6 3' }), line(cut, y, cut, y + 44, { width: 2 }));
  parts.push(line(x + 2, y + 22, cut - 2, y + 22, { width: 1.5, markerStart: 'url(#ab)', markerEnd: 'url(#a)' }));
  parts.push(text(cut + 10, y + 19, who, { size: 14 }), text(cut + 10, y + 37, size, { size: 14, weight: 600, fill: col }));
});
parts.push(text(cut - 1.5 * cm, 22, 'seam line', { size: 14, anchor: 'middle', fill: palette.series[1], weight: 600 }), text(cut, 22, 'cut edge', { size: 14, anchor: 'middle', dx: 8 }));
process.stdout.write(svgDocument({
  height: 200,
  title: 'The seam allowance is the distance between the seam line and the cut edge: 5/8 inch (1.5 cm) in most US garment patterns, 1 cm in many European ones, 1/4 inch in quilting.',
  body: parts.join('\n'),
}));
