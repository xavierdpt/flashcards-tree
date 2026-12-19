// Card 419: CSR storage of a vertex–face adjacency table (offsets of size V+1, one flat array of
// face indices; the faces of v are at [offset[v], offset[v+1])). A strip of three triangles,
// its two arrays, and the range read for vertex 3.
import { arrowMarker, line, palette, svgDocument, text } from '../lib/svg.mjs';
import { tex } from '../lib/tex.mjs';

const W = 320;
const P = palette;

// mesh: 5 vertices, 3 faces
const V = [[70, 104], [110, 34], [160, 104], [210, 34], [250, 104]];
const F = [[0, 1, 2], [1, 3, 2], [2, 3, 4]];
const v = 3; // the vertex whose faces are looked up
const lists = V.map((_, i) => F.map((f, k) => (f.includes(i) ? k : -1)).filter((k) => k >= 0));
const offset = [0];
for (const l of lists) offset.push(offset.at(-1) + l.length);
const faces = lists.flat();

const parts = [`<defs>${arrowMarker('arrow', P.primaryDark, 7)}</defs>`];

// ---- mesh
F.forEach((f, k) => {
  const pts = f.map((i) => V[i].join(',')).join(' ');
  const mine = f.includes(v);
  parts.push(`<polygon points="${pts}" fill="${mine ? P.primaryLight : '#f4f6f9'}" stroke="${P.text}" stroke-width="1.5" stroke-linejoin="round"/>`);
  const cx = f.reduce((s, i) => s + V[i][0], 0) / 3;
  const cy = f.reduce((s, i) => s + V[i][1], 0) / 3;
  parts.push(text(cx, cy + 5, `f${k}`, { anchor: 'middle', size: 14, fill: mine ? P.primaryDark : P.grey, weight: mine ? 700 : 400 }));
});
V.forEach(([x, y], i) => {
  const mine = i === v;
  parts.push(`<circle cx="${x}" cy="${y}" r="10" fill="${mine ? P.primary : P.white}" stroke="${mine ? P.primaryDark : P.text}" stroke-width="1.5"/>`);
  parts.push(text(x, y + 4.5, String(i), { anchor: 'middle', size: 13, weight: 700, fill: mine ? P.white : P.text }));
});

// ---- arrays
const X0 = 66; // first cell
const C = 27; // cell width
const H = 26; // cell height
const cell = (x, y, value, { fill = P.white, color = P.text, bold = false } = {}) =>
  `<rect x="${x}" y="${y}" width="${C}" height="${H}" fill="${fill}" stroke="${P.grey}" stroke-width="1"/>` +
  text(x + C / 2, y + H / 2 + 5, String(value), { anchor: 'middle', size: 14, fill: color, weight: bold ? 700 : 400 });

// offset row
const yO = 160;
parts.push(text(8, yO + H / 2 + 5, 'offset', { size: 14, weight: 600 }));
offset.forEach((o, i) => {
  const hit = i === v || i === v + 1;
  parts.push(text(X0 + i * C + C / 2, yO - 6, String(i), { anchor: 'middle', size: 13, fill: P.grey }));
  parts.push(cell(X0 + i * C, yO, o, hit ? { fill: P.primaryLight, color: P.primaryDark, bold: true } : {}));
});

// face row: the list of each vertex is one segment, separated by thicker lines
const yF = 246;
parts.push(text(8, yF + H / 2 + 5, 'face', { size: 14, weight: 600 }));
faces.forEach((f, p) => {
  const hit = p >= offset[v] && p < offset[v + 1];
  parts.push(text(X0 + p * C + C / 2, yF - 6, String(p), { anchor: 'middle', size: 13, fill: P.grey }));
  parts.push(cell(X0 + p * C, yF, `f${f}`, hit ? { fill: P.primary, color: P.white, bold: true } : {}));
});
offset.forEach((o) => parts.push(line(X0 + o * C, yF - 3, X0 + o * C, yF + H + 3, { stroke: P.text, width: 2.5 })));
// which vertex each segment belongs to
lists.forEach((l, i) => {
  if (!l.length) return;
  const mid = X0 + (offset[i] + offset[i + 1]) / 2 * C;
  parts.push(text(mid, yF + H + 17, `v${i}`, { anchor: 'middle', size: 13, fill: i === v ? P.primaryDark : P.grey, weight: i === v ? 700 : 400 }));
});

// arrows: offset[v] and offset[v+1] point at the boundaries where the range starts and ends,
// marked by lines that rise between the position numbers
for (const i of [v, v + 1]) {
  const x1 = X0 + i * C + C / 2;
  const x2 = X0 + offset[i] * C;
  parts.push(line(x2, yF - 22, x2, yF, { stroke: P.primaryDark, width: 2.5 }));
  parts.push(`<path d="M${x1} ${yO + H + 2} C ${x1} ${yO + H + 22}, ${x2} ${yF - 50}, ${x2} ${yF - 25}" fill="none" stroke="${P.primaryDark}" stroke-width="1.8" marker-end="url(#arrow)"/>`);
}

// caption: the range of vertex v
const cap = await tex(`\\text{faces of } v=${v}\\text{:}\\quad [\\,\\mathrm{offset}[${v}],\\ \\mathrm{offset}[${v + 1}]\\,) = [${offset[v]}, ${offset[v + 1]})`, { size: 15, color: P.text });
parts.push(cap.place(W / 2, 316, { anchor: 'middle' }));

process.stdout.write(svgDocument({
  height: 332,
  title: `CSR vertex–face adjacency of a strip of three triangles: the offset array (size V+1 = ${offset.length}) ` +
    `and the flat face array; the faces of vertex ${v} (f1, f2) are at positions ${offset[v]} to ${offset[v + 1] - 1}, ` +
    `between offset[${v}] = ${offset[v]} and offset[${v + 1}] = ${offset[v + 1]}.`,
  body: parts.join('\n'),
}));
