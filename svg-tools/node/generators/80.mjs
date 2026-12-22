// Card 80: topstitching. Above, the right side of the fabric: a line of stitching parallel to the
// seam. Below, aligned with it, the cross-section: the line goes through the garment and the seam
// allowances pressed to that side, and holds them flat.
import { svgDocument, text, line, arrowMarker, palette } from '../lib/svg.mjs';

const A = palette.primary, B = palette.grey, T = palette.series[1], S = 150, tx = 112, x0 = 12, x1 = 308;
const y0 = 32, y1 = 122, yc = 166;
const fab = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
const parts = [`<defs>${arrowMarker('a', palette.text, 5)}<marker id="ab" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M10 0L0 5L10 10z" fill="${palette.text}"/></marker></defs>`];

// ---- right side ----
parts.push(text(x0, 22, 'right side', { size: 15, weight: 600 }));
parts.push(`<rect x="${x0}" y="${y0}" width="${S - x0}" height="${y1 - y0}" fill="${palette.primaryLight}"/><rect x="${S}" y="${y0}" width="${x1 - S}" height="${y1 - y0}" fill="${palette.bg}"/>`);
parts.push(line(S, y0, S, y1, { width: 2 }));
for (let y = y0 + 3; y + 12 <= y1; y += 18) parts.push(line(tx, y, tx, y + 12, { stroke: T, width: 4, strokeLinecap: 'round' }));
for (const y of [y0 + 17.5, y1 - 24.5]) parts.push(line(tx + 5, y, S - 3, y, { width: 1.3, markerStart: 'url(#ab)', markerEnd: 'url(#a)' }));
parts.push(text(S + 12, y0 + 22, 'seam', { size: 14 }));
parts.push(text(S + 12, y0 + 52, 'topstitching:', { size: 15, weight: 600, fill: T }), text(S + 12, y0 + 71, 'constant distance', { size: 14 }));

// ---- cross-section ----
parts.push(text(x0, yc - 16, 'cross-section', { size: 15, weight: 600 }));
parts.push(fab(`M${x0 + 2} ${yc} H${S - 9} A6 6 0 0 1 ${S - 9} ${yc + 12} H86`, A));
parts.push(fab(`M${x1 - 2} ${yc} H${S + 7} Q${S + 1} ${yc} ${S + 1} ${yc + 6} V${yc + 16} Q${S + 1} ${yc + 23} ${S - 7} ${yc + 23} H78`, B));
parts.push(line(tx, yc - 7, tx, yc + 31, { stroke: T, width: 4, strokeLinecap: 'round' }));
parts.push(text(S + 12, yc + 27, 'allowances held flat', { size: 14 }));

process.stdout.write(svgDocument({
  height: yc + 44,
  title: 'Topstitching: a line of stitching on the right side of the fabric, parallel to the seam at a constant distance; in cross-section it goes through the seam allowances and holds them flat.',
  body: parts.join('\n'),
}));
