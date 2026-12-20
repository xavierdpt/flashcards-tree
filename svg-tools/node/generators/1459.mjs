// Card 1459: the UV layout of a mesh is the mesh drawn at its UV coordinates: a set of flat islands in the
// unit texture square. Left: a cube (each face two triangles), faces F, R, T visible. Right: its UV layout,
// three islands (the strip of the four side faces L F R B, the top T, the bottom D), faces in matching
// colours and letters.
import { line, palette, svgDocument, text } from '../lib/svg.mjs';
import { tex } from '../lib/tex.mjs';

const P = palette;
const W = 320;
const COL = { F: P.series[0], R: P.series[1], T: P.series[2], L: P.greyLight, B: P.greyLight, D: P.greyLight };

const parts = [];
const pts = (ps) => ps.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

// A quad face (corners in order) drawn as two triangles, with its letter at the centre.
const face = (k, q, { stroke = 1.5 } = {}) => {
  const c = COL[k];
  const dark = c === P.greyLight ? P.grey : c;
  parts.push(`<polygon points="${pts(q)}" fill="${c}" fill-opacity="${c === P.greyLight ? 0.25 : 0.22}" stroke="${dark}" stroke-width="${stroke}" stroke-linejoin="round"/>`);
  parts.push(line(...q[0], ...q[2], { stroke: dark, width: 1, strokeOpacity: 0.7 }));
  const m = [0, 1].map((i) => q.reduce((s, p) => s + p[i], 0) / 4);
  parts.push(text(m[0], m[1] + 5, k, { anchor: 'middle', size: 14, weight: 700, fill: c === P.greyLight ? P.grey : P.text, stroke: P.white, strokeWidth: 4, paintOrder: 'stroke', strokeLinejoin: 'round' }));
};

// ---- left: the cube in isometric view
parts.push(text(78, 24, '3D mesh', { anchor: 'middle', size: 14, weight: 700 }));
const P0 = [78, 176];
const Lv = [-45, -26], Rv = [45, -26], Uv = [0, -52];
const Pu = add(P0, Uv);
face('F', [P0, add(P0, Lv), add(Pu, Lv), Pu]);
face('R', [P0, add(P0, Rv), add(Pu, Rv), Pu]);
face('T', [Pu, add(Pu, Lv), add(add(Pu, Lv), Rv), add(Pu, Rv)]);
parts.push(text(78, 212, 'each face: 2 triangles', { anchor: 'middle', size: 13, fill: P.grey }));

parts.push(line(160, 14, 160, 220, { stroke: P.greyLight, width: 1 }));

// ---- right: the UV layout in the unit square
parts.push(text(241, 24, 'UV layout', { anchor: 'middle', size: 14, weight: 700 }));
const X0 = 176, Y0 = 46, S = 130; // unit square: u from X0 to X0+S, v from Y0+S (0) up to Y0 (1)
parts.push(`<rect x="${X0}" y="${Y0}" width="${S}" height="${S}" fill="none" stroke="${P.grey}" stroke-width="1"/>`);
const f = 28;
const sq = (x, y) => [[x, y + f], [x + f, y + f], [x + f, y], [x, y]];
// island 1: the four side faces in a strip, in order around the cube
const sx = X0 + (S - 4 * f) / 2, sy = Y0 + 16;
['L', 'F', 'R', 'B'].forEach((k, i) => face(k, sq(sx + i * f, sy)));
parts.push(`<rect x="${sx}" y="${sy}" width="${4 * f}" height="${f}" fill="none" stroke="${P.text}" stroke-width="2"/>`);
// islands 2 and 3: top and bottom
const iy = Y0 + 78;
for (const [k, x] of [['T', X0 + 26], ['D', X0 + S - 26 - f]]) {
  face(k, sq(x, iy));
  parts.push(`<rect x="${x}" y="${iy}" width="${f}" height="${f}" fill="none" stroke="${P.text}" stroke-width="2"/>`);
}
// axes labels
parts.push(text(X0 - 4, Y0 + S + 15, '0', { anchor: 'end', size: 13, fill: P.grey }));
parts.push(text(X0 + S, Y0 + S + 15, '1', { anchor: 'middle', size: 13, fill: P.grey }));
parts.push(text(X0 - 5, Y0 + 5, '1', { anchor: 'end', size: 13, fill: P.grey }));
parts.push((await tex('u', { size: 15, color: P.grey })).place(X0 + S / 2, Y0 + S + 16, { anchor: 'middle' }));
parts.push((await tex('v', { size: 15, color: P.grey })).place(X0 - 10, Y0 + S / 2 + 4, { anchor: 'middle' }));
parts.push(text(241, 212, '6 faces in 3 islands', { anchor: 'middle', size: 13, fill: P.grey }));

parts.push(text(W / 2, 240, 'F front · R right · T top · L left · B back · D bottom', { anchor: 'middle', size: 13, fill: P.grey }));

process.stdout.write(svgDocument({
  height: 252,
  title: 'A cube whose faces are each made of two triangles, and its UV layout: the same faces drawn flat at their UV ' +
    'coordinates in the unit texture square, as three islands: a strip of the four side faces (left, front, right, back), ' +
    'the top face and the bottom face. Matching faces have the same colour and letter.',
  body: parts.join('\n'),
}));
