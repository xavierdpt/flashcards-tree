// Card 55: the catch stitch, seen from the wrong side. The thread zigzags between the garment and
// the hem; each stitch bites backwards, so the diagonals cross. In the garment it catches only a
// thread or two.
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const hi = palette.primary, x0 = 12, x1 = 308, edge = 92, yu = 66, yl = 118, p = 30;
const parts = [];
parts.push(`<rect x="${x0}" y="12" width="${x1 - x0}" height="138" fill="${palette.bg}"/>`);
parts.push(`<rect x="${x0}" y="${edge}" width="${x1 - x0}" height="58" fill="${palette.primaryLight}"/>`);
parts.push(line(x0, edge, x1, edge, { stroke: palette.primaryDark, width: 1.5 }));
parts.push(line(x0, 150, x1, 150, { stroke: palette.primaryDark, width: 3 }));
// stitch k is in the hem (even) or in the garment (odd); half-length of its bite
const P = (k) => ({ x: 40 + k * p, y: k % 2 ? yu : yl, h: k % 2 ? 4 : 7 });
for (let k = 0; k < 8; k++) {
  const a = P(k), b = P(k + 1);
  const d = `M${a.x - a.h} ${a.y}L${b.x + b.h} ${b.y}`;
  parts.push(`<path d="${d}" stroke="${palette.white}" stroke-width="6"/><path d="${d}" stroke="${hi}" stroke-width="3" stroke-linecap="round"/>`);
}
for (let k = 0; k <= 8; k++) { const a = P(k); parts.push(line(a.x - a.h, a.y, a.x + a.h, a.y, { stroke: palette.series[1], width: 2.5, strokeDasharray: '3 2' })); }
parts.push(text(20, 30, 'garment, wrong side', { size: 14 }), text(20, 143, 'hem', { size: 14 }));
parts.push(line(P(5).x + 2, yu - 5, 210, 40, { stroke: palette.grey, width: 1 }));
parts.push(text(300, 34, 'tiny bite', { size: 14, anchor: 'end', fill: palette.series[1], weight: 600 }));
parts.push(line(210, 40, 238, 31, { stroke: palette.grey, width: 1 }));
parts.push(text(160, 174, 'crossed stitches keep the hem flexible', { size: 15, anchor: 'middle', weight: 600, fill: hi }));

process.stdout.write(svgDocument({
  height: 186,
  title: 'Catch stitch on the wrong side of a hem: crossed stitches zigzag between the hem and the garment, taking only a tiny bite of the garment.',
  body: parts.join('\n'),
}));
