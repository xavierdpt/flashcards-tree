// Card 50: cutting fabric with a nap. All the pieces face the same way; a piece turned the other
// way looks lighter or darker once the garment is sewn.
import { svgDocument, text, line, arrowMarker, palette } from '../lib/svg.mjs';

const ok = palette.primary, bad = palette.series[1], y0 = 34, H = 152;
const piece = (x, y, up, dark) => `<g transform="translate(${x} ${y})${up ? '' : ' rotate(180)'}">` +
  `<path d="M-24 30 L-24 -14 Q-12 -14 -10 -28 L14 -22 Q10 -6 24 -2 L24 30Z" fill="${dark ? '#fbc48a' : palette.primaryLight}" stroke="${dark ? bad : palette.primaryDark}" stroke-width="2" stroke-linejoin="round"/>` +
  line(0, 20, 0, -8, { stroke: dark ? bad : ok, width: 2.5, markerEnd: `url(#${dark ? 'b' : 'a'})` }) + '</g>';
const panel = (x, turned, col, s) => {
  const o = [`<rect x="${x}" y="${y0}" width="140" height="${H}" fill="${palette.bg}" stroke="${palette.greyLight}"/>`];
  for (let i = 0; i < 10; i++) for (let j = 0; j < 9; j++) o.push(line(x + 7 + i * 14, y0 + 6 + j * 17, x + 7 + i * 14, y0 + 12 + j * 17, { stroke: palette.greyLight, width: 1 }));
  [[36, 40], [104, 40], [36, 114], [104, 114]].forEach(([a, b], i) => o.push(piece(x + a, y0 + b, !(turned && i === 3), turned && i === 3)));
  o.push(text(x + 70, 22, s[0], { size: 15, weight: 600, anchor: 'middle', fill: col }), text(x + 70, y0 + H + 22, s[1], { size: 14, anchor: 'middle' }));
  return o.join('');
};
process.stdout.write(svgDocument({
  height: y0 + H + 34,
  title: 'Cutting layout on napped fabric: when all the pieces face the same direction they look the same shade; a piece turned the other way looks lighter or darker.',
  body: `<defs>${arrowMarker('a', ok, 5)}${arrowMarker('b', bad, 5)}</defs>` + panel(12, false, ok, ['all one way', 'same shade']) + panel(168, true, bad, ['one turned', 'another shade']),
}));
