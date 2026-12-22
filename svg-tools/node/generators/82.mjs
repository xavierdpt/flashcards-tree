// Card 82: double-pointed needles, seen from above. The stitches of the tube are divided over
// three needles; the fourth knits them off in turn.
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const hi = palette.primary, st = palette.series[1], cx = 104, cy = 122, r = 40, half = 88;
const rad = (d) => d * Math.PI / 180;
const needle = (x, y, ang, col, len = half) => {
  const h = len, w = 3;
  return `<path d="M${-h} 0L${-h + 10} ${-w}L${h - 10} ${-w}L${h} 0L${h - 10} ${w}L${-h + 10} ${w}Z" fill="${col}" stroke="${palette.white}" stroke-width="1" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang})"/>`;
};
const parts = [];
// tube opening, then for each side its needle with the loops around it
const sides = [90, 210, 330].map((a) => ({ a, x: cx + r * Math.cos(rad(a)), y: cy + r * Math.sin(rad(a)) }));
sides.forEach(({ a, x, y }) => parts.push(needle(x, y, a + 90, palette.greyLight)));
sides.forEach(({ a, x, y }) => {
  for (let k = -3; k <= 3; k++) {
    const u = k * 14, ux = -Math.sin(rad(a)), uy = Math.cos(rad(a));
    parts.push(`<ellipse cx="0" cy="0" rx="4" ry="8" fill="none" stroke="${st}" stroke-width="2.5" transform="translate(${(x + u * ux).toFixed(1)} ${(y + u * uy).toFixed(1)}) rotate(${a + 90})"/>`);
  }
});
// the working needle, its tip in the first stitch of the right-hand side
const s = sides[2], ux = -Math.sin(rad(s.a)), uy = Math.cos(rad(s.a));
const tip = [s.x + 42 * ux, s.y + 42 * uy], ang = 28;
parts.push(needle(tip[0] + (half - 8) * Math.cos(rad(ang)), tip[1] + (half - 8) * Math.sin(rad(ang)), ang, hi));
parts.push(text(196, 40, '3 needles hold', { size: 14, fill: palette.grey }), text(196, 58, 'the stitches', { size: 14, fill: st, weight: 600 }));
parts.push(text(228, 140, '4th needle', { size: 14, fill: hi, weight: 600 }), text(228, 158, 'knits them', { size: 14 }));

process.stdout.write(svgDocument({
  height: 226,
  title: 'Knitting a tube on double-pointed needles, seen from above: three needles in a triangle hold the stitches and a fourth one knits them off in turn.',
  body: parts.join('\n'),
}));
