// Card 407: two AABBs overlap when their intervals overlap on every axis. A 2D version: each box is
// projected on the x and y axes. Left: the intervals overlap on both axes, so the boxes overlap. Right:
// the x intervals overlap but the y intervals don't, so the y axis separates the boxes.
import { line, palette, svgDocument, text } from '../lib/svg.mjs';

const P = palette;
const W = 320;
const CA = P.series[0];
const CB = P.series[1];
const XAXIS = 176; // y of the x axis

function panel(ox, title, A0, B0, verdict) {
  const out = [];
  const A = [A0[0] + ox, A0[1] + ox, A0[2], A0[3]];
  const B = [B0[0] + ox, B0[1] + ox, B0[2], B0[3]];
  const yAxisX = ox + 32;
  // axes
  out.push(line(yAxisX, 36, yAxisX, XAXIS, { stroke: P.grey, width: 1 }));
  out.push(line(yAxisX, XAXIS, ox + 152, XAXIS, { stroke: P.grey, width: 1 }));
  out.push(text(ox + 152, XAXIS + 14, 'x', { anchor: 'end', size: 13, italic: true, fill: P.grey }));
  out.push(text(yAxisX + 6, 46, 'y', { size: 13, italic: true, fill: P.grey }));
  // boxes [x0, x1, y0, y1] in screen units
  for (const [b, c, name] of [[A, CA, 'A'], [B, CB, 'B']]) {
    out.push(`<rect x="${b[0]}" y="${b[2]}" width="${b[1] - b[0]}" height="${b[3] - b[2]}" fill="${c}" fill-opacity="0.18" stroke="${c}" stroke-width="2"/>`);
    out.push(text(b[0] + 7, b[2] + 17, name, { size: 14, weight: 700, fill: c }));
  }
  // projections: x intervals under the x axis, y intervals left of the y axis, one lane per box
  [[A, CA, 0], [B, CB, 1]].forEach(([b, c, lane]) => {
    const y = XAXIS + 8 + lane * 8;
    out.push(line(b[0], y, b[1], y, { stroke: c, width: 5, strokeLinecap: 'butt' }));
    const x = yAxisX - 8 - lane * 8;
    out.push(line(x, b[2], x, b[3], { stroke: c, width: 5, strokeLinecap: 'butt' }));
    // guides from the box to its projections
    out.push(line(b[0], b[3], b[0], y, { stroke: c, width: 1, strokeDasharray: '2 3' }));
    out.push(line(b[1], b[3], b[1], y, { stroke: c, width: 1, strokeDasharray: '2 3' }));
    out.push(line(b[0], b[2], x, b[2], { stroke: c, width: 1, strokeDasharray: '2 3' }));
    out.push(line(b[0], b[3], x, b[3], { stroke: c, width: 1, strokeDasharray: '2 3' }));
  });
  out.push(text(ox + 92, 22, title, { anchor: 'middle', size: 15, weight: 700, fill: verdict.colour }));
  out.push(text(ox + 92, XAXIS + 42, verdict.x, { anchor: 'middle', size: 13, fill: P.grey }));
  out.push(text(ox + 92, XAXIS + 59, verdict.y, { anchor: 'middle', size: 13, fill: verdict.yColour ?? P.grey, weight: verdict.yColour ? 700 : 400 }));
  return out.join('\n');
}

const parts = [];
parts.push(panel(0, 'overlap', [50, 110, 70, 136], [84, 146, 104, 166],
  { colour: P.primaryDark, x: 'x: intervals overlap', y: 'y: intervals overlap' }));
parts.push(line(160, 14, 160, 236, { stroke: P.greyLight, width: 1 }));
parts.push(panel(160, 'separated', [50, 110, 48, 94], [80, 146, 122, 166],
  { colour: P.text, x: 'x: intervals overlap', y: 'y: gap', yColour: P.series[3] }));
// the gap on y in the right panel
{
  const x = 160 + 32 - 4;
  parts.push(line(x - 8, 94, x + 4, 94, { stroke: P.series[3], width: 1.5 }));
  parts.push(line(x - 8, 122, x + 4, 122, { stroke: P.series[3], width: 1.5 }));
}

parts.push(text(W / 2, 262, 'boxes overlap if and only if their', { anchor: 'middle', size: 14, weight: 700 }));
parts.push(text(W / 2, 280, 'intervals overlap on every axis', { anchor: 'middle', size: 14, weight: 700 }));
parts.push(text(W / 2, 298, 'in 3D: x, y and z, at most six comparisons', { anchor: 'middle', size: 13, fill: P.grey }));

process.stdout.write(svgDocument({
  height: 308,
  title: 'Two pairs of axis-aligned boxes projected on the x and y axes: on the left the intervals overlap on both axes and ' +
    'the boxes overlap; on the right the x intervals overlap but the y intervals have a gap, so the boxes are separated.',
  body: parts.join('\n'),
}));
