// Card 86: three spun strands (plies) coming together and twisted into one plied yarn.
import { svgDocument, text, palette } from '../lib/svg.mjs';

const cols = [palette.primary, palette.series[1], palette.grey], cy = 78, xa = 12, xb = 308, xt = 130;
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const at = (i, x) => {
  const phi = (x - xt) * 0.085 + i * 2 * Math.PI / 3, b = smooth((x - 40) / (xt - 40));
  return { x, y: cy + (1 - b) * [30, -34, 0][i] + b * 10 * Math.sin(phi), z: b * Math.cos(phi) };
};
// short pieces of each strand, drawn from the back to the front
const segs = [];
for (let i = 0; i < 3; i++) for (let x = xa; x < xb + 8; x += 4) segs.push({ i, a: at(i, x), b: at(i, x + 4), z: at(i, x + 2).z });
segs.sort((p, q) => p.z - q.z);
// the coloured piece runs a little past its white outline, so that no gap shows between pieces
const d = (s, e = 0) => {
  const p = [s.a.x - e, s.a.x, s.b.x, s.b.x + e].map((x) => at(s.i, x));
  return `M${p.map((q) => `${q.x} ${q.y.toFixed(2)}`).join('L')}`;
};
const parts = segs.map((s) => `<path d="${d(s)}" fill="none" stroke="${palette.white}" stroke-width="13"/><path d="${d(s, 2)}" fill="none" stroke="${cols[s.i]}" stroke-width="10"/>`);
parts.unshift(`<clipPath id="c"><rect x="${xa}" y="0" width="${xb - xa}" height="148"/></clipPath><g clip-path="url(#c)">`);
parts.push('</g>', text(12, 26, 'one strand = a ply', { size: 14, weight: 600 }));
parts.push(text(222, 118, 'plied yarn', { size: 15, weight: 600, anchor: 'middle' }), text(222, 136, '3 plies twisted', { size: 14, anchor: 'middle' }));
process.stdout.write(svgDocument({
  height: 148,
  title: 'Three spun strands, each one a ply, are twisted together into a plied yarn.',
  body: parts.join('\n'),
}));
