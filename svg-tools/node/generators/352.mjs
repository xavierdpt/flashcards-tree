// Card 352: gradient descent on an ill-conditioned quadratic zigzags. f(x, y) = (x^2 + κ y^2) / 2 with
// κ = 5: the level sets are long thin ellipses; with exact line search, each step follows the negative
// gradient (perpendicular to the level set) across the valley, and from (κ, 1) the error shrinks by
// exactly (κ - 1)/(κ + 1) = 2/3 per step. The direct path to the minimum is dashed.
import { line, palette, svgDocument, text } from '../lib/svg.mjs';
import { tex } from '../lib/tex.mjs';

const P = palette;
const W = 320;
const K = 5;
const S = 26; // units per unit length, the same on both axes so that angles are true
const O = [160, 100];
const sx = (x) => O[0] + x * S;
const sy = (y) => O[1] - y * S;

// iterates with exact line search: alpha = (g.g) / (g.A g), A = diag(1, K)
const xs = [[K, 1]];
for (let i = 0; i < 9; i++) {
  const [x, y] = xs.at(-1);
  const g = [x, K * y];
  const alpha = (g[0] ** 2 + g[1] ** 2) / (g[0] ** 2 + K * g[1] ** 2);
  xs.push([x - alpha * g[0], y - alpha * g[1]]);
}

const parts = [];

// level sets x^2 + K y^2 = r^2
for (const r2 of [30, 13.3, 5.9, 2.6, 1.0]) {
  const a = Math.sqrt(r2), b = Math.sqrt(r2 / K);
  parts.push(`<ellipse cx="${O[0]}" cy="${O[1]}" rx="${(a * S).toFixed(1)}" ry="${(b * S).toFixed(1)}" fill="none" stroke="${P.greyLight}" stroke-width="1"/>`);
}

// direct path
parts.push(line(sx(xs[0][0]), sy(xs[0][1]), O[0], O[1], { stroke: P.grey, width: 1.5, strokeDasharray: '5 4' }));

// the zigzag
parts.push(`<polyline points="${xs.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(' ')}" fill="none" stroke="${P.primary}" stroke-width="2.2" stroke-linejoin="round"/>`);
xs.forEach(([x, y], i) => parts.push(`<circle cx="${sx(x).toFixed(1)}" cy="${sy(y).toFixed(1)}" r="${i === 0 ? 4.5 : 3}" fill="${P.primaryDark}"/>`));

// minimum
parts.push(`<circle cx="${O[0]}" cy="${O[1]}" r="4.5" fill="${P.white}" stroke="${P.series[3]}" stroke-width="2"/>`);
parts.push(text(O[0] - 8, O[1] + 4, 'minimum', { anchor: 'end', size: 13, weight: 700, fill: P.series[3], stroke: P.white, strokeWidth: 4, paintOrder: 'stroke' }));
parts.push((await tex('x_0', { size: 15, color: P.primaryDark })).place(sx(xs[0][0]) + 8, sy(xs[0][1]) - 6, { anchor: 'start' }));
parts.push(text(sx(2.6), sy(1.7), 'direct', { anchor: 'middle', size: 13, fill: P.grey }));
parts.push((await tex('\\kappa = 5', { size: 15, color: P.text })).place(14, 26, { anchor: 'start' }));

// captions
parts.push((await tex('\\text{each step crosses the valley along } -\\nabla f', { size: 14, color: P.grey })).place(W / 2, 192, { anchor: 'middle' }));
const c = await tex('\\text{error} \\times \\tfrac{\\kappa - 1}{\\kappa + 1} = \\tfrac{2}{3} \\ \\text{per step}', { size: 15, color: P.text });
parts.push(c.place(W / 2, 220, { anchor: 'middle' }));

process.stdout.write(svgDocument({
  height: 234,
  title: 'Gradient descent with exact line search on a quadratic whose level sets are long thin ellipses (condition number 5): ' +
    'the iterates zigzag across the valley towards the minimum, the error shrinking by 2/3 per step, while the direct path is a straight line.',
  body: parts.join('\n'),
}));
