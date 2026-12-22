// Card 59: two ways to secure the thread, in cross-section (right side of the fabric on top):
// a knot that stays on the wrong side, or a few small stitches taken on the spot.
import { svgDocument, text, palette } from '../lib/svg.mjs';

const hi = palette.primary, spot = palette.series[1], h = 12, x0 = 12, x1 = 308;
const fabric = (y) => `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${h}" fill="${palette.bg}" stroke="${palette.greyLight}"/>`;
const thread = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
// running stitches from x (thread coming up through the fabric), 32 units each
const running = (x, y) => {
  let d = `M${x} ${y + h + 4}V${y - 4}`;
  for (let k = 1; x + k * 32 <= 296; k++) d += `H${x + k * 32}V${k % 2 ? y + h + 4 : y - 4}`;
  return thread(d, hi);
};
const parts = [];

let y = 54;
parts.push(text(12, 22, '1. a knot at the end', { size: 15, weight: 600 }));
parts.push(text(308, y - 12, 'right side', { size: 14, anchor: 'end', fill: palette.grey }));
parts.push(fabric(y), running(60, y), `<circle cx="60" cy="${y + h + 7}" r="6.5" fill="${spot}"/>`);
parts.push(text(12, y + h + 34, 'knot hidden on the wrong side', { size: 14, fill: spot, weight: 600 }));

y = 162;
parts.push(text(12, 130, '2. small stitches on the spot', { size: 15, weight: 600 }));
parts.push(fabric(y), running(78, y));
// three small stitches around the same few threads of fabric, ending where the seam starts
parts.push([0, 1, 2].map((k) => `<rect x="${60 + k * 3}" y="${y - 10 + k * 3}" width="${18 - k * 3}" height="${h + 20 - k * 6}" rx="4" fill="none" stroke="${spot}" stroke-width="2.2"/>`).join(''));
parts.push(text(12, y + h + 34, 'a few stitches in the same place', { size: 14, fill: spot, weight: 600 }));

process.stdout.write(svgDocument({
  height: y + h + 46,
  title: 'Two ways to secure the thread, in cross-section: a knot at the end of the thread, hidden on the wrong side, or a few small stitches taken in the same place before sewing on.',
  body: parts.join('\n'),
}));
