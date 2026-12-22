// Card 64: the tension discs seen edge-on while threading, the thread as a dot (cut across). Foot
// down: discs closed, the thread rides over them. Foot up: discs open, the thread drops between.
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const ok = palette.primary, bad = palette.series[1], cy = 104;
const disc = (x, d) => `<path d="M${x} ${cy - 40} L${x} ${cy + 40} Q${x + d * 20} ${cy} ${x} ${cy - 40}Z" fill="${palette.greyLight}" stroke="${palette.grey}" stroke-width="2" stroke-linejoin="round"/>`;
const panel = (cx, gap, ty, col, s) => [
  text(cx, 22, s[0], { size: 15, weight: 600, anchor: 'middle' }), text(cx, 41, s[1], { size: 14, anchor: 'middle', fill: palette.grey }),
  line(cx - 34, cy, cx + 34, cy, { stroke: palette.grey, width: 5 }), disc(cx - gap, -1), disc(cx + gap, 1),
  `<circle cx="${cx}" cy="${ty}" r="5" fill="${col}"/>`,
  text(cx, cy + 64, s[2], { size: 14, anchor: 'middle', fill: col, weight: 600 }), text(cx, cy + 82, s[3], { size: 14, anchor: 'middle' }),
].join('');
process.stdout.write(svgDocument({
  height: 198,
  title: 'Tension discs seen edge-on while threading: with the presser foot down they are closed and the thread rides over them; with the foot up they are open and the thread sits between them.',
  body: panel(82, 1, cy - 47, bad, ['foot down', 'discs closed', 'thread rides over', 'almost no tension']) +
    line(160, 14, 160, 186, { stroke: palette.greyLight, width: 1.5, strokeDasharray: '5 4' }) +
    panel(238, 9, cy - 9, ok, ['foot up', 'discs open', 'thread seated', 'between the discs']),
}));
