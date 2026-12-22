// Card 89: the same 10 cm knitted with small and with larger needles (drawn cut across, as discs):
// larger needles make larger stitches, so fewer fit.
import { svgDocument, text, line, arrowMarker, palette } from '../lib/svg.mjs';

const hi = palette.primary, bad = palette.series[1], S = 112, y0 = 34;
const panel = (x, n, col, r, s) => {
  const c = S / n, o = [`<rect x="${x}" y="${y0}" width="${S}" height="${S}" fill="${palette.bg}"/>`];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const u = x + (i + 0.5) * c, v = y0 + (j + 0.5) * c, k = c * 0.3;
    o.push(`<path d="M${(u - k).toFixed(1)} ${(v - k).toFixed(1)}L${u.toFixed(1)} ${(v + k).toFixed(1)}L${(u + k).toFixed(1)} ${(v - k).toFixed(1)}" fill="none" stroke="${col}" stroke-width="${(c * 0.16).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"/>`);
  }
  const m = x + S / 2, yb = y0 + S;
  o.push(line(x, yb + 10, x + S, yb + 10), line(x, yb + 5, x, yb + 15), line(x + S, yb + 5, x + S, yb + 15), text(m, yb + 28, '10 cm', { size: 14, anchor: 'middle' }));
  o.push(text(m, 22, s[0], { size: 15, weight: 600, anchor: 'middle', fill: col }));
  o.push(`<circle cx="${x + 14}" cy="${yb + 50}" r="${r}" fill="${palette.grey}"/>`, text(x + 30, yb + 55, s[1], { size: 14 }));
  return o.join('');
};
process.stdout.write(svgDocument({
  height: y0 + S + 68,
  title: 'The same 10 cm of knitting on two needle sizes: small needles give small stitches, too many per 10 cm; larger needles give larger stitches, so fewer fit.',
  body: `<defs>${arrowMarker('a', palette.text, 7)}</defs>` + panel(16, 9, bad, 5, ['too many', 'small needles']) + line(140, y0 + S / 2, 178, y0 + S / 2, { width: 2.5, markerEnd: 'url(#a)' }) + panel(190, 7, hi, 9, ['fewer, larger', 'larger needles']),
}));
