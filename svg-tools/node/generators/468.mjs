// Card 468: finding each grid cell's particles on a GPU without per-cell lists. The particles are
// sorted by cell key; thread i compares k[i-1] with k[i] and, where they differ, writes
// start[k[i]] = i and end[k[i-1]] = i. A cell's particles are the contiguous range
// [start, end) of the sorted array; empty cells keep a sentinel (–). Cell 3 is highlighted.
import { arrowMarker, line, palette, svgDocument, text } from '../lib/svg.mjs';
import { tex } from '../lib/tex.mjs';

const P = palette;
const W = 320;
const X0 = 86; // first column
const C = 28; // column width
const H = 26; // row height
const HL = 3; // highlighted cell

const keys = [1, 1, 3, 3, 3, 4, 6, 6]; // sorted cell keys
const particles = [5, 2, 0, 7, 3, 1, 6, 4]; // particle ids in sorted order
const NC = 7; // cells 0..6
const start = Array(NC).fill(null);
const end = Array(NC).fill(null);
const bounds = []; // positions i where a cell starts or ends (k[i-1] != k[i], with both ends of the array)
for (let i = 0; i <= keys.length; i++) {
  const prev = i > 0 ? keys[i - 1] : null;
  const cur = i < keys.length ? keys[i] : null;
  if (prev === cur) continue;
  bounds.push(i);
  if (cur !== null) start[cur] = i;
  if (prev !== null) end[prev] = i;
}

const parts = [`<defs>${arrowMarker('arrow', P.primaryDark, 7)}</defs>`];

const cell = (x, y, value, { fill = P.white, color = P.text, bold = false } = {}) =>
  `<rect x="${x}" y="${y}" width="${C}" height="${H}" fill="${fill}" stroke="${P.grey}" stroke-width="1"/>` +
  text(x + C / 2, y + H / 2 + 5, value, { anchor: 'middle', size: 14, fill: color, weight: bold ? 700 : 400 });

/** A per-cell array (start or end), with the cell numbers above or below it. */
function cellArray(y, name, values, indexAbove) {
  parts.push(text(8, y + H / 2 + 5, name, { size: 14, weight: 600 }));
  values.forEach((v, c) => {
    const hit = c === HL;
    parts.push(cell(X0 + c * C, y, v === null ? '–' : String(v),
      hit ? { fill: P.primaryLight, color: P.primaryDark, bold: true } : { color: v === null ? P.greyLight : P.text }));
    parts.push(text(X0 + c * C + C / 2, indexAbove ? y - 6 : y + H + 15, String(c), { anchor: 'middle', size: 13, fill: P.grey }));
  });
  parts.push(text(X0 + NC * C + 4, indexAbove ? y - 6 : y + H + 15, 'cell', { size: 13, fill: P.grey }));
}

// ---- start (above) and end (below) the sorted arrays
const yS = 30;
const yP = 110; // particle row; the key row is just below it
const yK = yP + H;
const yE = 206;
cellArray(yS, 'start', start, true);
cellArray(yE, 'end', end, false);

// ---- sorted arrays
parts.push(text(8, yP + H / 2 + 5, 'particle', { size: 14, weight: 600 }));
parts.push(text(8, yK + H / 2 + 5, 'cell key', { size: 14, weight: 600 }));
keys.forEach((k, i) => {
  const hit = k === HL;
  parts.push(text(X0 + i * C + C / 2, yP - 6, String(i), { anchor: 'middle', size: 13, fill: P.grey }));
  parts.push(cell(X0 + i * C, yP, String(particles[i]), hit ? { fill: P.primaryLight, color: P.primaryDark, bold: true } : {}));
  parts.push(cell(X0 + i * C, yK, String(k), hit ? { fill: P.primary, color: P.white, bold: true } : {}));
});
// boundaries between cells, where a thread finds k[i-1] != k[i]
for (const i of bounds) parts.push(line(X0 + i * C, yP - 2, X0 + i * C, yK + H + 2, { stroke: P.text, width: 2.5 }));

// ---- arrows: start[3] down to where cell 3 begins, end[3] up to where it ends
{
  const xs = X0 + HL * C + C / 2;
  const x1 = X0 + start[HL] * C;
  parts.push(`<path d="M${xs} ${yS + H + 2} C ${xs} ${yS + H + 26}, ${x1} ${yP - 46}, ${x1} ${yP - 20}" fill="none" stroke="${P.primaryDark}" stroke-width="1.8" marker-end="url(#arrow)"/>`);
  parts.push(line(x1, yP - 18, x1, yP, { stroke: P.primaryDark, width: 2.5 }));
  const x2 = X0 + end[HL] * C;
  parts.push(`<path d="M${xs} ${yE - 2} C ${xs} ${yE - 20}, ${x2} ${yK + H + 34}, ${x2} ${yK + H + 16}" fill="none" stroke="${P.primaryDark}" stroke-width="1.8" marker-end="url(#arrow)"/>`);
  parts.push(line(x2, yK + H, x2, yK + H + 14, { stroke: P.primaryDark, width: 2.5 }));
}

// ---- the rule each thread applies
const rule = await tex('k_{i-1} \\ne k_i:\\quad \\mathrm{start}[k_i] = \\mathrm{end}[k_{i-1}] = i', { size: 15, color: P.text });
parts.push(rule.place(W / 2, 280, { anchor: 'middle' }));

process.stdout.write(svgDocument({
  height: 294,
  title: `Particles sorted by cell key, with the per-cell start and end arrays: wherever two consecutive keys differ, ` +
    `that position is written as the start of the new cell and the end of the previous one; the particles of cell ${HL} ` +
    `(${particles.filter((_, i) => keys[i] === HL).join(', ')}) are positions ${start[HL]} to ${end[HL] - 1}, ` +
    `between start[${HL}] = ${start[HL]} and end[${HL}] = ${end[HL]}; empty cells keep a sentinel.`,
  body: parts.join('\n'),
}));
