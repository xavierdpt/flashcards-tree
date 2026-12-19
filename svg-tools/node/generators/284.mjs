// Card 284: the error of a central finite difference against the step h, in log-log scale (double
// precision, f and its derivatives of order 1). Truncation error ~ h^2 falls as h shrinks, rounding error
// ~ ε/h grows; their sum is smallest near h ~ ε^(1/3), about 10^-5.
import { line, palette, svgDocument, text } from '../lib/svg.mjs';
import { tex } from '../lib/tex.mjs';

const P = palette;
const EPS = 2.2e-16;
const trunc = (h) => h * h;
const round = (h) => EPS / h;
const total = (h) => trunc(h) + round(h);

const LX0 = -10, LX1 = -1, LY0 = -16, LY1 = 0; // log10 ranges
const L = 46, R = 306, T = 16, B = 206;
const sx = (lh) => L + ((lh - LX0) / (LX1 - LX0)) * (R - L);
const sy = (le) => B - ((le - LY0) / (LY1 - LY0)) * (B - T);

const parts = [`<defs><clipPath id="plot"><rect x="${L}" y="${T}" width="${R - L}" height="${B - T}"/></clipPath></defs>`];

// axes and ticks
parts.push(line(L, B, R, B, { stroke: P.grey, width: 1 }));
parts.push(line(L, T, L, B, { stroke: P.grey, width: 1 }));
for (const lh of [-10, -7, -4, -1]) {
  parts.push(line(sx(lh), B, sx(lh), B + 4, { stroke: P.grey, width: 1 }));
  parts.push((await tex(`10^{${lh}}`, { size: 13, color: P.grey })).place(sx(lh), B + 19, { anchor: 'middle' }));
}
for (const le of [-16, -12, -8, -4, 0]) {
  parts.push(line(L - 4, sy(le), L, sy(le), { stroke: P.grey, width: 1 }));
  parts.push((await tex(`10^{${le}}`, { size: 13, color: P.grey })).place(L - 6, sy(le) + 5, { anchor: 'end' }));
}
parts.push((await tex('h', { size: 15, color: P.text })).place(sx(-2.5), B + 19, { anchor: 'middle' }));
parts.push(text(L + 6, T + 10, 'error', { size: 13, fill: P.grey }));

// curves
const curve = (fn, style) => {
  const pts = [];
  for (let k = 0; k <= 180; k++) {
    const lh = LX0 + (k / 180) * (LX1 - LX0);
    pts.push(`${sx(lh).toFixed(1)},${sy(Math.log10(fn(10 ** lh))).toFixed(1)}`);
  }
  return `<polyline clip-path="url(#plot)" points="${pts.join(' ')}" fill="none" ${style}/>`;
};
parts.push(curve(trunc, `stroke="${P.series[1]}" stroke-width="1.8" stroke-dasharray="6 4"`));
parts.push(curve(round, `stroke="${P.series[2]}" stroke-width="1.8" stroke-dasharray="2 3"`));
parts.push(curve(total, `stroke="${P.primary}" stroke-width="2.6"`));

// labels on the curves
parts.push((await tex('\\text{rounding} \\approx \\varepsilon / h', { size: 14, color: P.series[2] })).place(sx(-9.6), sy(-3.2), { anchor: 'start' }));
parts.push((await tex('\\text{truncation} \\approx h^2', { size: 14, color: P.series[1] })).place(sx(-1.3), sy(-7.2), { anchor: 'end' }));

// the optimum
const hOpt = Math.cbrt(EPS / 2);
const lOpt = Math.log10(hOpt);
parts.push(line(sx(lOpt), sy(-2.6), sx(lOpt), sy(Math.log10(total(hOpt))) - 6, { stroke: P.primaryDark, width: 1, strokeDasharray: '3 3' }));
parts.push(`<circle cx="${sx(lOpt)}" cy="${sy(Math.log10(total(hOpt)))}" r="4.5" fill="${P.primaryDark}"/>`);
parts.push((await tex('h \\approx \\varepsilon^{1/3} \\approx 10^{-5}', { size: 14, color: P.primaryDark })).place(sx(lOpt), sy(-1.4), { anchor: 'middle' }));

process.stdout.write(svgDocument({
  height: 234,
  title: 'Error of a central finite difference against the step h, in log-log scale for double precision: the truncation error ' +
    'h² falls as h shrinks while the rounding error ε/h grows, so their sum is smallest near h ≈ ε^(1/3) ≈ 10⁻⁵.',
  body: parts.join('\n'),
}));
