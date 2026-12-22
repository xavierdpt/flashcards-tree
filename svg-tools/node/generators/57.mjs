// Card 57: the blanket stitch along the lower edge of a fabric. Finished stitches on the left; on
// the right the needle, behind the fabric, comes out below the edge through the loop of thread.
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const hi = palette.primary, ed = 104, top = 62, s = 34, n = 5, X = (k) => 28 + k * s;
const parts = [`<rect x="12" y="14" width="296" height="${ed - 14}" fill="${palette.bg}"/>`, line(12, ed, 308, ed, { stroke: palette.greyLight, width: 1.5 })];
for (let k = 0; k < n; k++) parts.push(line(X(k), top, X(k), ed, { stroke: hi, width: 3.5, strokeLinecap: 'round' }));
parts.push(line(12, ed + 1, X(n - 1), ed + 1, { stroke: hi, width: 3.5, strokeLinecap: 'round' }));
// stitch in progress: the loop passes behind the needle, then runs up to its eye
const nx = X(n) + 4;
parts.push(`<path d="M${X(n - 1)} ${ed + 1} C${X(n - 1) + 6} ${ed + 26} ${nx + 26} ${ed + 34} ${nx + 38} ${ed - 8} S${nx + 30} 24 ${nx + 1} 33" fill="none" stroke="${hi}" stroke-width="3.5" stroke-linecap="round"/>`);
const N = palette.text;
parts.push(`<path d="M${nx - 3} 30 L${nx + 3} 30 L${nx + 2.6} ${top} L${nx - 2.6} ${top} Z" fill="${N}"/><ellipse cx="${nx}" cy="35" rx="1.2" ry="3.5" fill="${palette.white}"/>`);
parts.push(line(nx, top + 2, nx, ed, { stroke: N, width: 3, strokeDasharray: '4 3' }));
parts.push(`<path d="M${nx - 2.6} ${ed} L${nx + 2.6} ${ed} L${nx} ${ed + 42} Z" fill="${N}" stroke="${palette.white}" stroke-width="1.5" paint-order="stroke"/>`);
parts.push(text(20, 36, 'perpendicular stitches', { size: 14 }));
parts.push(text(12, ed + 26, 'thread along the edge', { size: 14, fill: hi, weight: 600 }));
parts.push(text(308, ed + 46, 'through the loop', { size: 14, anchor: 'end' }));

process.stdout.write(svgDocument({
  height: ed + 60,
  title: 'Blanket stitch: stitches perpendicular to the edge joined by a thread running along it; the needle comes out through the loop of thread before it is pulled tight.',
  body: parts.join('\n'),
}));
