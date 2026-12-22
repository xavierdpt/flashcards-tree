// Card 104: garter stitch worked flat, seen from one side. Every row is knitted, but the work is
// turned between rows, so every other row shows its back: bumps that form ridges.
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const K = palette.primary, U = palette.series[1], n = 7, cell = 22, rowH = 24, gx = 14, y0 = 12, rows = 6;
const parts = [];
for (let i = 0; i < rows; i++) {
  const r = rows - i, y = y0 + i * rowH + rowH / 2, bump = r % 2 === 0;
  parts.push(`<rect x="${gx}" y="${y - rowH / 2}" width="${n * cell}" height="${rowH}" fill="${bump ? '#fde6cc' : palette.white}"/>`);
  for (let c = 0; c < n; c++) {
    const x = gx + c * cell + cell / 2;
    parts.push(bump ? `<ellipse cx="${x}" cy="${y}" rx="8.5" ry="4.5" fill="none" stroke="${U}" stroke-width="3"/>`
      : `<path d="M${x - 6} ${y - 7}L${x} ${y + 7}L${x + 6} ${y - 7}" fill="none" stroke="${K}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`);
  }
  parts.push(text(gx + n * cell + 10, y + 5, bump ? `${r}: knit, from back` : `${r}: knit`, { size: 14, fill: bump ? U : K, weight: 600 }));
}
const yb = y0 + rows * rowH;
parts.push(`<rect x="${gx}" y="${y0}" width="${n * cell}" height="${rows * rowH}" fill="none" stroke="${palette.greyLight}"/>`);
parts.push(text(160, yb + 24, 'every row knitted, turning each time:', { size: 14, anchor: 'middle' }), text(160, yb + 43, 'the bumps form horizontal ridges', { size: 15, anchor: 'middle', weight: 600, fill: U }));

process.stdout.write(svgDocument({
  height: yb + 56,
  title: 'Garter stitch worked flat: every row is knitted, but the work is turned each time, so rows of knit Vs alternate with rows of bumps that form horizontal ridges.',
  body: parts.join('\n'),
}));
