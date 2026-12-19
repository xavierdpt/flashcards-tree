// Card 434: metrication error of Dijkstra on a regular mesh. On a grid of equilateral triangles, a
// target at distance 1 and 30° from the two neighbouring edge directions is reached along the edges by
// going 1/√3 along one direction and 1/√3 along the other: length 2/√3 ≈ 1.155. Halving the edge length
// gives a finer zigzag of the same length, so the error does not shrink with refinement.
import { line, palette, svgDocument, text } from '../lib/svg.mjs';
import { tex } from '../lib/tex.mjs';

const P = palette;
const W = 320;
const D = 220; // distance 1 in units
const a = D / (2 * Math.sqrt(3)); // edge length of the finer grid (the coarse one is 2a)
const e1 = [a, 0];
const e2 = [a / 2, -a * Math.sqrt(3) / 2];
const S = [40, 184];
const pt = (i, j) => [S[0] + i * e1[0] + j * e2[0], S[1] + i * e1[1] + j * e2[1]];
const T = pt(2, 2);

const parts = [];
const clip = { x: 12, y: 18, w: W - 24, h: 190 };
parts.push(`<defs><clipPath id="area"><rect x="${clip.x}" y="${clip.y}" width="${clip.w}" height="${clip.h}"/></clipPath></defs>`);

// ---- the finer triangle grid (light), its three families of lines
{
  const g = [];
  const far = 12;
  for (let j = -far; j <= far; j++) {
    // lines along e1, along e2, and along e2 - e1, through the lattice points
    const [x0, y0] = pt(-far, j);
    const [x1, y1] = pt(far, j);
    g.push(line(x0, y0, x1, y1, { stroke: P.greyLight, width: 1 }));
    const [u0, v0] = pt(j, -far);
    const [u1, v1] = pt(j, far);
    g.push(line(u0, v0, u1, v1, { stroke: P.greyLight, width: 1 }));
    const [p0, q0] = pt(j + far, -far);
    const [p1, q1] = pt(j - far, far);
    g.push(line(p0, q0, p1, q1, { stroke: P.greyLight, width: 1 }));
  }
  parts.push(`<g clip-path="url(#area)">${g.join('')}</g>`);
}

// ---- the paths
const poly = (pts, colour, width) => `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linejoin="round"/>`;
const coarse = [S, pt(2, 0), T];
const fine = [S, pt(1, 0), pt(1, 1), pt(2, 1), T];
parts.push(poly(coarse, P.series[1], 8)); // wide, under the fine path where they share edges
parts.push(poly(fine, P.primary, 3));
parts.push(line(...S, ...T, { stroke: P.text, width: 2, strokeDasharray: '6 4' }));

for (const p of [S, T]) parts.push(`<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="${P.text}"/>`);
parts.push(text(S[0] - 4, S[1] + 20, 'source', { anchor: 'middle', size: 13, weight: 700 }));
parts.push(text(T[0] + 2, T[1] - 12, 'target', { anchor: 'middle', size: 13, weight: 700 }));

// labels next to each path
parts.push(text(pt(2, 0)[0] + 6, pt(2, 0)[1] + 20, 'coarse mesh', { anchor: 'middle', size: 13, weight: 700, fill: P.series[1] }));
parts.push(text(pt(2, 1)[0] + 14, pt(2, 1)[1] + 5, 'finer mesh', { anchor: 'start', size: 13, weight: 700, fill: P.primaryDark }));
parts.push(text(pt(1, 1)[0] - 18, pt(1, 1)[1] - 16, 'geodesic', { anchor: 'end', size: 13, weight: 700 }));

// ---- lengths
const l1 = await tex('\\text{geodesic: } 1 \\qquad \\text{both edge paths: } \\tfrac{2}{\\sqrt{3}} \\approx 1.155', { size: 14, color: P.text });
parts.push(l1.place(W / 2, 236, { anchor: 'middle' }));
parts.push(text(W / 2, 256, 'refining keeps the zigzag: the error stays 15.5%', { anchor: 'middle', size: 13, fill: P.grey }));

process.stdout.write(svgDocument({
  height: 268,
  title: 'A grid of equilateral triangles with a source and a target at distance 1, at 30° from the edge directions: ' +
    'the straight geodesic has length 1, while the shortest edge path on the coarse mesh and the finer zigzag on the ' +
    'refined mesh both have length 2/√3 ≈ 1.155, so refining does not reduce the error.',
  body: parts.join('\n'),
}));
