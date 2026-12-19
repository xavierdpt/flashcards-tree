// Card 466: with a uniform grid of cell size h >= d (the particle diameter), the particles within
// contact distance of a particle are all in the 3 x 3 x 3 block of cells around its cell. A 2D slice:
// the centres of the particles touching it lie within distance d of its centre (dashed circle), which
// with h >= d never leaves the 3 x 3 block around its cell, here reaching a diagonal neighbour.
import { line, palette, svgDocument, text } from '../lib/svg.mjs';
import { tex } from '../lib/tex.mjs';

const P = palette;
const W = 320;
const N = 5; // cells per side
const h = 44; // cell size, equal to the diameter here (the tightest allowed case)
const d = h;
const GX = 50; // grid origin
const GY = 36;

const parts = [];

// ---- grid, with the 3 x 3 block around the centre cell shaded
for (let i = 0; i < N; i++) {
  for (let j = 0; j < N; j++) {
    const inBlock = Math.abs(i - 2) <= 1 && Math.abs(j - 2) <= 1;
    parts.push(`<rect x="${GX + i * h}" y="${GY + j * h}" width="${h}" height="${h}" fill="${inBlock ? P.primaryLight : P.white}" stroke="${P.greyLight}" stroke-width="1"/>`);
  }
}
parts.push(`<rect x="${GX + h}" y="${GY + h}" width="${3 * h}" height="${3 * h}" fill="none" stroke="${P.primaryDark}" stroke-width="2"/>`);
parts.push(`<rect x="${GX + 2 * h}" y="${GY + 2 * h}" width="${h}" height="${h}" fill="none" stroke="${P.primaryDark}" stroke-width="2.5"/>`);

// ---- the particle, off-centre in its cell, and the circle of radius d where touching centres lie
const c = [GX + 2 * h + 0.8 * h, GY + 2 * h + 0.25 * h];
parts.push(`<circle cx="${c[0]}" cy="${c[1]}" r="${d}" fill="none" stroke="${P.primaryDark}" stroke-width="1.5" stroke-dasharray="5 4"/>`);
// a touching particle, its centre at distance d, in the diagonal neighbour cell
const a = (-35 * Math.PI) / 180;
const q = [c[0] + d * Math.cos(a), c[1] + d * Math.sin(a)];
parts.push(`<circle cx="${q[0]}" cy="${q[1]}" r="${d / 2}" fill="${P.greyLight}" fill-opacity="0.55" stroke="${P.grey}" stroke-width="1.5"/>`);
parts.push(`<circle cx="${c[0]}" cy="${c[1]}" r="${d / 2}" fill="${P.primary}" fill-opacity="0.45" stroke="${P.primaryDark}" stroke-width="1.5"/>`);
parts.push(line(c[0], c[1], q[0], q[1], { stroke: P.text, width: 1.5 }));
for (const [x, y] of [c, q]) parts.push(`<circle cx="${x}" cy="${y}" r="2.5" fill="${P.text}"/>`);
{
  const m = [(c[0] + q[0]) / 2, (c[1] + q[1]) / 2];
  parts.push(text(m[0] + 7, m[1] + 17, 'd', { anchor: 'middle', size: 15, italic: true, weight: 700 }));
}

// ---- cell size, above the top row
{
  const y = GY - 10;
  const x1 = GX + 2 * h, x2 = GX + 3 * h;
  parts.push(line(x1, y, x2, y, { stroke: P.grey, width: 1 }));
  parts.push(line(x1, y - 4, x1, y + 4, { stroke: P.grey, width: 1 }));
  parts.push(line(x2, y - 4, x2, y + 4, { stroke: P.grey, width: 1 }));
  parts.push(text((x1 + x2) / 2, y - 5, 'h', { anchor: 'middle', size: 15, italic: true, weight: 700, fill: P.grey }));
}

// ---- captions
const cond = await tex('h \\ge d', { size: 15, color: P.text });
parts.push(cond.place(GX + N * h + 8, GY + 2.5 * h + 5, { anchor: 'start' }));
parts.push(text(W / 2, GY + N * h + 22, '2D slice: 3 × 3 cells around the particle\'s cell', { anchor: 'middle', size: 14, fill: P.grey }));
parts.push(text(W / 2, GY + N * h + 41, 'in 3D: 3 × 3 × 3 = 27 cells', { anchor: 'middle', size: 14, weight: 700, fill: P.primaryDark }));

process.stdout.write(svgDocument({
  height: GY + N * h + 54,
  title: 'A 2D slice of a uniform grid with cell size h at least the particle diameter d: the centres of the particles ' +
    'touching a given particle lie within distance d of its centre, a circle that stays inside the 3 × 3 block of cells ' +
    'around its cell, here reaching a diagonal neighbour; in 3D the block is 3 × 3 × 3 = 27 cells.',
  body: parts.join('\n'),
}));
