// Card 56: the overcast stitch. The thread goes up in front, over the raw edge, and down behind to
// the next hole.
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const hi = palette.primary, un = palette.series[1], ed = 52, yh = 94, s = 30, n = 9, X = (k) => 32 + k * s;
const parts = [`<rect x="12" y="${ed}" width="296" height="84" fill="${palette.bg}"/>`];
for (let x = 15; x < 308; x += 6) parts.push(line(x, ed - 4 - (x * 7) % 4, x, ed + 1, { stroke: palette.greyLight, width: 1.2 }));   // fraying threads
parts.push(line(12, ed, 308, ed, { stroke: palette.greyLight, width: 1.5 }));
for (let k = 0; k < n; k++) {
  if (k < n - 1) parts.push(line(X(k) + 18, ed - 4, X(k + 1), yh, { stroke: un, width: 2.5, strokeDasharray: '4 3' }));
  parts.push(line(X(k), yh, X(k) + 18, ed - 4, { stroke: hi, width: 4, strokeLinecap: 'round' }), `<circle cx="${X(k)}" cy="${yh}" r="2.5" fill="${palette.text}"/>`);
}
parts.push(text(12, 28, 'raw edge', { size: 14 }), text(308, 28, 'thread wraps over it', { size: 14, anchor: 'end', weight: 600 }));
parts.push(text(24, 122, 'in front', { size: 14, fill: hi, weight: 600 }), text(296, 122, 'behind the fabric', { size: 14, fill: un, weight: 600, anchor: 'end' }));
process.stdout.write(svgDocument({
  height: 148,
  title: 'Overcast stitch: the thread goes up diagonally in front of the fabric, over the raw edge and down behind it to the next hole, wrapping the edge so that it does not fray.',
  body: parts.join('\n'),
}));
