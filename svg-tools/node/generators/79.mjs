// Card 79: the Hong Kong finish, in cross-section, on a seam pressed open (outside on top, as in
// card 71). Each raw edge of the allowances is wrapped separately in a strip of bias fabric.
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const F = palette.primary, B = palette.series[1], S = 160, y = 44, R = 15, ya = y + 2 * R, L = 84;
const p = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const parts = [];
for (const d of [-1, 1]) {
  const sw = d < 0 ? 1 : 0, e = S + d * L;                        // e: raw edge of the allowance
  parts.push(p(`M${S + d * 146} ${y} L${S + d * (R + 2)} ${y} A${R} ${R} 0 0 ${sw} ${S + d * (R + 2)} ${ya} L${e} ${ya}`, F, 4));
  parts.push(p(`M${e - d * 30} ${ya - 7} L${e} ${ya - 7} A7 7 0 0 ${d < 0 ? 0 : 1} ${e} ${ya + 7} L${e - d * 30} ${ya + 7}`, B, 3.5));
  parts.push(line(e - d * 20, ya - 12, e - d * 20, ya + 12, { stroke: palette.text, width: 2, strokeDasharray: '3 2' }));
}
parts.push(line(S - 4, y + R, S + 4, y + R, { stroke: palette.text, width: 3 }));
parts.push(text(12, 26, 'outside of the garment', { size: 14, fill: F }));
parts.push(line(S, y + R + 4, S, ya + 14, { stroke: palette.grey, width: 1 }), text(S, ya + 28, 'seam', { size: 14, anchor: 'middle' }));
for (const d of [-1, 1]) parts.push(line(S + d * (L + 4), ya + 11, S + d * 90, ya + 40, { stroke: palette.grey, width: 1 }));
parts.push(text(S, ya + 56, 'a bias strip around each raw edge', { size: 15, weight: 600, anchor: 'middle', fill: B }));

process.stdout.write(svgDocument({
  height: ya + 70,
  title: 'Hong Kong seam finish in cross-section: on a seam pressed open, the raw edge of each allowance is wrapped separately in a strip of bias fabric.',
  body: parts.join('\n'),
}));
