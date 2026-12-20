// Card 1458: UV coordinates are a 2D point (u, v) at each vertex (or corner), saying which point of the texture
// image is painted there; inside each triangle they are interpolated. Left: a triangle a, b, c of a 3D mesh
// showing its patch of the texture. Right: the texture image in the unit square, with the triangle's UV points;
// dashed lines join each corner to its UV point. The patch is mapped by the affine map sending the UV triangle onto
// the 3D triangle, which is what barycentric interpolation of the UVs gives.
import { line, palette, svgDocument, text } from '../lib/svg.mjs';
import { tex } from '../lib/tex.mjs';

const P = palette;
const W = 320;
const X0 = 186, Y0 = 46, S = 120; // texture square

// UV points (drawing coordinates in the texture square) and the 3D triangle
const UV = { a: [X0 + 22, Y0 + 104], b: [X0 + 108, Y0 + 92], c: [X0 + 70, Y0 + 18] };
const M3 = { a: [22, 150], b: [130, 168], c: [70, 62] };

// the texture, drawn in UV drawing coordinates
const texture = () => `<g clip-path="url(#sq)">` + [
  `<rect x="${X0}" y="${Y0}" width="${S}" height="${S}" fill="${P.primaryLight}"/>`,
  `<path d="M${X0} ${Y0 + 90} Q${X0 + 45} ${Y0 + 55} ${X0 + 90} ${Y0 + 82} T${X0 + S} ${Y0 + 76} V${Y0 + S} H${X0} Z" fill="${P.series[2]}" fill-opacity="0.75"/>`,
  `<circle cx="${X0 + 76}" cy="${Y0 + 40}" r="15" fill="${P.series[1]}"/>`,
  ...[1, 2, 3].map((k) => `<line x1="${X0 + (k * S) / 4}" y1="${Y0}" x2="${X0 + (k * S) / 4}" y2="${Y0 + S}" stroke="${P.white}" stroke-width="1" stroke-opacity="0.7"/>`),
  ...[1, 2, 3].map((k) => `<line x1="${X0}" y1="${Y0 + (k * S) / 4}" x2="${X0 + S}" y2="${Y0 + (k * S) / 4}" stroke="${P.white}" stroke-width="1" stroke-opacity="0.7"/>`),
].join('') + '</g>';

// affine map UV → 3D: L = [f1 f2][e1 e2]^-1, t = A - L ua
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const [e1, e2] = [sub(UV.b, UV.a), sub(UV.c, UV.a)];
const [f1, f2] = [sub(M3.b, M3.a), sub(M3.c, M3.a)];
const det = e1[0] * e2[1] - e2[0] * e1[1];
const inv = [[e2[1] / det, -e2[0] / det], [-e1[1] / det, e1[0] / det]]; // rows of [e1 e2]^-1
const La = f1[0] * inv[0][0] + f2[0] * inv[1][0], Lc = f1[0] * inv[0][1] + f2[0] * inv[1][1];
const Lb = f1[1] * inv[0][0] + f2[1] * inv[1][0], Ld = f1[1] * inv[0][1] + f2[1] * inv[1][1];
const te = M3.a[0] - (La * UV.a[0] + Lc * UV.a[1]), tf = M3.a[1] - (Lb * UV.a[0] + Ld * UV.a[1]);

const fmt = (p) => p.map((n) => n.toFixed(1)).join(',');
const tri = (T) => `${fmt(T.a)} ${fmt(T.b)} ${fmt(T.c)}`;
const parts = [`<clipPath id="sq"><rect x="${X0}" y="${Y0}" width="${S}" height="${S}"/></clipPath>`];

// ---- left: the mesh triangle, with neighbours in grey
parts.push(text(76, 24, 'mesh triangle', { anchor: 'middle', size: 14, weight: 700 }));
for (const q of [[M3.a, M3.c, [10, 80]], [M3.c, M3.b, [150, 96]], [M3.a, M3.b, [70, 190]]]) {
  parts.push(`<polygon points="${q.map(fmt).join(' ')}" fill="none" stroke="${P.greyLight}" stroke-width="1" stroke-linejoin="round"/>`);
}
parts.push(`<clipPath id="t3"><polygon points="${tri(M3)}"/></clipPath>`);
parts.push(`<g clip-path="url(#t3)"><g transform="matrix(${[La, Lb, Lc, Ld, te, tf].map((n) => n.toFixed(4)).join(' ')})">${texture()}</g></g>`);
parts.push(`<polygon points="${tri(M3)}" fill="none" stroke="${P.text}" stroke-width="2" stroke-linejoin="round"/>`);

// ---- right: the texture with the UV points
parts.push(text(X0 + S / 2, 24, 'texture image', { anchor: 'middle', size: 14, weight: 700 }));
parts.push(texture());
parts.push(`<rect x="${X0}" y="${Y0}" width="${S}" height="${S}" fill="none" stroke="${P.grey}" stroke-width="1"/>`);
parts.push(`<polygon points="${tri(UV)}" fill="none" stroke="${P.text}" stroke-width="2" stroke-dasharray="5 3" stroke-linejoin="round"/>`);
parts.push(text(X0 - 4, Y0 + S + 15, '0', { anchor: 'end', size: 13, fill: P.grey }));
parts.push(text(X0 + S, Y0 + S + 15, '1', { anchor: 'middle', size: 13, fill: P.grey }));
parts.push(text(X0 - 5, Y0 + 5, '1', { anchor: 'end', size: 13, fill: P.grey }));
parts.push((await tex('u', { size: 15, color: P.grey })).place(X0 + S / 2, Y0 + S + 16, { anchor: 'middle' }));
parts.push((await tex('v', { size: 15, color: P.grey })).place(X0 - 10, Y0 + S / 2 + 4, { anchor: 'middle' }));

// connectors and corner labels
for (const k of ['a', 'b', 'c']) parts.push(line(...M3[k], ...UV[k], { stroke: P.grey, width: 1, strokeDasharray: '2 3' }));
const dot = ([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="${P.text}" stroke="${P.white}" stroke-width="1.5"/>`;
for (const k of ['a', 'b', 'c']) parts.push(dot(M3[k]), dot(UV[k]));
const lab = async (s, [x, y], dx, dy) => (await tex(s, { size: 15 })).place(x + dx, y + dy, { anchor: 'middle' });
parts.push(await lab('a', M3.a, -9, 4), await lab('b', M3.b, 2, 18), await lab('c', M3.c, -2, -9));
parts.push(await lab('a', UV.a, -8, 14), await lab('b', UV.b, 9, 14), await lab('c', UV.c, -10, -4));

parts.push(text(W / 2, 214, 'each corner stores a point (u, v) of the texture;', { anchor: 'middle', size: 13, fill: P.grey }));
parts.push(text(W / 2, 232, 'inside the triangle, UVs are interpolated', { anchor: 'middle', size: 13, fill: P.grey }));

process.stdout.write(svgDocument({
  height: 244,
  title: 'A triangle a, b, c of a 3D mesh and a texture image (a sun over a hill) in the unit UV square. Each corner of ' +
    'the triangle is joined to the point (u, v) it stores in the texture; the triangle shows the patch of the image ' +
    'inside the UV triangle, mapped by interpolating the UVs.',
  body: parts.join('\n'),
}));
