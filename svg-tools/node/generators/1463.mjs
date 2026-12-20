// Card 1463: a sewn dart is a wedge-shaped notch in the UV island; its two legs are sewn together in 3D but stay
// separate UV edges, and a stripe crossing the dart meets itself at an angle. Left: a striped piece in the UV
// layout, the dart an open wedge with red legs. Right: the same piece with the dart sewn, drawn flat: the fabric
// around the dart tip is fanned to close the wedge, the legs become one red line and the stripes form chevrons.
import { line, palette, svgDocument, text } from '../lib/svg.mjs';

const P = palette;
const W = 320;
const SEAM = P.series[3];
const STRIPE = P.primary;

// flat piece (left panel coordinates)
const X1 = 18, X2 = 138, Y1 = 52, Y2 = 140;
const TX = (X1 + X2) / 2, TY = Y1 + 54; // dart tip
const HW = 15; // half width of the dart at the top edge
const A = Math.atan2(HW, TY - Y1); // half angle of the dart
const SHIFT = 162; // right panel offset

// sewing the dart: polar angle around the tip (from straight up) compressed from [A, pi] to [0, pi] on each side
const sew = ([x, y]) => {
  const dx = x - TX, dy = y - TY;
  const r = Math.hypot(dx, dy);
  if (r < 1e-9) return [TX + SHIFT, TY];
  const side = dx < 0 ? -1 : 1;
  const phi = Math.atan2(Math.abs(dx), -dy);
  const phi2 = ((phi - A) * Math.PI) / (Math.PI - A);
  return [TX + SHIFT + side * r * Math.sin(phi2), TY - r * Math.cos(phi2)];
};

const fmt = (p) => p.map((n) => n.toFixed(1)).join(',');
const polyline = (ps, stroke, width, extra = '') => `<polyline points="${ps.map(fmt).join(' ')}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"${extra}/>`;
const seg = (a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);

// outline of the flat piece, sampled
const outline = [
  ...seg([X1, Y1], [TX - HW, Y1]), ...seg([TX - HW, Y1], [TX, TY]), ...seg([TX, TY], [TX + HW, Y1]),
  ...seg([TX + HW, Y1], [X2, Y1]), ...seg([X2, Y1], [X2, Y2]), ...seg([X2, Y2], [X1, Y2]), ...seg([X1, Y2], [X1, Y1]),
];
// stripes: horizontal lines, cut by the wedge above the tip
const stripes = [];
for (let y = Y1 + 8; y < Y2; y += 12) {
  const hw = y < TY ? (HW * (TY - y)) / (TY - Y1) : 0;
  if (hw > 0) stripes.push(seg([X1, y], [TX - hw, y]), seg([TX + hw, y], [X2, y]));
  else stripes.push(seg([X1, y], [X2, y], 80));
}

const parts = [];
const piece = (map) => {
  parts.push(`<polygon points="${outline.map(map).map(fmt).join(' ')}" fill="${P.primaryLight}" stroke="${P.text}" stroke-width="1.5" stroke-linejoin="round"/>`);
  for (const s of stripes) parts.push(polyline(s.map(map), STRIPE, 2.5));
};
const id = (p) => p;

// ---- left: the UV island with the open dart
parts.push(text(78, 26, 'UV island', { anchor: 'middle', size: 14, weight: 700 }));
piece(id);
parts.push(line(TX - HW, Y1, TX, TY, { stroke: SEAM, width: 3, strokeLinecap: 'round' }));
parts.push(line(TX + HW, Y1, TX, TY, { stroke: SEAM, width: 3, strokeLinecap: 'round' }));
parts.push(text(78, 164, 'dart: open wedge', { anchor: 'middle', size: 13, fill: P.grey }));

parts.push(line(160, 14, 160, 176, { stroke: P.greyLight, width: 1 }));

// ---- right: the dart sewn
parts.push(text(240, 26, 'dart sewn', { anchor: 'middle', size: 14, weight: 700 }));
piece(sew);
parts.push(polyline(seg([TX - HW, Y1], [TX, TY]).map(sew), SEAM, 3, ' stroke-linecap="round"'));
parts.push(text(240, 164, 'stripes meet at an angle', { anchor: 'middle', size: 13, fill: P.grey }));

parts.push(text(W / 2, 194, 'the red legs: 2 edges in UV, 1 seam in 3D', { anchor: 'middle', size: 13, fill: SEAM }));

process.stdout.write(svgDocument({
  height: 206,
  title: 'A striped pattern piece with a dart. Left: in the UV layout the dart is an open wedge cut into the island, ' +
    'with two red legs. Right: with the dart sewn, the two legs become one seam line, and the stripes on either side ' +
    'meet it at an angle, forming chevrons.',
  body: parts.join('\n'),
}));
