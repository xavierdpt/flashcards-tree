// Card 1460: UV unwrapping cuts the surface along seams into pieces that can be opened flat, then flattens
// each piece into a UV island. Three steps on an open tube (8 strips of faces): 1. a seam is chosen along its
// length, 2. cut there, it opens into a half-pipe, 3. it lies flat as a rectangle, the island; the seam (red)
// becomes both side edges. The tube is developable, so the island keeps every length (same height, width =
// circumference).
import { arrowMarker, line, palette, svgDocument, text } from '../lib/svg.mjs';

const P = palette;
const W = 320;
const SEAM = P.series[3];
const N = 8; // strips around the tube
const TOP = 62, BOT = 132;
const CIRC = 100; // circumference = island width
const r1 = CIRC / (2 * Math.PI); // tube radius (about 16)
const r2 = CIRC / Math.PI; // half-pipe radius (about 32): same arc length

const parts = [`<defs>${arrowMarker('arrow', P.grey, 7)}</defs>`];
const pts = (ps) => ps.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
const poly = (ps, fill, stroke, { opacity = 1, width = 1.5 } = {}) =>
  `<polygon points="${pts(ps)}" fill="${fill}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;
const mesh = (x1, y1, x2, y2) => line(x1, y1, x2, y2, { stroke: P.primary, width: 1, strokeOpacity: 0.6 });
const seam = (x1, y1, x2, y2) => line(x1, y1, x2, y2, { stroke: SEAM, width: 3, strokeLinecap: 'round' });
const range = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);

// ---- 1. the tube, seam along the front
{
  const cx = 40, ry = 6;
  const front = (y) => range(24).map((s) => { const t = s * Math.PI; return [cx - r1 * Math.cos(t), y + ry * Math.sin(t)]; });
  const back = (y) => range(24).map((s) => { const t = s * Math.PI; return [cx - r1 * Math.cos(t), y - ry * Math.sin(t)]; });
  parts.push(poly([...back(TOP), ...front(TOP).reverse()], P.primary, P.primary, { opacity: 0.35 })); // inside, seen through the top
  parts.push(poly([...front(TOP), ...front(BOT).reverse()], P.primaryLight, P.primary)); // outer front
  for (let k = 1; k < N / 2; k++) {
    const t = (k * 2 * Math.PI) / N;
    const x = cx - r1 * Math.cos(t), dy = ry * Math.sin(t);
    parts.push((k === N / 4 ? seam : mesh)(x, TOP + dy, x, BOT + dy));
  }
  parts.push(text(cx, 42, '1. seam', { anchor: 'middle', size: 14, weight: 700 }));
}

parts.push(line(64, 97, 82, 97, { stroke: P.grey, width: 1.5, markerEnd: 'url(#arrow)' }));

// ---- 2. cut along the seam, opened into a half-pipe (the back half, seen from the front)
{
  const cx = 124, ry = 10;
  const back = (y) => range(N * 3).map((s) => { const t = s * Math.PI; return [cx - r2 * Math.cos(t), y - ry * Math.sin(t)]; });
  parts.push(poly([...back(TOP), ...back(BOT).reverse()], P.primaryLight, P.primary));
  for (let k = 1; k < N; k++) {
    const t = (k * Math.PI) / N;
    const x = cx - r2 * Math.cos(t), dy = -ry * Math.sin(t);
    parts.push(mesh(x, TOP + dy, x, BOT + dy));
  }
  parts.push(seam(cx - r2, TOP, cx - r2, BOT), seam(cx + r2, TOP, cx + r2, BOT));
  parts.push(text(cx, 42, '2. cut, open', { anchor: 'middle', size: 14, weight: 700 }));
}

parts.push(line(164, 97, 186, 97, { stroke: P.grey, width: 1.5, markerEnd: 'url(#arrow)' }));

// ---- 3. flat: the UV island, a rectangle of width = circumference
{
  const x0 = 200;
  parts.push(poly([[x0, TOP], [x0 + CIRC, TOP], [x0 + CIRC, BOT], [x0, BOT]], P.primaryLight, P.primary));
  for (let k = 1; k < N; k++) parts.push(mesh(x0 + (k * CIRC) / N, TOP, x0 + (k * CIRC) / N, BOT));
  parts.push(seam(x0, TOP, x0, BOT), seam(x0 + CIRC, TOP, x0 + CIRC, BOT));
  parts.push(text(x0 + CIRC / 2, 42, '3. flat island', { anchor: 'middle', size: 14, weight: 700 }));
}

parts.push(text(W / 2, 172, 'the red seam becomes both side edges', { anchor: 'middle', size: 13, fill: SEAM }));
parts.push(text(W / 2, 192, 'a tube flattens without stretching', { anchor: 'middle', size: 13, fill: P.grey }));

process.stdout.write(svgDocument({
  height: 206,
  title: 'UV unwrapping an open tube in three steps: a seam is chosen along its length, the tube is cut there and ' +
    'opens into a half-pipe, then it lies flat as a rectangle, its UV island. The seam becomes both side edges of the ' +
    'island, whose width is the tube\'s circumference: a tube flattens without stretching.',
  body: parts.join('\n'),
}));
