// Card 78: understitching, drawn as the sewer sees it (an earlier cross-section was confusing).
// 1. The facing opened out, right side up: the stitching is on the facing, close to the seam, and
//    catches the allowances that lie under the facing.
// 2. The facing folded to the inside. Inside: the seam sits just below the edge, with the facing and
//    its stitching. Outside: only the garment shows.
import { svgDocument, text, line, arrowMarker, palette } from '../lib/svg.mjs';

const T = palette.series[1], G = palette.primaryLight, F = '#cfd4dc', x0 = 12, x1 = 308;
const rect = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
const stitches = (a, b, y) => { const o = []; for (let x = a + 4; x + 8 <= b; x += 12) o.push(line(x, y, x + 7, y, { stroke: T, width: 3, strokeLinecap: 'round' })); return o.join(''); };
const parts = [`<defs>${arrowMarker('a', palette.text, 6)}</defs>`];

// ---- 1. opened out ----
const s1 = 106, xr = 252;
parts.push(text(x0, 22, '1. facing opened out: stitch on it', { size: 15, weight: 600 }));
parts.push(rect(x0, 34, xr - x0, s1 - 34, F), rect(x0, s1, xr - x0, 44, G), line(x0, s1, xr, s1, { width: 2 }));
parts.push(line(x0, s1 - 33, xr, s1 - 33, { stroke: palette.grey, width: 1.2, strokeDasharray: '4 3' }));
parts.push(stitches(x0, xr, s1 - 8));
parts.push(text(20, 52, 'facing', { size: 14, weight: 600 }), text(20, s1 + 28, 'garment', { size: 14, weight: 600, fill: palette.primaryDark }));
parts.push(text(xr - 8, s1 - 17, 'allowances underneath', { size: 13, anchor: 'end', fill: palette.grey }), text(xr - 8, s1 + 18, 'seam', { size: 14, anchor: 'end' }));
// the facing folds behind the garment: the arrow is dashed once it is behind
parts.push(`<path d="M${xr + 6} 56 C${xr + 22} 58 ${xr + 28} 74 ${xr + 28} ${s1 - 14}" fill="none" stroke="${palette.text}" stroke-width="2"/>`);
parts.push(`<path d="M${xr + 28} ${s1 - 14} C${xr + 28} ${s1 + 8} ${xr + 22} ${s1 + 18} ${xr + 7} ${s1 + 20}" fill="none" stroke="${palette.text}" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#a)"/>`);
parts.push(text(x1, s1 + 40, 'behind', { size: 14, anchor: 'end' }));

// ---- 2. folded to the inside ----
const y2 = 176, t = y2 + 32, h = 84, w = 140;
parts.push(text(x0, y2, '2. facing folded to the inside', { size: 15, weight: 600 }));
parts.push(text(x0, y2 + 22, 'seen from inside', { size: 14 }), text(x1 - w, y2 + 22, 'from outside', { size: 14 }));
parts.push(rect(x0, t, w, h, G), rect(x0, t + 8, w, 48, F), line(x0, t + 8, x0 + w, t + 8, { width: 2 }), stitches(x0, x0 + w, t + 16));
parts.push(text(20, t + 42, 'facing', { size: 14, weight: 600 }), text(20, t + 75, 'garment', { size: 14, weight: 600, fill: palette.primaryDark }));
parts.push(rect(x1 - w, t, w, h, G), text(x1 - w / 2, t + 38, 'no facing,', { size: 14, anchor: 'middle' }), text(x1 - w / 2, t + 56, 'no stitching', { size: 14, anchor: 'middle' }));
// key
parts.push(line(x0 + 2, t + h + 20, x0 + 26, t + h + 20, { stroke: T, width: 3.5, strokeDasharray: '7 5', strokeLinecap: 'round' }), text(x0 + 36, t + h + 25, 'understitching', { size: 15, weight: 600, fill: T }));

process.stdout.write(svgDocument({
  height: t + h + 36,
  title: 'Understitching: with the facing opened out, stitch on the facing close to the seam, through the allowances underneath; once the facing is folded to the inside, neither it nor the stitching shows from outside.',
  body: parts.join('\n'),
}));
