// Card 427: a UV seam edge is an edge whose two adjacent triangles give its endpoints different texture
// coordinates. Left: two triangles sharing edge ab in 3D. Right: in the UV map they lie in two separate
// islands, so a and b each appear twice, at different UVs: ab is a seam edge.
import { line, palette, svgDocument, text } from '../lib/svg.mjs';
import { tex } from '../lib/tex.mjs';

const P = palette;
const W = 320;
const C1 = P.series[0];
const C2 = P.series[2];
const SEAM = P.series[1];

// 3D view (drawn flat)
const V = { a: [78, 176], b: [78, 66], c: [26, 121], d: [130, 121] };
const T1 = ['a', 'b', 'c'];
const T2 = ['b', 'a', 'd'];

// UV positions: each triangle placed in its own island (scaled, T2 also rotated)
const place = (tri, centre, scale, deg) => {
  const pts = tri.map((k) => V[k]);
  const g = [0, 1].map((i) => pts.reduce((s, p) => s + p[i], 0) / 3);
  const r = (deg * Math.PI) / 180;
  const out = {};
  tri.forEach((k, i) => {
    const dx = (pts[i][0] - g[0]) * scale, dy = (pts[i][1] - g[1]) * scale;
    out[k] = [centre[0] + dx * Math.cos(r) - dy * Math.sin(r), centre[1] + dx * Math.sin(r) + dy * Math.cos(r)];
  });
  return out;
};
const U1 = place(T1, [208, 124], 0.75, 0);
const U2 = place(T2, [280, 140], 0.75, -40);

const parts = [];
const tri = (pts, colour) => `<polygon points="${pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')}" fill="${colour}" fill-opacity="0.18" stroke="${colour}" stroke-width="1.5" stroke-linejoin="round"/>`;
const dot = ([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="${P.text}"/>`;
const label = async (s, [x, y], dx, dy, colour = P.text) => (await tex(s, { size: 15, color: colour })).place(x + dx, y + dy, { anchor: 'middle' });

// ---- left: 3D
parts.push(text(78, 24, '3D mesh', { anchor: 'middle', size: 14, weight: 700 }));
parts.push(tri(T1.map((k) => V[k]), C1));
parts.push(tri(T2.map((k) => V[k]), C2));
parts.push(line(...V.a, ...V.b, { stroke: SEAM, width: 3.5 }));
for (const k of 'abcd') parts.push(dot(V[k]));
parts.push(await label('a', V.a, 0, 18));
parts.push(await label('b', V.b, 0, -8));
parts.push(await label('c', V.c, -10, 5));
parts.push(await label('d', V.d, 10, 5));
parts.push(text(78, 212, 'one edge ab', { anchor: 'middle', size: 13, fill: P.grey }));

parts.push(line(160, 14, 160, 220, { stroke: P.greyLight, width: 1 }));

// ---- right: UV map
parts.push(text(241, 24, 'UV map', { anchor: 'middle', size: 14, weight: 700 }));
parts.push(`<rect x="172" y="44" width="138" height="152" fill="none" stroke="${P.grey}" stroke-width="1"/>`);
parts.push(tri(T1.map((k) => U1[k]), C1));
parts.push(tri(T2.map((k) => U2[k]), C2));
parts.push(line(...U1.a, ...U1.b, { stroke: SEAM, width: 3.5 }));
parts.push(line(...U2.a, ...U2.b, { stroke: SEAM, width: 3.5 }));
for (const U of [U1, U2]) for (const k of ['a', 'b']) parts.push(dot(U[k]));
parts.push(await label('a', U1.a, -10, 10));
parts.push(await label('b', U1.b, -10, -2));
parts.push(await label('a', U2.a, 10, 12));
parts.push(await label('b', U2.b, -6, -8));
parts.push(text(241, 212, 'ab twice, at different UVs', { anchor: 'middle', size: 13, fill: P.grey }));

parts.push(text(W / 2, 242, 'ab is a seam edge', { anchor: 'middle', size: 14, weight: 700, fill: SEAM }));

process.stdout.write(svgDocument({
  height: 254,
  title: 'Two triangles share edge ab in 3D, but in the UV map they lie in separate islands, so the endpoints a and b ' +
    'appear twice with different texture coordinates: ab is a UV seam edge.',
  body: parts.join('\n'),
}));
