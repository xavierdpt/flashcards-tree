// Card 73: the French seam, in cross-section. Each layer of fabric is drawn as two lines: its right
// side (blue) and its wrong side (grey).
// 1. Wrong sides together, sewn with a narrow allowance, then trimmed.
// 2. Folded right sides together around the first seam and sewn again: the trimmed raw edges are
//    enclosed in a small tube.
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const RS = palette.primary, WS = palette.greyLight, ST = palette.series[1];
const o = 1.6;                                    // half the thickness of a layer
const lw = 3;
const strokeP = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${lw}" stroke-linecap="butt"/>`;
const stitch = (x, y1, y2) => line(x, y1, x, y2, { stroke: ST, width: 2.5, strokeDasharray: '3 2.5' });

const parts = [];

// ---- 1. wrong sides together, first seam, trim ----
const x0 = 24, xe = 230, y1 = 54;                 // layers' start, raw edges, y between the two layers
const g = 2 * o + 0.5;                            // centre of each layer from the middle
const seam1 = xe - 30, trim = xe - 16;
parts.push(text(12, 22, '1. wrong sides together, sew, trim', { size: 15, weight: 600 }));
// top layer: right side on top; bottom layer: right side underneath
parts.push(strokeP(`M${x0} ${y1 - g - o} L${trim} ${y1 - g - o}`, RS), strokeP(`M${x0} ${y1 - g + o} L${trim} ${y1 - g + o}`, WS));
parts.push(strokeP(`M${x0} ${y1 + g - o} L${trim} ${y1 + g - o}`, WS), strokeP(`M${x0} ${y1 + g + o} L${trim} ${y1 + g + o}`, RS));
// the strip trimmed off
for (const y of [y1 - g, y1 + g]) parts.push(line(trim, y, xe, y, { stroke: palette.greyLight, width: 2 * o + lw, strokeDasharray: '2 3', opacity: 0.6 }));
parts.push(stitch(seam1, y1 - 14, y1 + 14));
parts.push(line(trim, y1 - 18, trim, y1 + 18, { stroke: palette.grey, width: 1, strokeDasharray: '4 3' }));
parts.push(text(trim + 6, y1 + 30, 'trim', { size: 14, fill: palette.grey }));
parts.push(text(seam1 - 6, y1 + 30, 'seam', { size: 14, fill: ST, anchor: 'end' }));

// ---- 2. folded right sides together, second seam ----
// Each layer comes from the left, turns round the first seam (a U), and runs back as its trimmed
// allowance. The right side is on the inside of each U.
const X = 210, R = 9, a = 128, gap = 6;           // fold x, U radius (centre line), y of the top layer
const m = a + 2 * R + gap / 2;                    // middle, where the first seam is
const b = m + gap / 2 + 2 * R;                    // y of the bottom layer
const raw = X - 22, seam2 = X - 32;
// top U: straight at y=a, arc round centre (X, a+R), back at y=a+2R
const topU = (off) => `M${x0} ${a + off} L${X} ${a + off} A${R - off} ${R - off} 0 0 1 ${X} ${a + 2 * R - off} L${raw} ${a + 2 * R - off}`;
const botU = (off) => `M${x0} ${b - off} L${X} ${b - off} A${R - off} ${R - off} 0 0 0 ${X} ${b - 2 * R + off} L${raw} ${b - 2 * R + off}`;
parts.push(text(12, 98, '2. fold right sides together, sew again', { size: 15, weight: 600 }));
parts.push(strokeP(topU(-o), WS), strokeP(topU(o), RS));
parts.push(strokeP(botU(-o), WS), strokeP(botU(o), RS));
// first seam, now inside the fold; second seam through both layers, left of the raw edges
parts.push(stitch(X + 4, a + 2 * R - 5, b - 2 * R + 5));
parts.push(stitch(seam2, a - 8, b + 8));
parts.push(text(seam2, b + 26, 'second seam', { size: 14, fill: ST, anchor: 'middle' }));
parts.push(line(raw - 2, m, 236, m - 26, { stroke: palette.grey, width: 1 }));
parts.push(text(240, m - 28, 'raw edges', { size: 14 }));
parts.push(text(240, m - 12, 'enclosed', { size: 14 }));

// key
parts.push(line(24, b + 50, 44, b + 50, { stroke: RS, width: lw }));
parts.push(text(50, b + 55, 'right side', { size: 14, fill: RS }));
parts.push(line(136, b + 50, 156, b + 50, { stroke: WS, width: lw }));
parts.push(text(162, b + 55, 'wrong side', { size: 14, fill: palette.grey }));

process.stdout.write(svgDocument({
  height: b + 66,
  title: 'French seam in cross-section: the layers are first sewn wrong sides together and trimmed, then folded right sides together around that seam and sewn again, enclosing the raw edges in a small tube.',
  body: parts.join('\n'),
}));
