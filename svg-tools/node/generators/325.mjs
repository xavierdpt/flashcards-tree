// Card 325: Newton's method at the double root r = 1 of f(x) = (x - 1)^2. From x0 = 3, each tangent
// meets the axis halfway to the root (x_{n+1} - 1 = (x_n - 1)/2): linear convergence. The curve touches
// the axis without crossing it, so there is no sign change for bisection to bracket.
import { line, palette, svgDocument, text } from '../lib/svg.mjs';
import { tex } from '../lib/tex.mjs';

const P = palette;
const W = 320;
const f = (x) => (x - 1) ** 2;
const df = (x) => 2 * (x - 1);

// plot frame
const X0 = 0.55, X1 = 3.2, Y0 = -0.35, Y1 = 4.3;
const L = 18, R = 304, T = 16, B = 206;
const sx = (x) => L + ((x - X0) / (X1 - X0)) * (R - L);
const sy = (y) => B - ((y - Y0) / (Y1 - Y0)) * (B - T);
const yAxis = sy(0);

// Newton iterates
const xs = [3];
while (xs.length < 4) { const x = xs.at(-1); xs.push(x - f(x) / df(x)); }

const parts = [];

// x axis
parts.push(line(L, yAxis, R, yAxis, { stroke: P.grey, width: 1 }));

// the curve
{
  const pts = [];
  for (let k = 0; k <= 120; k++) {
    const x = X0 + (k / 120) * (X1 - X0);
    const y = f(x);
    if (y <= Y1) pts.push(`${sx(x).toFixed(1)},${sy(y).toFixed(1)}`);
  }
  parts.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="${P.text}" stroke-width="2"/>`);
}

// tangent steps: tangent from (x_n, f(x_n)) to (x_{n+1}, 0), then a guide back up to the curve
xs.forEach((x, n) => {
  parts.push(`<circle cx="${sx(x)}" cy="${sy(f(x))}" r="3.5" fill="${P.primaryDark}"/>`);
  if (n + 1 < xs.length) {
    const x2 = xs[n + 1];
    parts.push(line(sx(x), sy(f(x)), sx(x2), yAxis, { stroke: P.primary, width: 2 }));
    parts.push(line(sx(x2), yAxis, sx(x2), sy(f(x2)), { stroke: P.greyLight, width: 1, strokeDasharray: '3 3' }));
  }
  parts.push(line(sx(x), yAxis - 4, sx(x), yAxis + 4, { stroke: P.text, width: 1.5 }));
});

// labels under the axis: the iterates, and the root
const sub = ['x_0', 'x_1', 'x_2', 'x_3'];
for (let n = 0; n < xs.length; n++) parts.push((await tex(sub[n], { size: 15, color: P.primaryDark })).place(sx(xs[n]), yAxis + 21, { anchor: 'middle' }));
parts.push(`<circle cx="${sx(1)}" cy="${yAxis}" r="4" fill="${P.white}" stroke="${P.series[3]}" stroke-width="2"/>`);
parts.push((await tex('r = 1', { size: 15, color: P.series[3] })).place(sx(1) + 6, yAxis + 21, { anchor: 'end' }));
parts.push(text(24, yAxis - 58, 'touches the axis,', { size: 13, fill: P.grey }));
parts.push(text(24, yAxis - 41, 'no sign change', { size: 13, fill: P.grey }));

// the function
parts.push((await tex('f(x) = (x - 1)^2', { size: 15, color: P.text })).place(sx(0.62), sy(3.7), { anchor: 'start' }));

// the error sequence
const err = await tex('x_n - 1 = 2,\\ 1,\\ \\tfrac12,\\ \\tfrac14,\\ \\dots', { size: 15, color: P.text });
parts.push(err.place(W / 2, B + 50, { anchor: 'middle' }));
parts.push(text(W / 2, B + 70, 'the error halves at each step: linear', { anchor: 'middle', size: 13, fill: P.grey }));

process.stdout.write(svgDocument({
  height: B + 82,
  title: 'Newton\'s method on f(x) = (x − 1)², starting at x0 = 3: the tangents meet the axis at 2, 1.5, 1.25, each halfway ' +
    'to the double root r = 1, so the error halves at each step; the curve touches the axis at r without changing sign.',
  body: parts.join('\n'),
}));
