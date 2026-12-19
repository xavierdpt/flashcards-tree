// Card 328: all real roots of a cubic by bracketing. The critical points c1, c2 (roots of the quadratic
// f') split the line into intervals on which f is monotonic; each interval where f changes sign holds
// exactly one root. Example: f(x) = (x + 1.6)(x - 0.3)(x - 1.8).
import { line, palette, svgDocument, text } from '../lib/svg.mjs';
import { tex } from '../lib/tex.mjs';

const P = palette;
const W = 320;
const roots = [-1.6, 0.3, 1.8];
const f = (x) => roots.reduce((p, r) => p * (x - r), 1);
// f' = 3x^2 + bx + c with f = x^3 + a2 x^2 + a1 x + a0
const a2 = -(roots[0] + roots[1] + roots[2]);
const a1 = roots[0] * roots[1] + roots[0] * roots[2] + roots[1] * roots[2];
const disc = Math.sqrt(4 * a2 * a2 - 12 * a1);
const crit = [(-2 * a2 - disc) / 6, (-2 * a2 + disc) / 6];

const X0 = -2.4, X1 = 2.6, Y0 = -3.2, Y1 = 3.4;
const L = 12, R = 308, T = 34, B = 214;
const sx = (x) => L + ((x - X0) / (X1 - X0)) * (R - L);
const sy = (y) => B - ((y - Y0) / (Y1 - Y0)) * (B - T);

const parts = [`<defs><clipPath id="plot"><rect x="${L}" y="${T}" width="${R - L}" height="${B - T}"/></clipPath></defs>`];

// the three monotonic intervals, alternately shaded, with their direction
const cuts = [L, sx(crit[0]), sx(crit[1]), R];
const dir = ['rising', 'falling', 'rising'];
for (let k = 0; k < 3; k++) {
  if (k === 1) parts.push(`<rect x="${cuts[1]}" y="${T}" width="${cuts[2] - cuts[1]}" height="${B - T}" fill="${P.bg}"/>`);
  parts.push(text((cuts[k] + cuts[k + 1]) / 2, T - 10, dir[k], { anchor: 'middle', size: 13, weight: 700, fill: P.grey }));
}
for (const c of crit) parts.push(line(sx(c), T, sx(c), B, { stroke: P.grey, width: 1, strokeDasharray: '4 3' }));

// axis and curve
parts.push(line(L, sy(0), R, sy(0), { stroke: P.grey, width: 1 }));
{
  const pts = [];
  for (let k = 0; k <= 200; k++) {
    const x = X0 + (k / 200) * (X1 - X0);
    pts.push(`${sx(x).toFixed(1)},${sy(f(x)).toFixed(1)}`);
  }
  parts.push(`<polyline clip-path="url(#plot)" points="${pts.join(' ')}" fill="none" stroke="${P.text}" stroke-width="2"/>`);
}

// critical points on the curve, and their labels under the plot
for (const [i, c] of crit.entries()) {
  parts.push(`<circle cx="${sx(c)}" cy="${sy(f(c))}" r="4" fill="${P.white}" stroke="${P.text}" stroke-width="1.8"/>`);
  parts.push((await tex(`c_${i + 1}`, { size: 15, color: P.text })).place(sx(c), B + 18, { anchor: 'middle' }));
}

// one root per interval, where f changes sign
for (const r of roots) parts.push(`<circle cx="${sx(r)}" cy="${sy(0)}" r="5" fill="${P.primary}" stroke="${P.white}" stroke-width="1.5"/>`);
parts.push(text(sx(roots[0]) - 8, sy(0) - 10, 'root', { anchor: 'end', size: 13, weight: 700, fill: P.primaryDark }));

// captions
const c1 = await tex("f'(x) = 0 \\ \\text{(a quadratic) gives } c_1, c_2", { size: 15, color: P.text });
parts.push(c1.place(W / 2, B + 44, { anchor: 'middle' }));
parts.push(text(W / 2, B + 64, 'sign change on a monotonic interval: one root', { anchor: 'middle', size: 13, fill: P.grey }));

process.stdout.write(svgDocument({
  height: B + 76,
  title: 'A cubic with its two critical points c1 and c2, found from the quadratic f\'(x) = 0: they split the line into ' +
    'three intervals where the cubic is rising, falling, then rising, and each interval where it changes sign holds exactly one root.',
  body: parts.join('\n'),
}));
