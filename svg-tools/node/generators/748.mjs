// Card 748: a checkerboard texture checks a UV layout: squares should look square and the same size everywhere;
// stretched or skewed squares reveal distortion, larger or smaller squares reveal unequal texel density. Three
// patches of a model's surface with the checker applied: even squares (good), stretched and skewed squares
// (distortion), larger squares (lower texel density).
import { palette, svgDocument, text } from '../lib/svg.mjs';

const P = palette;
const W = 320;
const T = 88; // tile size
const Y = 44;

const parts = [];
const tile = (i, x, { a = 1, b = 0, c = 0, d = 1 }, cell, verdict, colour, note, [lo, hi] = [0, 4]) => {
  const id = `clip${i}`;
  parts.push(`<clipPath id="${id}"><rect x="${x}" y="${Y}" width="${T}" height="${T}"/></clipPath>`);
  const cells = [];
  for (let i2 = lo; i2 <= hi; i2++) for (let j = 0; j <= 6; j++) {
    if (Math.abs(i2 + j) % 2 !== 0) continue;
    cells.push(`<rect x="${i2 * cell}" y="${j * cell}" width="${cell}" height="${cell}"/>`);
  }
  parts.push(`<g clip-path="url(#${id})"><rect x="${x}" y="${Y}" width="${T}" height="${T}" fill="${P.white}"/>` +
    `<g transform="matrix(${a} ${b} ${c} ${d} ${x} ${Y})" fill="${P.primary}">${cells.join('')}</g></g>`);
  parts.push(`<rect x="${x}" y="${Y}" width="${T}" height="${T}" fill="none" stroke="${P.text}" stroke-width="1.5"/>`);
  parts.push(text(x + T / 2, Y + T + 22, verdict, { anchor: 'middle', size: 14, weight: 700, fill: colour }));
  parts.push(text(x + T / 2, Y + T + 40, note, { anchor: 'middle', size: 13, fill: P.grey }));
};

parts.push(text(W / 2, 24, 'checker texture seen on the model', { anchor: 'middle', size: 14, weight: 700 }));
tile(0, 12, {}, 22, 'good', P.series[2], 'even squares');
tile(1, 116, { a: 1.5, b: 0, c: 0.55, d: 0.7 }, 22, 'distortion', P.series[3], 'stretched, skewed', [-5, 3]);
tile(2, 220, {}, 34, 'low density', P.series[1], 'larger squares');

process.stdout.write(svgDocument({
  height: 196,
  title: 'Three patches of a model\'s surface with a checker texture applied. Left, good: even squares of the same ' +
    'size. Middle, distortion: the squares are stretched and skewed. Right, lower texel density: the squares are ' +
    'larger than elsewhere.',
  body: parts.join('\n'),
}));
