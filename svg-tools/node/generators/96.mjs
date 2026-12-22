// Card 96: binding off, on the right needle (its tip points left). The first stitch knitted is the
// one further from the tip; it is lifted over the second one and off the needle.
import { svgDocument, text, arrowMarker, palette } from '../lib/svg.mjs';

const A = palette.primary, B = palette.series[1], ny = 74;
const parts = [`<defs>${arrowMarker('a', A, 6)}</defs>`];
const needle = (x) => `<path d="M${x + 8} ${ny}L${x + 22} ${ny - 5}L${x + 96} ${ny - 5}L${x + 96} ${ny + 5}L${x + 22} ${ny + 5}Z" fill="${palette.greyLight}"/>`;
const back = (x, c) => `<path d="M${x - 8} ${ny + 2} A8 11 0 0 1 ${x + 8} ${ny + 2}" fill="none" stroke="${c}" stroke-width="4"/>`;
const front = (x, c) => `<path d="M${x - 8} ${ny} C${x - 8} ${ny + 14} ${x - 4} ${ny + 18} ${x - 6} ${ny + 34} M${x + 8} ${ny} C${x + 8} ${ny + 14} ${x + 4} ${ny + 18} ${x + 6} ${ny + 34}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
const loop = (x, c) => front(x, c) + back(x, c);
const num = (x, s, c) => text(x, ny + 52, s, { size: 15, weight: 600, anchor: 'middle', fill: c });
const P = [8, 112, 216];
P.forEach((x, i) => parts.push(needle(x), text(x + 50, 22, ['1. knit two', '2. lift over', '3. one is left'][i], { size: 14, weight: 600, anchor: 'middle' })));
for (const x of P.slice(0, 2)) parts.push(loop(x + 44, B), loop(x + 74, A), num(x + 44, '2nd', B), num(x + 74, '1st', A));
parts.push(`<path d="M${P[1] + 74} ${ny - 15} C${P[1] + 66} ${ny - 44} ${P[1] + 22} ${ny - 44} ${P[1] + 8} ${ny - 12}" fill="none" stroke="${A}" stroke-width="2.5" stroke-dasharray="5 3" marker-end="url(#a)"/>`);
// 3: the first stitch now lies around the base of the second
const x = P[2] + 54;
parts.push(`<path d="M${x - 14} ${ny + 23} A14 6 0 0 1 ${x + 14} ${ny + 23}" fill="none" stroke="${A}" stroke-width="4"/>`, loop(x, B),
  `<path d="M${x - 14} ${ny + 23} A14 6 0 0 0 ${x + 14} ${ny + 23}" fill="none" stroke="${A}" stroke-width="4"/>`, num(x, '2nd', B));
parts.push(text(160, ny + 82, 'then knit one more and repeat', { size: 15, anchor: 'middle' }));

process.stdout.write(svgDocument({
  height: ny + 96,
  title: 'Binding off: knit two stitches, lift the first one over the second and off the needle so that one stitch is left, then knit one more and repeat.',
  body: parts.join('\n'),
}));
