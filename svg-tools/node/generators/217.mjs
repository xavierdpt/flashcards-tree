// Card 217: tree reduction of a block's values in shared memory. 8 values; with the stride s halving
// (4, 2, 1), thread t < s adds element t + s to element t, with a barrier between steps; after log2(8) = 3
// steps element 0 holds the block's sum. Cells no longer read are greyed.
import { arrowMarker, line, palette, svgDocument, text } from '../lib/svg.mjs';

const P = palette;
const W = 320;
const X0 = 46;
const C = 33;
const H = 26;
const Y0 = 34;
const STEP = 58;

const rows = [[3, 1, 7, 0, 4, 1, 6, 3]];
const strides = [];
for (let s = rows[0].length / 2; s >= 1; s /= 2) {
  const next = rows.at(-1).slice();
  for (let t = 0; t < s; t++) next[t] += next[t + s];
  rows.push(next);
  strides.push(s);
}

const parts = [`<defs>${arrowMarker('arrow', P.primaryDark, 6)}</defs>`];

// thread indices
rows[0].forEach((_, t) => parts.push(text(X0 + t * C + C / 2, Y0 - 8, String(t), { anchor: 'middle', size: 13, fill: P.grey })));
parts.push(text(8, Y0 - 8, 'index', { size: 13, fill: P.grey }));

rows.forEach((row, k) => {
  const y = Y0 + k * STEP;
  // cells still in use: all of them at first, then the first s after a step with stride s
  const live = k === 0 ? row.length : strides[k - 1];
  row.forEach((v, t) => {
    const updated = k > 0 && t < live;
    const isSum = k === rows.length - 1 && t === 0;
    const fill = isSum ? P.primary : updated ? P.primaryLight : P.white;
    const colour = isSum ? P.white : t < live ? P.text : P.greyLight;
    parts.push(`<rect x="${X0 + t * C}" y="${y}" width="${C}" height="${H}" fill="${fill}" stroke="${t < live ? P.grey : P.greyLight}" stroke-width="1"/>`);
    parts.push(text(X0 + t * C + C / 2, y + H / 2 + 5, String(v), { anchor: 'middle', size: 14, weight: updated ? 700 : 400, fill: colour }));
  });
  if (k === 0) return;
  // arrows from the previous row: t + s into t, and t into itself
  const s = strides[k - 1];
  const yTop = y - STEP + H; // bottom of the previous row
  for (let t = 0; t < s; t++) {
    const xt = X0 + t * C + C / 2;
    const xs = X0 + (t + s) * C + C / 2;
    parts.push(line(xt, yTop + 2, xt, y - 3, { stroke: P.greyLight, width: 1.5 }));
    parts.push(line(xs, yTop + 2, xt + 4, y - 4, { stroke: P.primaryDark, width: 1.6, markerEnd: 'url(#arrow)' }));
  }
  parts.push(text(8, yTop + (STEP - H) / 2 + 5, `s = ${s}`, { size: 14, weight: 700, fill: P.primaryDark }));
});

const yEnd = Y0 + (rows.length - 1) * STEP + H;
parts.push(text(X0 + C / 2, yEnd + 17, 'sum', { anchor: 'middle', size: 13, weight: 700, fill: P.primaryDark }));
parts.push(text(W / 2 + 20, yEnd + 17, '3 steps instead of 7 additions', { anchor: 'middle', size: 13, fill: P.grey }));
parts.push(text(W / 2 + 20, yEnd + 34, 'barrier between steps', { anchor: 'middle', size: 13, fill: P.grey }));

process.stdout.write(svgDocument({
  height: yEnd + 46,
  title: 'Tree reduction of 8 values in shared memory: with strides 4, 2 and 1, thread t adds element t + s to element t, ' +
    'with a barrier between steps; after 3 steps element 0 holds the sum, 25.',
  body: parts.join('\n'),
}));
