// Card 414: in a half-edge mesh, the next outgoing half-edge of vertex v after h is next(twin(h)).
// A fan of six triangles around v, all oriented counterclockwise as seen. h goes from v to w in its face;
// twin(h) goes from w back to v in the adjacent face; the next half-edge in that face starts at v: it is
// another outgoing half-edge of v, one face further around. Repeating it walks the whole 1-ring.
import { arrowMarker, line, palette, svgDocument, text } from '../lib/svg.mjs';
import { tex } from '../lib/tex.mjs';

const P = palette;
const W = 320;
const C = [160, 128];
const RAD = 96;
const CH = P.series[0]; // h
const CT = P.series[1]; // twin(h)
const CN = P.series[2]; // next(twin(h))

// neighbours, counterclockwise as seen (screen y points down)
const nb = Array.from({ length: 6 }, (_, k) => {
  const a = (k * 60 * Math.PI) / 180;
  return [C[0] + RAD * Math.cos(a), C[1] - RAD * Math.sin(a)];
});

const parts = [`<defs>${arrowMarker('ah', CH, 6)}${arrowMarker('at', CT, 6)}${arrowMarker('an', CN, 6)}${arrowMarker('ag', P.greyLight, 6)}</defs>`];

// faces (v, n_k, n_{k+1}); the face of h is k = 0, the face of twin(h) is k = 5 (v, n5, n0)
const faceFill = { 0: P.primaryLight, 5: '#fde3c8' };
for (let k = 0; k < 6; k++) {
  const a = nb[k], b = nb[(k + 1) % 6];
  parts.push(`<polygon points="${[C, a, b].map((p) => p.join(',')).join(' ')}" fill="${faceFill[k] ?? '#f4f6f9'}" stroke="${P.grey}" stroke-width="1.2" stroke-linejoin="round"/>`);
}

/** Half-edge a -> b drawn inside the face with centroid g: shifted toward g and shortened. */
function halfEdge(a, b, g, colour, marker, { shift = 10, width = 2.4 } = {}) {
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const dx = g[0] - mid[0], dy = g[1] - mid[1], l = Math.hypot(dx, dy);
  const s = [(dx / l) * shift, (dy / l) * shift];
  const t0 = 0.2, t1 = 0.8;
  const p = [a[0] + (b[0] - a[0]) * t0 + s[0], a[1] + (b[1] - a[1]) * t0 + s[1]];
  const q = [a[0] + (b[0] - a[0]) * t1 + s[0], a[1] + (b[1] - a[1]) * t1 + s[1]];
  return line(...p, ...q, { stroke: colour, width, markerEnd: `url(#${marker})` });
}
const centroid = (k) => {
  const a = nb[k], b = nb[(k + 1) % 6];
  return [(C[0] + a[0] + b[0]) / 3, (C[1] + a[1] + b[1]) / 3];
};

// the other outgoing half-edges of v, faint, visited by repeating the step
for (let k = 1; k <= 4; k++) parts.push(halfEdge(C, nb[k], centroid(k), P.greyLight, 'ag', { width: 1.6 }));

// h: v -> n0 in face 0; twin(h): n0 -> v in face 5; next(twin(h)): v -> n5 in face 5
parts.push(halfEdge(C, nb[0], centroid(0), CH, 'ah'));
parts.push(halfEdge(nb[0], C, centroid(5), CT, 'at'));
parts.push(halfEdge(C, nb[5], centroid(5), CN, 'an'));

// vertices
for (const p of nb) parts.push(`<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${P.text}"/>`);
parts.push(`<circle cx="${C[0]}" cy="${C[1]}" r="5" fill="${P.text}"/>`);
parts.push((await tex('v', { size: 16, color: P.text })).place(C[0] - 10, C[1] + 5, { anchor: 'end' }));
parts.push((await tex('w', { size: 16, color: P.text })).place(nb[0][0] + 8, nb[0][1] + 5, { anchor: 'start' }));

// labels
parts.push((await tex('h', { size: 16, color: CH })).place(C[0] + 52, C[1] - 18, { anchor: 'middle' }));
parts.push((await tex('\\mathrm{twin}(h)', { size: 15, color: CT })).place(C[0] + 82, C[1] + 28, { anchor: 'middle' }));
parts.push((await tex('\\mathrm{next}(\\mathrm{twin}(h))', { size: 15, color: CN })).place(C[0] + 20, C[1] + 104, { anchor: 'start' }));

parts.push(text(W / 2, 252, 'repeat to visit every outgoing half-edge of v', { anchor: 'middle', size: 13, fill: P.grey }));

process.stdout.write(svgDocument({
  height: 264,
  title: 'A fan of six triangles around vertex v: the half-edge h goes from v to w; its twin goes from w back to v in the ' +
    'adjacent face, and the next half-edge in that face, next(twin(h)), starts at v: the next outgoing half-edge of v, ' +
    'one face further around; repeating visits the whole 1-ring.',
  body: parts.join('\n'),
}));
