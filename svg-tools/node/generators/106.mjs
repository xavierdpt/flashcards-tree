// Card 106: 1x1 rib in cross-section, relaxed and stretched. The knit columns stand out, the purl
// columns recede; pulling the fabric flattens the folds, so the same columns span more width.
import { svgDocument, text, line, arrowMarker, palette } from '../lib/svg.mjs';

const K = palette.primary, P = palette.series[1], n = 9, cx = 160;
const rib = (y, w, amp) => {
  const x0 = cx - n * w / 2;
  return Array.from({ length: n }, (_, k) => {
    const s = k % 2 ? 1 : -1, x = x0 + k * w;
    return `<path d="M${x} ${y} C${x} ${y + s * amp * 1.33} ${x + w} ${y + s * amp * 1.33} ${x + w} ${y}" fill="none" stroke="${k % 2 ? P : K}" stroke-width="5" stroke-linecap="round"/>`;
  }).join('');
};
const parts = [`<defs>${arrowMarker('a', palette.grey, 6)}</defs>`];
const y1 = 74, y2 = 158;
parts.push(text(12, 22, 'relaxed', { size: 15, weight: 600 }), rib(y1, 14, 19));
parts.push(text(cx, y1 - 28, 'knit columns stand out', { size: 14, anchor: 'middle', fill: K, weight: 600 }));
parts.push(text(cx, y1 + 36, 'purl columns recede', { size: 14, anchor: 'middle', fill: P, weight: 600 }));
parts.push(text(12, y2 - 20, 'stretched', { size: 15, weight: 600 }), rib(y2, 26, 7));
parts.push(line(38, y2, 14, y2, { stroke: palette.grey, width: 2, markerEnd: 'url(#a)' }), line(282, y2, 306, y2, { stroke: palette.grey, width: 2, markerEnd: 'url(#a)' }));
parts.push(text(cx, y2 + 32, 'same columns, much wider', { size: 14, anchor: 'middle' }));
process.stdout.write(svgDocument({
  height: y2 + 44,
  title: '1x1 rib in cross-section: knit columns stand out and purl columns recede; when the fabric is stretched the folds flatten and the same columns become much wider.',
  body: parts.join('\n'),
}));
