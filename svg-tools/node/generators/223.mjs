// Card 223: multi-colour Gauss-Seidel. The constraint graph of a small grid of particles (one distance
// constraint per edge) is coloured so that constraints of one colour share no vertex. Top: the whole
// colouring, each constraint numbered with its colour. Bottom: the colours are processed one after
// another; within a pass, every constraint is solved in parallel.
import { arrowMarker, line, palette, svgDocument, text } from '../lib/svg.mjs';

const P = palette;
const W = 320;
const NX = 4; // vertices per row
const NY = 3; // rows
const COLOURS = [P.series[0], P.series[1], P.series[2], P.series[4]];

// edges with their colour: horizontal edges alternate colours 0/1 along a row, vertical ones 2/3 down a column
const edges = [];
for (let j = 0; j < NY; j++) for (let i = 0; i < NX - 1; i++) edges.push({ a: [i, j], b: [i + 1, j], c: i % 2 });
for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX; i++) edges.push({ a: [i, j], b: [i, j + 1], c: 2 + (j % 2) });

const parts = [`<defs>${arrowMarker('arrow', P.grey, 6)}</defs>`];

/** A grid drawn at origin (x0, y0) with spacing s; `only` limits the coloured edges to one colour. */
function grid(x0, y0, s, { only = null, badges = false, width = 2.5, r = 4 } = {}) {
  const at = ([i, j]) => [x0 + i * s, y0 + j * s];
  const out = [];
  for (const e of edges) {
    const [x1, y1] = at(e.a), [x2, y2] = at(e.b);
    const on = only === null || e.c === only;
    out.push(line(x1, y1, x2, y2, on ? { stroke: COLOURS[e.c], width } : { stroke: P.greyLight, width: 1 }));
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const [x, y] = at([i, j]);
    out.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${P.text}"/>`);
  }
  if (badges) {
    for (const e of edges) {
      const [x1, y1] = at(e.a), [x2, y2] = at(e.b);
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      out.push(`<circle cx="${mx}" cy="${my}" r="9.5" fill="${P.white}" stroke="${COLOURS[e.c]}" stroke-width="2"/>`);
      out.push(text(mx, my + 4.5, String(e.c + 1), { anchor: 'middle', size: 13, weight: 700, fill: COLOURS[e.c] }));
    }
  }
  return out.join('\n');
}

// ---- top: the whole colouring
const S = 54;
const gx = (W - (NX - 1) * S) / 2;
parts.push(text(W / 2, 20, 'constraint graph, 4 colours', { anchor: 'middle', size: 14, weight: 700 }));
parts.push(grid(gx, 40, S, { badges: true }));

// ---- bottom: one pass per colour
const s = 18;
const pw = (NX - 1) * s; // panel width
const gap = (W - 16 - 4 * pw) / 3;
const yb = 212;
parts.push(text(W / 2, yb - 22, 'passes, one colour after another', { anchor: 'middle', size: 14, weight: 700 }));
for (let k = 0; k < 4; k++) {
  const x0 = 8 + k * (pw + gap);
  parts.push(grid(x0, yb, s, { only: k, width: 3, r: 2.5 }));
  parts.push(text(x0 + pw / 2, yb + (NY - 1) * s + 20, `pass ${k + 1}`, { anchor: 'middle', size: 13, weight: 700, fill: COLOURS[k] }));
  if (k < 3) parts.push(line(x0 + pw + 6, yb + s, x0 + pw + gap - 6, yb + s, { stroke: P.grey, width: 1.5, markerEnd: 'url(#arrow)' }));
}
parts.push(text(W / 2, yb + (NY - 1) * s + 44, 'no shared vertex: each pass fully parallel', { anchor: 'middle', size: 13, fill: P.grey }));

process.stdout.write(svgDocument({
  height: yb + (NY - 1) * s + 56,
  title: 'A grid of particles whose distance constraints are coloured with four colours so that constraints of one colour ' +
    'share no vertex; the solver processes the colours one after another, solving all constraints of a colour in parallel.',
  desc: 'Top: every constraint (edge) is labelled with its colour number 1 to 4. Bottom: four small copies of the grid, ' +
    'pass 1 to pass 4, each showing only the constraints of that colour.',
  body: parts.join('\n'),
}));
