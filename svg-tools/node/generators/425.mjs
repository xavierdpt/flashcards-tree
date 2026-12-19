// Card 425: two adjacent triangles are consistently oriented when they traverse their shared edge in
// opposite directions, as (a, b, c) and (b, a, d) do for edge ab; then their normals (right-hand
// rule) point to the same side. Left: (a, b, c) and (b, a, d), both counterclockwise on screen, both
// normals toward the viewer. Right: (a, b, c) and (a, b, d), which run through ab in the same
// direction: the second triangle is clockwise and its normal points away.
import { arrowMarker, line, palette, svgDocument, text } from '../lib/svg.mjs';

const P = palette;
const C1 = P.series[0]; // first triangle
const C2 = P.series[1]; // second triangle

const parts = [`<defs>${arrowMarker('h1', C1, 6)}${arrowMarker('h2', C2, 6)}</defs>`];

/** Vertices of one panel: shared edge ab vertical, c on the left, d on the right. */
const verts = (cx) => ({ a: [cx, 172], b: [cx, 58], c: [cx - 52, 115], d: [cx + 52, 115] });

/** A triangle given by its vertex order, drawn as three directed edges inset toward its centroid. */
function triangle(V, order, colour, marker) {
  const pts = order.map((k) => V[k]);
  const g = [0, 1].map((i) => pts.reduce((s, p) => s + p[i], 0) / 3);
  const inset = pts.map((p) => [g[0] + (p[0] - g[0]) * 0.8, g[1] + (p[1] - g[1]) * 0.8]);
  const out = [`<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="${colour}" fill-opacity="0.12" stroke="${P.greyLight}" stroke-width="1"/>`];
  for (let i = 0; i < 3; i++) {
    const p = inset[i], q = inset[(i + 1) % 3];
    // shorten each edge at both ends so the arrow heads stay clear of the corners
    const t0 = 0.14, t1 = 0.86;
    out.push(line(p[0] + (q[0] - p[0]) * t0, p[1] + (q[1] - p[1]) * t0, p[0] + (q[0] - p[0]) * t1, p[1] + (q[1] - p[1]) * t1,
      { stroke: colour, width: 2, markerEnd: `url(#${marker})` }));
  }
  // signed area on screen (y down): negative = counterclockwise as seen = normal toward the viewer
  const [p0, p1, p2] = pts;
  const area = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1]);
  out.push(normalSymbol(g[0], g[1] + 2, area < 0, colour));
  return out.join('\n');
}

/** ⊙ (normal toward the viewer) or ⊗ (away). */
function normalSymbol(x, y, toward, colour) {
  const r = 7;
  let s = `<circle cx="${x}" cy="${y}" r="${r}" fill="${P.white}" stroke="${colour}" stroke-width="1.8"/>`;
  if (toward) s += `<circle cx="${x}" cy="${y}" r="2.4" fill="${colour}"/>`;
  else {
    const d = r * 0.7;
    s += line(x - d, y - d, x + d, y + d, { stroke: colour, width: 1.8 }) + line(x - d, y + d, x + d, y - d, { stroke: colour, width: 1.8 });
  }
  return s;
}

function vertexLabels(V) {
  const off = { a: [0, 17], b: [0, -7], c: [-10, 5], d: [10, 5] };
  const anchor = { a: 'middle', b: 'middle', c: 'end', d: 'start' };
  return Object.entries(V).map(([k, [x, y]]) =>
    `<circle cx="${x}" cy="${y}" r="2.5" fill="${P.text}"/>` +
    text(x + off[k][0], y + off[k][1], k, { anchor: anchor[k], size: 15, italic: true, weight: 600 })).join('\n');
}

// ---- left: consistent
{
  const V = verts(80);
  parts.push(text(80, 22, 'consistent', { anchor: 'middle', size: 15, weight: 700, fill: P.primaryDark }));
  parts.push(triangle(V, ['a', 'b', 'c'], C1, 'h1'));
  parts.push(triangle(V, ['b', 'a', 'd'], C2, 'h2'));
  parts.push(vertexLabels(V));
  parts.push(text(80, 214, '(a, b, c)  (b, a, d)', { anchor: 'middle', size: 14 }));
  parts.push(text(80, 233, 'normals agree', { anchor: 'middle', size: 13, fill: P.grey }));
}

parts.push(line(160, 36, 160, 238, { stroke: P.greyLight, width: 1 }));

// ---- right: inconsistent
{
  const V = verts(240);
  parts.push(text(240, 22, 'inconsistent', { anchor: 'middle', size: 15, weight: 700 }));
  parts.push(triangle(V, ['a', 'b', 'c'], C1, 'h1'));
  parts.push(triangle(V, ['a', 'b', 'd'], C2, 'h2'));
  parts.push(vertexLabels(V));
  parts.push(text(240, 214, '(a, b, c)  (a, b, d)', { anchor: 'middle', size: 14 }));
  parts.push(text(240, 233, 'normals disagree', { anchor: 'middle', size: 13, fill: P.grey }));
}

// legend for the normal symbols
{
  const y = 262;
  parts.push(normalSymbol(64, y - 5, true, P.text));
  parts.push(text(76, y, 'normal toward you', { size: 13, fill: P.grey }));
  parts.push(normalSymbol(208, y - 5, false, P.text));
  parts.push(text(220, y, 'away', { size: 13, fill: P.grey }));
}

process.stdout.write(svgDocument({
  height: 276,
  title: 'Two triangles sharing edge ab. Consistent: (a, b, c) and (b, a, d) traverse ab in opposite directions, ' +
    'both wind counterclockwise and both normals point toward the viewer. Inconsistent: (a, b, c) and (a, b, d) ' +
    'traverse ab in the same direction, and the second normal points away.',
  desc: 'Each triangle\'s vertex order is drawn as arrows along its edges; a dotted circle marks a normal toward the viewer, a crossed circle one pointing away (right-hand rule).',
  body: parts.join('\n'),
}));
