// Card 75: a serger at work, seen from above, moving to the right: the knife trims the edge just
// before the stitches form; behind it, the seam and the looped threads over the edge.
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const seam = palette.primary, loop = palette.series[1], y0 = 34, sy = 74, ed = 104, raw = 126, kx = 214;
const parts = [`<path d="M12 ${y0}H308V${raw}H${kx}V${ed}H12Z" fill="${palette.bg}"/>`, line(12, ed, kx, ed, { stroke: palette.greyLight, width: 1.5 })];
for (let x = kx + 4; x < 308; x += 6) parts.push(line(x, raw - 1, x, raw + 4 + (x * 7) % 4, { stroke: palette.greyLight, width: 1.2 }));
// looped threads: each goes from the seam line over the edge and back
for (let x = 18; x < 186; x += 16) parts.push(`<path d="M${x} ${sy} C${x + 4} ${sy + 18} ${x - 4} ${ed + 5} ${x + 8} ${ed + 5} S${x + 12} ${sy + 18} ${x + 16} ${sy}" fill="none" stroke="${loop}" stroke-width="2.5" stroke-linecap="round"/>`);
for (let x = 18; x < 186; x += 16) parts.push(line(x + 2, sy, x + 14, sy, { stroke: seam, width: 3.5, strokeLinecap: 'round' }));
// knife, and the strip it cuts off
parts.push(`<path d="M${kx - 1} ${ed} L${kx - 24} ${ed + 8} L${kx - 24} ${ed + 15} L${kx - 1} ${ed + 3}Z" fill="${palette.text}"/>`);
parts.push(`<path d="M${kx} ${ed + 4} C${kx - 14} ${ed + 18} ${kx - 26} ${ed + 26} ${kx - 44} ${ed + 26} L${kx - 44} ${ed + 42} C${kx - 24} ${ed + 42} ${kx - 10} ${ed + 34} ${kx} ${raw}Z" fill="${palette.bg}" stroke="${palette.greyLight}"/>`);
parts.push(text(18, sy - 12, 'seam', { size: 14, fill: seam, weight: 600 }), text(18, ed + 26, 'looped threads', { size: 14, fill: loop, weight: 600 }));
parts.push(text(308, raw + 26, 'edge trimmed', { size: 14, weight: 600, anchor: 'end' }), text(300, sy + 24, 'raw edge', { size: 14, anchor: 'end', fill: palette.grey }));
parts.push(text(160, 22, 'all in one pass', { size: 15, weight: 600, anchor: 'middle' }));
process.stdout.write(svgDocument({
  height: raw + 40,
  title: 'A serger in one pass: it stitches the seam, trims the raw edge with a knife, and overcasts the trimmed edge with looped threads.',
  body: parts.join('\n'),
}));
