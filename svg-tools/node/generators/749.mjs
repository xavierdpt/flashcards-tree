// Card 749: a flipped UV island is mirrored in texture space relative to the surface: its triangles' UV winding is
// opposite to their 3D winding (negative signed area), and text painted in the texture appears mirrored. Grid:
// columns correct / flipped; top row the UV triangle a, b, c over a texture with an upright "R" (arrows on the
// edges show the winding, with the sign of the signed area); bottom row the same triangle on the model, always
// wound the same way, showing R or a mirrored R.
import { palette, svgDocument, text } from '../lib/svg.mjs';
import { tex } from '../lib/tex.mjs';

const P = palette;
const W = 320;
const OK = P.series[2], BAD = P.series[3];

// reference triangle (screen coordinates, y down): a → b → c is counterclockwise as seen
const TRI = { a: [0, 60], b: [76, 60], c: [22, 0] };
const MIRROR = { a: [76, 60], b: [0, 60], c: [54, 0] }; // mirrored in u: clockwise

const parts = [];
const fmt = (p) => p.map((n) => n.toFixed(1)).join(',');
const halo = { stroke: P.white, strokeWidth: 4, paintOrder: 'stroke', strokeLinejoin: 'round' };

const triangle = async (tri, ox, oy, colour, mirroredR) => {
  const p = Object.fromEntries(Object.entries(tri).map(([k, [x, y]]) => [k, [ox + x, oy + y]]));
  parts.push(`<polygon points="${fmt(p.a)} ${fmt(p.b)} ${fmt(p.c)}" fill="${colour}" fill-opacity="0.15" stroke="${colour}" stroke-width="2" stroke-linejoin="round"/>`);
  // arrowheads at the edge midpoints, in the order a → b → c → a
  for (const [u, v] of [['a', 'b'], ['b', 'c'], ['c', 'a']]) {
    const [x1, y1] = p[u], [x2, y2] = p[v];
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, len = Math.hypot(x2 - x1, y2 - y1);
    const dx = (x2 - x1) / len, dy = (y2 - y1) / len, s = 6;
    parts.push(`<polygon points="${fmt([mx + dx * s, my + dy * s])} ${fmt([mx - dx * s - dy * s * 0.8, my - dy * s + dx * s * 0.8])} ${fmt([mx - dx * s + dy * s * 0.8, my - dy * s - dx * s * 0.8])}" fill="${colour}"/>`);
  }
  // the letter R at the centroid, mirrored when asked
  const g = [0, 1].map((i) => (p.a[i] + p.b[i] + p.c[i]) / 3);
  const tr = mirroredR ? ` transform="translate(${(2 * g[0]).toFixed(1)} 0) scale(-1 1)"` : '';
  parts.push(`<text x="${g[0].toFixed(1)}" y="${(g[1] + 8).toFixed(1)}" text-anchor="middle" font-size="22" font-weight="700" fill="${P.text}"${tr}>R</text>`);
  // vertex labels, pushed away from the centroid
  for (const k of ['a', 'b', 'c']) {
    const [x, y] = p[k], d = Math.hypot(x - g[0], y - g[1]);
    parts.push((await tex(k, { size: 15 })).place(x + ((x - g[0]) / d) * 11, y + ((y - g[1]) / d) * 11 + 5, { anchor: 'middle' }));
  }
};

const COL = [118, 246]; // column centres
const ox = (c) => c - 38;
parts.push(text(COL[0], 22, 'correct', { anchor: 'middle', size: 14, weight: 700, fill: OK }));
parts.push(text(COL[1], 22, 'flipped', { anchor: 'middle', size: 14, weight: 700, fill: BAD }));
parts.push(text(10, 78, 'UV', { size: 14, weight: 700 }));
parts.push(text(10, 196, 'model', { size: 14, weight: 700 }));
parts.push(`<line x1="56" y1="140" x2="${W - 8}" y2="140" stroke="${P.greyLight}" stroke-width="1"/>`);

// top row: UV triangles over an upright R
await triangle(TRI, ox(COL[0]), 42, OK, false);
await triangle(MIRROR, ox(COL[1]), 42, BAD, false);
parts.push(text(COL[0], 130, 'signed area > 0', { anchor: 'middle', size: 13, fill: P.grey }));
parts.push(text(COL[1], 130, 'signed area < 0', { anchor: 'middle', size: 13, fill: BAD }));

// bottom row: the same triangle on the model, wound the same way in both columns
await triangle(TRI, ox(COL[0]), 160, P.primary, false);
await triangle(TRI, ox(COL[1]), 160, P.primary, true);
parts.push(text(COL[0], 248, 'reads R', { anchor: 'middle', size: 13, fill: P.grey }));
parts.push(text(COL[1], 248, 'R mirrored', { anchor: 'middle', size: 13, weight: 700, fill: BAD, ...halo }));

process.stdout.write(svgDocument({
  height: 258,
  title: 'A triangle a, b, c over a texture with an upright letter R. Correct: in UV the triangle is wound a, b, c in ' +
    'the same direction as on the model, its signed area is positive, and the model reads R. Flipped: in UV it is ' +
    'wound the opposite way, its signed area is negative, and the model shows a mirrored R.',
  body: parts.join('\n'),
}));
