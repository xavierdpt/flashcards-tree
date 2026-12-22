// Card 51: the running stitch, seen from the top and from underneath: the running stitch half of
// the image of card 53 (running stitch vs backstitch), in the same style.
import { svgDocument, text, palette } from '../lib/svg.mjs';

const top = palette.primary, under = palette.series[1];
const x0 = 82, s = 24, n = 9;             // first needle hole, stitch length, number of stitches
const X = (k) => x0 + k * s;

const band = (y) => `<rect x="${x0 - 10}" y="${y - 12}" width="${n * s + 20}" height="24" rx="3" fill="${palette.bg}"/>`;
const holes = (y) => Array.from({ length: n + 1 }, (_, k) => `<circle cx="${X(k)}" cy="${y}" r="2" fill="${palette.grey}"/>`).join('');
const stitch = (k, y, color) => `<line x1="${X(k) + 3}" y1="${y}" x2="${X(k + 1) - 3}" y2="${y}" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
const row = (y, label, first, color) => {
  const o = [band(y), holes(y), text(12, y + 5, label, { size: 14, fill: palette.grey })];
  for (let k = first; k < n; k += 2) o.push(stitch(k, y, color));
  return o.join('\n');
};

process.stdout.write(svgDocument({
  height: 118,
  title: 'Running stitch seen from the top and from underneath: the thread passes in and out of the fabric at regular intervals, making evenly spaced stitches.',
  body: [
    text(12, 22, 'running stitch', { size: 15, weight: 600 }),
    row(48, 'top', 0, top),
    row(80, 'under', 1, under),
    text(X(n / 2), 108, 'in and out at regular intervals', { size: 14, anchor: 'middle' }),
  ].join('\n'),
}));
