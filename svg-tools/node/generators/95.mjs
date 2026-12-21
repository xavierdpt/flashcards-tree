// Card 95: knit and purl are the same stitch seen from opposite sides. A new loop (blue) is pulled
// through an old loop (grey). On the side it was pulled towards, its legs lie over the old loop's
// head: a knit V. On the other side the old loop's head lies over the new loop's legs: a purl bump.
import { svgDocument, text, line, arrowMarker, palette } from '../lib/svg.mjs';

const NEW = palette.primary, OLD = palette.grey;
const dy = 18;

const newLoop = (x) => `M${x - 6} ${118 + dy} L${x - 14} ${45 + dy} A14 14 0 0 1 ${x + 14} ${45 + dy} L${x + 6} ${118 + dy}`;
const oldLoop = (x) => `M${x - 20} ${156 + dy} L${x - 20} ${104 + dy} A20 20 0 0 1 ${x + 20} ${104 + dy} L${x + 20} ${156 + dy}`;
const p = (d, c, halo) => (halo ? `<path d="${d}" fill="none" stroke="${palette.white}" stroke-width="9" stroke-linecap="round"/>` : '') +
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;

// knit side: the new loop on top; purl side: the old loop's head on top
const knitSide = (x) => p(oldLoop(x), OLD) + p(newLoop(x), NEW, true);
const purlSide = (x) => p(newLoop(x), NEW) + p(oldLoop(x), OLD, true);

const xl = 80, xr = 240, yc = 192;
const body = [
  `<defs>${arrowMarker('a', palette.grey, 7)}<marker id="ab" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M10 0L0 5L10 10z" fill="${palette.grey}"/></marker></defs>`,
  text(xl, 20, 'this side', { size: 15, weight: 600, anchor: 'middle' }),
  text(xr, 20, 'other side', { size: 15, weight: 600, anchor: 'middle' }),
  knitSide(xl),
  purlSide(xr),
  text(xl + 22, 58 + dy, 'new loop', { size: 13, fill: NEW }),
  text(xl + 28, 150 + dy, 'old loop', { size: 13, fill: OLD }),
  // same stitch, turned over
  line(124, 100 + dy, 196, 100 + dy, { stroke: palette.grey, width: 1.5, markerEnd: 'url(#a)', markerStart: 'url(#ab)' }),
  text(160, 90 + dy, 'turn over', { size: 13, anchor: 'middle', fill: palette.grey }),
  text(xl, yc, 'knit: a V', { size: 15, anchor: 'middle', fill: NEW, weight: 600 }),
  text(xl, yc + 18, 'new loop in front', { size: 14, anchor: 'middle', fill: palette.grey }),
  text(xr, yc, 'purl: a bump', { size: 15, anchor: 'middle', fill: OLD, weight: 600 }),
  text(xr, yc + 18, 'old loop in front', { size: 14, anchor: 'middle', fill: palette.grey }),
].join('\n');

process.stdout.write(svgDocument({
  height: yc + 30,
  title: 'One stitch seen from both sides: where the new loop lies over the old loop it shows as a knit V; from the other side the old loop lies over the new one and shows as a purl bump.',
  body,
}));
