// Card 70: a straight stitch and a zigzag on a knit, before and after the fabric is stretched.
import { svgDocument, text, line, arrowMarker, palette } from '../lib/svg.mjs';

const ok = palette.primary, bad = palette.series[1], parts = [`<defs>${arrowMarker('a', palette.grey, 6)}</defs>`];
const cx = 160, w1 = 130, w2 = 230, h = 30;
const fabric = (y, w) => `<rect x="${cx - w / 2}" y="${y}" width="${w}" height="${h}" rx="2" fill="${palette.bg}" stroke="${palette.greyLight}"/>`;
const pull = (y) => line(cx - w2 / 2 - 5, y, 16, y, { stroke: palette.grey, width: 2, markerEnd: 'url(#a)' }) + line(cx + w2 / 2 + 5, y, 304, y, { stroke: palette.grey, width: 2, markerEnd: 'url(#a)' });
const zig = (y, w, a) => { const n = 14; return `<path d="M${Array.from({ length: n + 1 }, (_, k) => `${(cx - w / 2 + 6 + k * (w - 12) / n).toFixed(1)} ${y + (k % 2 ? a : -a)}`).join('L')}" fill="none" stroke="${ok}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`; };
const straight = (y, a, b) => line(a, y, b, y, { stroke: bad, width: 3, strokeDasharray: '9 3' });

parts.push(text(12, 22, 'straight stitch', { size: 15, weight: 600, fill: bad }), text(308, 22, 'no give: it snaps', { size: 14, anchor: 'end' }));
parts.push(fabric(32, w1), straight(47, cx - w1 / 2 + 6, cx + w1 / 2 - 6));
parts.push(fabric(68, w2), pull(83), straight(83, cx - w2 / 2 + 6, cx - 14), straight(83, cx + 16, cx + w2 / 2 - 6));
parts.push(`<path d="M${cx - 14} 83 l5 -6 M${cx + 16} 83 l-5 6" stroke="${bad}" stroke-width="3" stroke-linecap="round"/>`);
parts.push(text(12, 130, 'zigzag', { size: 15, weight: 600, fill: ok }), text(308, 130, 'opens out and holds', { size: 14, anchor: 'end' }));
parts.push(fabric(140, w1), zig(155, w1, 10), fabric(176, w2), pull(191), zig(191, w2, 6));
process.stdout.write(svgDocument({
  height: 218,
  title: 'Stitches on a knit fabric, relaxed and stretched: a straight stitch has no give and snaps, while a zigzag opens out with the fabric and holds.',
  body: parts.join('\n'),
}));
