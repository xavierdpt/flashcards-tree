// Card 43: the lengthwise grain. A length of fabric between its two selvages, its warp threads
// parallel to them, and a pattern piece placed with its grain line arrow parallel to the selvage.
import { svgDocument, text, line, arrowMarker, palette } from '../lib/svg.mjs';

const hi = palette.primary, x0 = 34, x1 = 220, y0 = 14, y1 = 206, sv = 9;
const parts = [`<defs>${arrowMarker('a', hi, 6)}<marker id="ab" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M10 0L0 5L10 10z" fill="${hi}"/></marker></defs>`];
parts.push(`<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="${palette.bg}"/>`);
for (let x = x0 + sv + 7; x < x1 - sv; x += 7) parts.push(line(x, y0, x, y1, { stroke: '#c3ccd9', width: 1 }));
for (const x of [x0, x1 - sv]) parts.push(`<rect x="${x}" y="${y0}" width="${sv}" height="${y1 - y0}" fill="${palette.greyLight}"/>`);
// pattern piece: half a bodice
parts.push(`<path d="M80 188 L80 62 Q104 62 110 36 L156 50 Q146 88 176 98 L176 188 Z" fill="${palette.white}" stroke="${palette.text}" stroke-width="2" stroke-linejoin="round"/>`);
parts.push(line(122, 78, 122, 172, { stroke: hi, width: 2.5, markerEnd: 'url(#a)', markerStart: 'url(#ab)' }));
const v = (x, s, o) => text(x, 110, s, { size: 14, anchor: 'middle', transform: `rotate(-90 ${x} 110)`, ...o });
parts.push(v(24, 'selvage', { fill: palette.grey }), v(142, 'grain line', { fill: hi, weight: 600 }));
// right-hand labels
parts.push(line(204, 40, 230, 40, { stroke: palette.grey, width: 1 }));
parts.push(text(234, 45, 'warp', { size: 14 }), text(234, 62, 'threads', { size: 14 }));
parts.push(line(168, 150, 230, 150, { stroke: palette.grey, width: 1 }));
parts.push(text(234, 155, 'pattern', { size: 14 }), text(234, 172, 'piece', { size: 14 }));
parts.push(text(160, 230, 'grain line parallel to the selvage', { size: 15, anchor: 'middle', weight: 600, fill: hi }));

process.stdout.write(svgDocument({
  height: 242,
  title: 'A pattern piece laid on fabric with its grain line arrow parallel to the selvage, along the warp threads: the lengthwise grain.',
  body: parts.join('\n'),
}));
