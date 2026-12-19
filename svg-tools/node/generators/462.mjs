// Card 462: stackless BVH traversal with escape indices. A 7-node tree numbered in depth-first order.
// On a hit at an internal node the thread goes to the left child (blue); on a miss, or after a leaf,
// it jumps to the node's escape index (orange, dashed): its right sibling for a left child, the right
// sibling of the nearest ancestor that is a left child for a right child, or "end" on the rightmost path.
import { arrowMarker, line, palette, svgDocument, text } from '../lib/svg.mjs';

const P = palette;
const W = 320;
const ESC = P.series[1];
const R = 15;

// nodes in depth-first order: [x, y]
const N = [[150, 40], [80, 110], [40, 180], [120, 180], [220, 110], [180, 180], [260, 180]];
const left = { 0: 1, 1: 2, 4: 5 };
const right = { 0: 4, 1: 3, 4: 6 };
const END = [292, 40];

// escape index of every node, computed from the tree
const parent = {};
for (const [p, c] of [...Object.entries(left), ...Object.entries(right)]) parent[c] = Number(p);
const isLeft = (n) => parent[n] !== undefined && left[parent[n]] === n;
const escape = N.map((_, n) => {
  let m = n;
  while (m !== 0 && !isLeft(m)) m = parent[m];
  return m === 0 ? 'end' : right[parent[m]];
});

const parts = [`<defs>${arrowMarker('hit', P.primaryDark, 7)}${arrowMarker('esc', ESC, 7)}</defs>`];

/** Point on the circle of node a, toward point t. */
const rim = (a, t, r = R) => {
  const dx = t[0] - a[0], dy = t[1] - a[1], l = Math.hypot(dx, dy);
  return [a[0] + (dx / l) * r, a[1] + (dy / l) * r];
};

// tree edges: to the left child in blue (followed on a hit), to the right child in grey (structure only)
for (const [p, c] of Object.entries(left)) {
  const a = rim(N[p], N[c]), b = rim(N[c], N[p], R + 3);
  parts.push(line(...a, ...b, { stroke: P.primaryDark, width: 2.2, markerEnd: 'url(#hit)' }));
}
for (const [p, c] of Object.entries(right)) {
  const a = rim(N[p], N[c]), b = rim(N[c], N[p]);
  parts.push(line(...a, ...b, { stroke: P.greyLight, width: 1.5 }));
}

// escape links, as dashed curves through a control point
const controls = { 1: [150, 82], 2: [80, 222], 3: [168, 128], 5: [220, 222] };
escape.forEach((e, n) => {
  if (n === 0) return; // the root's escape is "end": nothing to draw, traversal starts there
  const target = e === 'end' ? END : N[e];
  const c = controls[n] ?? [(N[n][0] + target[0]) / 2, (N[n][1] + target[1]) / 2];
  const a = rim(N[n], c);
  const b = e === 'end' ? rim(target, c, 13) : rim(target, c, R + 3);
  parts.push(`<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)} Q ${c[0]} ${c[1]} ${b[0].toFixed(1)} ${b[1].toFixed(1)}" fill="none" stroke="${ESC}" stroke-width="2" stroke-dasharray="5 3" marker-end="url(#esc)"/>`);
});

// "end"
parts.push(`<rect x="${END[0] - 22}" y="${END[1] - 12}" width="44" height="24" rx="5" fill="${P.white}" stroke="${ESC}" stroke-width="1.5"/>`);
parts.push(text(END[0], END[1] + 5, 'end', { anchor: 'middle', size: 13, weight: 700, fill: ESC }));

// nodes
N.forEach(([x, y], n) => {
  const leaf = left[n] === undefined;
  parts.push(`<circle cx="${x}" cy="${y}" r="${R}" fill="${leaf ? P.bg : P.white}" stroke="${P.text}" stroke-width="1.8"/>`);
  parts.push(text(x, y + 5, String(n), { anchor: 'middle', size: 14, weight: 700 }));
});

// legend
{
  const y = 246;
  parts.push(line(20, y - 5, 50, y - 5, { stroke: P.primaryDark, width: 2.2, markerEnd: 'url(#hit)' }));
  parts.push(text(58, y, 'hit: go to the left child', { size: 13 }));
  parts.push(`<path d="M20 ${y + 15} L50 ${y + 15}" stroke="${ESC}" stroke-width="2" stroke-dasharray="5 3" marker-end="url(#esc)"/>`);
  parts.push(text(58, y + 20, 'miss, or leaf done: jump to escape', { size: 13 }));
}

process.stdout.write(svgDocument({
  height: 278,
  title: 'A 7-node BVH numbered in depth-first order with its escape links: on a hit a thread goes to the left child; ' +
    'on a miss or after a leaf it jumps to the escape index (1→4, 2→3, 3→4, 5→6, and 4 and 6 to the end), ' +
    'so traversal needs a single current index and no stack.',
  body: parts.join('\n'),
}));
