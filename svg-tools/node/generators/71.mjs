// Card 71: the plain seam, in cross-section. Each layer of fabric is drawn as two lines, its right
// side (blue) and its wrong side (grey), as in the French seam image (card 73).
// 1. The two pieces right sides together, stitched along the seam line.
// 2. Opened out, outside on top, the allowances pressed open (one under each piece) ...
// 3. ... or pressed to one side (both under the same piece).
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const RS = palette.primary, WS = palette.greyLight, ST = palette.series[1];
const o = 1.6, lw = 2.6;

// A layer is a centre line made of segments: ['L', x, y] or ['A', cx, cy, ex, ey, dir] (an arc round
// (cx, cy) to (ex, ey), dir +1 for increasing angle, i.e. clockwise on screen). It is sampled into
// points, then offset on each side to draw its two faces; `rsSign` says which side is the right side
// (+1: the left of the direction of travel).
function sample(start, segs) {
  const pts = [start];
  let [x, y] = start;
  for (const s of segs) {
    if (s[0] === 'L') { pts.push([s[1], s[2]]); [x, y] = [s[1], s[2]]; continue; }
    const [, cx, cy, ex, ey, dir] = s;
    const r = Math.hypot(x - cx, y - cy);
    let a0 = Math.atan2(y - cy, x - cx), a1 = Math.atan2(ey - cy, ex - cx);
    if (dir > 0 && a1 <= a0) a1 += 2 * Math.PI;
    if (dir < 0 && a1 >= a0) a1 -= 2 * Math.PI;
    for (let i = 1; i <= 16; i++) { const t = a0 + (a1 - a0) * i / 16; pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
    [x, y] = [ex, ey];
  }
  return pts;
}
function offset(pts, d) {
  return pts.map((p, i) => {
    const q0 = pts[Math.max(0, i - 1)], q1 = pts[Math.min(pts.length - 1, i + 1)];
    const tx = q1[0] - q0[0], ty = q1[1] - q0[1], n = Math.hypot(tx, ty) || 1;
    return [p[0] + d * ty / n, p[1] - d * tx / n];
  });
}
const poly = (pts, c) => `<path d="M${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L')}" fill="none" stroke="${c}" stroke-width="${lw}" stroke-linejoin="round"/>`;
const layer = (start, segs, rsSign) => {
  const pts = sample(start, segs);
  return poly(offset(pts, -rsSign * o), WS) + poly(offset(pts, rsSign * o), RS);
};
const seamDot = (x, y) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${ST}"/>`;

const parts = [];
const x0 = 24, x1 = 296;

// ---- 1. right sides together, stitched ----
let y = 46;
const xe = 236, S1 = 206;
parts.push(text(12, 22, '1. right sides together, stitch', { size: 15, weight: 600 }));
parts.push(layer([x0, y - 3], [['L', xe, y - 3]], -1));   // top piece, right side down
parts.push(layer([x0, y + 3], [['L', xe, y + 3]], 1));    // bottom piece, right side up
parts.push(line(S1, y - 13, S1, y + 13, { stroke: ST, width: 2.5, strokeDasharray: '3 2.5' }));
parts.push(text(S1, y + 30, 'seam line', { size: 14, fill: ST, anchor: 'end' }));

// ---- 2. pressed open ----
const S = 160, R = 6;
y = 114;
parts.push(text(12, y - 26, '2. pressed open', { size: 15, weight: 600 }));
parts.push(layer([x0, y], [['L', S - R, y], ['A', S - R, y + R, S - R, y + 2 * R, 1], ['L', S - 44, y + 2 * R]], 1));
parts.push(layer([x1, y], [['L', S + R, y], ['A', S + R, y + R, S + R, y + 2 * R, -1], ['L', S + 44, y + 2 * R]], -1));
parts.push(seamDot(S, y + R));

// ---- 3. pressed to one side ----
y = 182;
const r = 4, xb = S + 7, yB = y + 2 * R + 6;
parts.push(text(12, y - 26, '3. or pressed to one side', { size: 15, weight: 600 }));
parts.push(layer([x0, y], [['L', S - R, y], ['A', S - R, y + R, S - R, y + 2 * R, 1], ['L', S - 44, y + 2 * R]], 1));
parts.push(layer([x1, y], [['L', xb + r, y], ['A', xb + r, y + r, xb, y + r, -1], ['L', xb, yB - r],
  ['A', xb - r, yB - r, xb - r, yB, 1], ['L', S - 52, yB]], -1));
parts.push(seamDot(S + 3.5, y + R));

parts.push(text(308, 114 - 26, 'outside on top', { size: 14, anchor: 'end', fill: palette.grey }));

// key
const yk = yB + 34;
parts.push(line(24, yk, 44, yk, { stroke: RS, width: 3 }));
parts.push(text(50, yk + 5, 'right side', { size: 14, fill: RS }));
parts.push(line(136, yk, 156, yk, { stroke: WS, width: 3 }));
parts.push(text(162, yk + 5, 'wrong side', { size: 14, fill: palette.grey }));
parts.push(seamDot(250, yk));
parts.push(text(258, yk + 5, 'seam', { size: 14, fill: ST }));

process.stdout.write(svgDocument({
  height: yk + 14,
  title: 'Plain seam in cross-section: two pieces stitched right sides together along the seam line, then opened out with the seam allowances pressed open or pressed to one side.',
  body: parts.join('\n'),
}));
