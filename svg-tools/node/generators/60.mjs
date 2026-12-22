// Card 60: a button with a thread shank, buttoned, in cross-section. The layer with the buttonhole
// fits between the button and the coat, around the wrapped shank.
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const hi = palette.primary, cx = 116, x0 = 12, x1 = 220, yb = 40, yh = 66, yc = 104;
const parts = [];
const layer = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${f}" stroke="${palette.grey}" stroke-width="1.5"/>`;
parts.push(layer(x0, yc, x1 - x0, 22, palette.greyLight));                       // coat
parts.push(layer(x0, yh, cx - 14 - x0, 22, palette.bg), layer(cx + 14, yh, x1 - cx - 14, 22, palette.bg));   // buttonhole layer
parts.push(layer(cx - 46, yb, 92, 14, palette.text));                             // button
// sewing thread: over the button between its two holes, down the shank, through the coat
for (const d of [-1, 1]) parts.push(`<path d="M${cx + 9 * d} ${yb - 2} L${cx + 9 * d} ${yb + 14} L${cx + 4 * d} ${yb + 22} L${cx + 4 * d} ${yc + 24}" fill="none" stroke="${hi}" stroke-width="3" stroke-linejoin="round"/>`);
parts.push(line(cx - 9, yb - 2, cx + 9, yb - 2, { stroke: hi, width: 3.5, strokeLinecap: 'round' }), line(cx - 4, yc + 24, cx + 4, yc + 24, { stroke: hi, width: 3.5, strokeLinecap: 'round' }));
for (let y = yb + 23; y < yc - 1; y += 5) parts.push(line(cx - 7, y + 1.5, cx + 7, y - 1.5, { stroke: hi, width: 3.5, strokeLinecap: 'round' }));
const lab = (y, s, o) => text(228, y, s, { size: 14, ...o });
parts.push(line(cx + 48, yb + 7, 224, yb - 7, { stroke: palette.grey, width: 1 }), lab(yb - 3, 'button'));
parts.push(lab(yh + 8, 'buttonhole'), lab(yh + 25, 'layer'), lab(yc + 16, 'coat'));
parts.push(line(cx - 9, yc - 6, 70, yc + 38, { stroke: hi, width: 1 }));
parts.push(text(12, yc + 52, 'thread shank: room for the layer', { size: 15, weight: 600, fill: hi }));

process.stdout.write(svgDocument({
  height: yc + 66,
  title: 'Cross-section of a buttoned coat button: the wrapped thread shank raises the button above the coat and leaves room for the layer with the buttonhole.',
  body: parts.join('\n'),
}));
