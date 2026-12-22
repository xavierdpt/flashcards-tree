// Card 113: "*k2, p2; rep from * to end" on a row of 12 stitches, worked from right to left: the
// sequence after the asterisk, then its repeats.
import { svgDocument, text, line, arrowMarker, palette } from '../lib/svg.mjs';

const K = palette.primary, P = palette.series[1], s = 24, xr = 304, y = 88;
const parts = [`<defs>${arrowMarker('a', palette.grey, 6)}</defs>`, text(160, 24, '*k2, p2; rep from * to end', { size: 16, weight: 600, anchor: 'middle' })];
for (let g = 0; g < 3; g++) {
  const r = xr - g * 4 * s, l = r - 4 * s;
  parts.push(`<rect x="${l + 2}" y="${y - 18}" width="${4 * s - 4}" height="54" rx="4" fill="${g ? palette.white : palette.primaryLight}" stroke="${g ? palette.greyLight : K}" stroke-width="1.5"/>`);
  parts.push(text((l + r) / 2, y - 28, g ? 'repeat' : '* start', { size: 14, anchor: 'middle', weight: g ? 400 : 600 }));
  for (let c = 0; c < 4; c++) {
    const x = r - c * s - s / 2 + (c < 2 ? -1 : 1), purl = c > 1;
    parts.push(purl ? `<ellipse cx="${x}" cy="${y}" rx="8" ry="5" fill="none" stroke="${P}" stroke-width="3"/>` : `<path d="M${x - 6} ${y - 8}L${x} ${y + 8}L${x + 6} ${y - 8}" fill="none" stroke="${K}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`);
    parts.push(text(x, y + 28, purl ? 'p' : 'k', { size: 14, anchor: 'middle', fill: purl ? P : K, weight: 600 }));
  }
}
parts.push(line(xr - 4, y + 52, 18, y + 52, { stroke: palette.grey, width: 2, markerEnd: 'url(#a)' }), text(160, y + 72, 'to the end of the row', { size: 14, anchor: 'middle' }));
process.stdout.write(svgDocument({
  height: y + 84,
  title: 'A row of 12 stitches worked from *k2, p2; rep from * to end: knit 2, purl 2 from the asterisk, then the same four stitches repeated to the end of the row.',
  body: parts.join('\n'),
}));
