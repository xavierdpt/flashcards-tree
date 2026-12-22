// Card 118: an empty chart square is a stitch that looks like a knit on the right side: knit it on
// right-side rows, purl it on wrong-side rows. Left: the chart; right: the fabric's right side.
import { svgDocument, text, palette } from '../lib/svg.mjs';

const K = palette.primary, U = palette.series[1], n = 4, s = 24, y0 = 34, xc = 12, xf = 212;
const parts = [];
for (let i = 0; i < n; i++) {
  const r = n - i, ws = r % 2 === 0, y = y0 + i * s;
  for (let c = 0; c < n; c++) {
    parts.push(`<rect x="${xc + c * s}" y="${y}" width="${s}" height="${s}" fill="${palette.white}" stroke="${palette.grey}" stroke-width="1.5"/>`);
    const x = xf + c * s + s / 2, m = y + s / 2;
    parts.push(`<path d="M${x - 6} ${m - 7}L${x} ${m + 7}L${x + 6} ${m - 7}" fill="none" stroke="${ws ? U : K}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`);
  }
  parts.push(text(160, y + 17, ws ? 'WS: purl' : 'RS: knit', { size: 15, weight: 600, anchor: 'middle', fill: ws ? U : K }));
}
const yb = y0 + n * s;
parts.push(text(xc + 48, 22, 'chart', { size: 15, weight: 600, anchor: 'middle' }), text(xf + 48, 22, 'right side', { size: 15, weight: 600, anchor: 'middle' }));
parts.push(text(160, yb + 26, 'all look like knits on the right side', { size: 14, anchor: 'middle' }));
process.stdout.write(svgDocument({
  height: yb + 40,
  title: 'Empty squares in a knitting chart: knit on right-side rows and purl on wrong-side rows, so that every stitch looks like a knit on the right side of the fabric.',
  body: parts.join('\n'),
}));
