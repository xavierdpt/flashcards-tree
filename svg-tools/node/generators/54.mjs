// Card 54: the ladder stitch. 1. Stitches run alternately inside the fold of each edge, joined by
// rungs across the gap. 2. Pulling the thread closes the edges and hides it.
import { svgDocument, text, line, arrowMarker, palette } from '../lib/svg.mjs';

const hi = palette.primary, inn = palette.series[1], x0 = 12, x1 = 308;
const parts = [`<defs>${arrowMarker('a', hi, 6)}</defs>`];
const fabric = (y, h) => `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${h}" fill="${palette.primaryLight}"/>`;
const fold = (y) => line(x0, y, x1, y, { stroke: palette.primaryDark, width: 2 });

parts.push(text(12, 20, '1. stitch inside each fold in turn', { size: 15, weight: 600 }));
const t = 62, b = 98, s = 30, n = 8, X = (k) => 40 + k * s;
parts.push(fabric(30, t - 30), fabric(b, 32), fold(t), fold(b));
for (let k = 0; k < n; k++) {
  parts.push(line(X(k), t, X(k), b, { stroke: hi, width: 3 }));
  if (k < n - 1) {
    const y = k % 2 ? t - 6 : b + 6, e = k % 2 ? t : b;
    parts.push(`<path d="M${X(k)} ${e}L${X(k)} ${y}L${X(k + 1)} ${y}L${X(k + 1)} ${e}" fill="none" stroke="${inn}" stroke-width="2.5" stroke-dasharray="4 3"/>`);
  }
}
parts.push(text(40, 48, 'folded edge', { size: 14 }), text(40, 124, 'folded edge', { size: 14 }));
parts.push(text(308, 48, 'hidden in the fold', { size: 14, anchor: 'end', fill: inn, weight: 600, dx: -8 }));

const y2 = 160, m = y2 + 34;
parts.push(text(12, y2, '2. pull: the edges close', { size: 15, weight: 600 }));
parts.push(fabric(y2 + 10, 24), fabric(m, 24), line(x0, m, 268, m, { stroke: palette.primaryDark, width: 2 }), line(268, m, x1, m, { stroke: hi, width: 3, markerEnd: 'url(#a)' }));

process.stdout.write(svgDocument({
  height: m + 34,
  title: 'Ladder stitch: the thread runs alternately inside the fold of each edge and crosses the gap like the rungs of a ladder; when it is pulled, the edges close and it disappears.',
  body: parts.join('\n'),
}));
