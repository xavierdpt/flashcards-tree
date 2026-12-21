// Card 53: running stitch vs backstitch, each seen from the top and from underneath.
// Running stitch: separate stitches on top, the gaps filled underneath, nothing overlaps.
// Backstitch: each stitch goes back to the end of the previous one, so the top is a continuous
// line and the stitches underneath (twice as long) overlap.
import { svgDocument, text, palette } from '../lib/svg.mjs';

const top = palette.primary, under = palette.series[1];
const x0 = 96, s = 26, n = 8;             // first needle hole, stitch length, number of stitches
const X = (k) => x0 + k * s;

const band = (y, h) => `<rect x="${x0 - 10}" y="${y}" width="${n * s + 20}" height="${h}" rx="3" fill="${palette.bg}"/>`;
const holes = (y) => Array.from({ length: n + 1 }, (_, k) => `<circle cx="${X(k)}" cy="${y}" r="1.8" fill="${palette.grey}"/>`).join('');
const stitch = (a, b, y, color) => `<line x1="${X(a) + 2.5}" y1="${y}" x2="${X(b) - 2.5}" y2="${y}" stroke="${color}" stroke-width="3.5" stroke-linecap="round"/>`;
const rowLabel = (y, str) => text(12, y + 5, str, { size: 14, fill: palette.grey });

const parts = [];

// Running stitch
let y = 22;
parts.push(text(12, y, 'running stitch', { size: 15, weight: 600 }));
parts.push(text(308, y, 'separate stitches', { size: 14, anchor: 'end', fill: palette.grey }));
let yt = y + 22, yu = y + 50;
parts.push(band(yt - 10, 20), band(yu - 10, 20), holes(yt), holes(yu), rowLabel(yt, 'top'), rowLabel(yu, 'under'));
for (let k = 0; k < n; k += 2) parts.push(stitch(k, k + 1, yt, top));
for (let k = 1; k < n; k += 2) parts.push(stitch(k, k + 1, yu, under));

// Backstitch
y = 112;
parts.push(text(12, y, 'backstitch', { size: 15, weight: 600 }));
parts.push(text(308, y, 'overlap underneath', { size: 14, anchor: 'end', fill: palette.grey }));
yt = y + 22; yu = y + 54;
parts.push(band(yt - 10, 20), band(yu - 14, 28), holes(yt), holes(yu), rowLabel(yt, 'top'), rowLabel(yu, 'under'));
for (let k = 0; k < n; k++) parts.push(stitch(k, k + 1, yt, top));
// under: each stitch spans two stitch lengths; alternate rows so the overlaps show
for (let k = 0; k + 2 <= n; k++) parts.push(stitch(k, k + 2, yu + (k % 2 ? 5 : -5), under));

process.stdout.write(svgDocument({
  height: 192,
  title: 'Running stitch and backstitch seen from the top and from underneath: running stitches are separate, while backstitches form a continuous line on top and overlap underneath.',
  body: parts.join('\n'),
}));
