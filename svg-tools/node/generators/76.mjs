// Card 76: clipping and notching the seam allowance of curved seams. On a concave curve the raw
// edge is shorter than the seam line, so the allowance must spread when turned: slits (clips).
// On a convex curve the raw edge is longer, so the allowance must fold into less room: wedges cut
// out (notches). The cuts stop short of the stitching.
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const seamC = palette.primary;
const fabric = palette.bg, allowance = '#cdd5e1';
const py0 = 30, py1 = 128;            // panels' top and bottom
const R = 70, a = 16;                 // seam line radius, allowance width
const P = (cx, cy, r, deg) => [cx + r * Math.cos(deg * Math.PI / 180), cy + r * Math.sin(deg * Math.PI / 180)];
const f = (n) => Math.round(n * 10) / 10;
const circle = (cx, cy, r, attrs) => `<circle cx="${cx}" cy="${cy}" r="${r}" ${attrs}/>`;

// Concave panel: the fabric lies outside the circle, the raw edge is the inner circle.
const c1 = [80, 10];
const concave = [
  `<rect x="8" y="${py0}" width="144" height="${py1 - py0}" fill="${fabric}"/>`,
  circle(...c1, R, `fill="${allowance}"`),
  circle(...c1, R - a, `fill="${palette.white}" stroke="${palette.grey}" stroke-width="1.5"`),
  circle(...c1, R, `fill="none" stroke="${seamC}" stroke-width="2.5"`),
  ...[40, 60, 80, 100, 120, 140].map((d) => {
    const [x1, y1] = P(...c1, R - a, d), [x2, y2] = P(...c1, R - 4, d);
    return line(f(x1), f(y1), f(x2), f(y2), { stroke: palette.text, width: 2 });
  }),
].join('');

// Convex panel: the fabric lies inside the circle, the raw edge is the outer circle.
const c2 = [240, 132];
const convex = [
  circle(...c2, R + a, `fill="${allowance}" stroke="${palette.grey}" stroke-width="1.5"`),
  circle(...c2, R, `fill="${fabric}"`),
  circle(...c2, R, `fill="none" stroke="${seamC}" stroke-width="2.5"`),
  ...[220, 240, 260, 280, 300, 320].map((d) => {
    const [ax, ay] = P(...c2, R + 4, d), [bx, by] = P(...c2, R + a + 3, d - 6), [cx, cy] = P(...c2, R + a + 3, d + 6);
    return `<path d="M${f(ax)} ${f(ay)}L${f(bx)} ${f(by)}L${f(cx)} ${f(cy)}z" fill="${palette.white}"/>`;
  }),
].join('');

const body = [
  `<defs><clipPath id="p1"><rect x="8" y="${py0}" width="144" height="${py1 - py0}"/></clipPath>` +
    `<clipPath id="p2"><rect x="168" y="${py0}" width="144" height="${py1 - py0}"/></clipPath></defs>`,
  text(80, 20, 'concave curve', { size: 15, weight: 600, anchor: 'middle' }),
  text(240, 20, 'convex curve', { size: 15, weight: 600, anchor: 'middle' }),
  `<g clip-path="url(#p1)">${concave}</g>`,
  `<g clip-path="url(#p2)">${convex}</g>`,
  text(80, 52, 'allowance', { size: 13, anchor: 'middle', fill: palette.grey }),
  text(80, 110, 'seam line', { size: 14, anchor: 'middle', fill: seamC }),
  text(240, 102, 'seam line', { size: 14, anchor: 'middle', fill: seamC }),
  text(80, py1 + 22, 'clip: slits,', { size: 14, anchor: 'middle' }),
  text(80, py1 + 40, 'so it can spread', { size: 14, anchor: 'middle', fill: palette.grey }),
  text(240, py1 + 22, 'notch: wedges,', { size: 14, anchor: 'middle' }),
  text(240, py1 + 40, 'so it can fold in', { size: 14, anchor: 'middle', fill: palette.grey }),
].join('\n');

process.stdout.write(svgDocument({
  height: py1 + 52,
  title: 'Curved seam allowances: on a concave curve slits are clipped into the allowance so it can spread; on a convex curve wedges are notched out so it can fold in. The cuts stop short of the seam line.',
  body,
}));
