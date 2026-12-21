// Card 45: the bias of a woven fabric. A piece of fabric between its two selvages, with the
// lengthwise grain (parallel to the selvages), the crosswise grain (perpendicular to them) and the
// true bias at 45 degrees to both, drawn from one corner point.
import { svgDocument, text, line, arrowMarker, palette } from '../lib/svg.mjs';

const fx0 = 30, fx1 = 300, fy0 = 10, fy1 = 214;   // the fabric
const sw = 10;                                     // selvage width
const O = [72, 190];                               // common origin of the three directions
const L = 136;                                     // arrow length

// Weave: warp threads (vertical) and weft threads (horizontal), in a light grey.
const weave = [];
for (let x = fx0 + sw + 8; x < fx1 - sw; x += 10) weave.push(line(x, fy0, x, fy1, { stroke: '#d5dbe4', width: 1 }));
for (let y = fy0 + 8; y < fy1; y += 10) weave.push(line(fx0 + sw, y, fx1 - sw, y, { stroke: '#d5dbe4', width: 1 }));

// Selvages: dense vertical lines in a darker strip.
const selvage = (x) => {
  let s = `<rect x="${x}" y="${fy0}" width="${sw}" height="${fy1 - fy0}" fill="#c9d0db"/>`;
  for (let i = 2; i < sw; i += 3) s += line(x + i, fy0, x + i, fy1, { stroke: palette.greyLight, width: 1 });
  return s;
};

// Text with a halo of the fabric colour, so it stays legible over the weave.
const label = (x, y, str, opts = {}) => text(x, y, str, { stroke: palette.bg, strokeWidth: 4, paintOrder: 'stroke', strokeLinejoin: 'round', ...opts });

const d = L / Math.SQRT2;
const r = 44;   // radius of the 45° arc
const a45 = [O[0] + r / Math.SQRT2, O[1] - r / Math.SQRT2];

const body = [
  `<defs>${arrowMarker('g', palette.text)}${arrowMarker('b', palette.primary)}</defs>`,
  `<rect x="${fx0}" y="${fy0}" width="${fx1 - fx0}" height="${fy1 - fy0}" fill="${palette.bg}" stroke="${palette.greyLight}"/>`,
  ...weave,
  selvage(fx0),
  selvage(fx1 - sw),
  text(0, 0, 'selvage', { size: 13, fill: palette.grey, anchor: 'middle', transform: `translate(${fx0 - 5} ${(fy0 + fy1) / 2}) rotate(-90)` }),
  text(0, 0, 'selvage', { size: 13, fill: palette.grey, anchor: 'middle', transform: `translate(${fx1 + 5} ${(fy0 + fy1) / 2}) rotate(90)` }),
  // lengthwise and crosswise grain
  line(O[0], O[1], O[0], O[1] - L, { width: 2, markerEnd: 'url(#g)' }),
  line(O[0], O[1], O[0] + L + 40, O[1], { width: 2, markerEnd: 'url(#g)' }),
  label(O[0] + 8, O[1] - L + 6, 'lengthwise grain', { size: 14 }),
  label(O[0] + L + 40, O[1] + 18, 'crosswise grain', { size: 14, anchor: 'end' }),
  // the 45° angle between the bias and the crosswise grain
  `<path d="M${O[0] + r} ${O[1]} A${r} ${r} 0 0 0 ${a45[0]} ${a45[1]}" fill="none" stroke="${palette.primary}" stroke-width="1.5"/>`,
  label(O[0] + r + 6, O[1] - 10, '45°', { size: 14, fill: palette.primary }),
  // true bias
  line(O[0], O[1], O[0] + d, O[1] - d, { stroke: palette.primary, width: 2.5, markerEnd: 'url(#b)' }),
  label(O[0] + d + 4, O[1] - d - 6, 'true bias', { size: 15, fill: palette.primary, weight: 600 }),
].join('\n');

process.stdout.write(svgDocument({
  height: 224,
  title: 'A woven fabric between its two selvages: the lengthwise grain runs parallel to the selvages, the crosswise grain across them, and the true bias at 45 degrees to both.',
  body,
}));
