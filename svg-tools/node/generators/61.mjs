// Card 61: the lockstitch in cross-section. The upper thread (from the needle) runs along the top
// of the fabric, the bobbin thread along the bottom; at each needle hole the two loops interlock
// in the middle of the fabric, between the two layers.
import { svgDocument, text, line, palette } from '../lib/svg.mjs';

const upper = palette.series[0];   // blue
const bobbin = palette.series[1];  // orange
const holes = [120, 195, 270];
const yTop = 50, yMid = 86, yBot = 122;   // fabric surfaces and the boundary between the layers
const tUp = yTop - 3, tDown = yBot + 3;   // where the threads lie, just outside the fabric
const x0 = 10, x1 = 310;

// Upper thread: along the top, a U down to the middle at each hole.
let up = `M${x0} ${tUp}`;
for (const h of holes) up += ` L${h - 8} ${tUp} L${h - 8} ${yMid + 2} A8 8 0 0 0 ${h + 8} ${yMid + 2} L${h + 8} ${tUp}`;
up += ` L${x1} ${tUp}`;

// Bobbin thread: along the bottom, an inverted U up to the middle at each hole, inside the U above.
let bob = `M${x0} ${tDown}`;
for (const h of holes) bob += ` L${h - 4} ${tDown} L${h - 4} ${yMid - 4} A4 4 0 0 1 ${h + 4} ${yMid - 4} L${h + 4} ${tDown}`;
bob += ` L${x1} ${tDown}`;

const thread = (d, color) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>`;
// The left leg of each bobbin loop passes over the upper thread (a gap in the fabric colour), the right leg under:
// the two loops are linked.
const overLegs = holes.map((h) => {
  // the U's arc crosses the leg at about yMid + 2 + sqrt(8² - 4²) = yMid + 9
  const seg = `M${h - 4} ${yMid + 14} L${h - 4} ${yMid + 4}`;
  return `<path d="${seg}" stroke="#dde3ec" stroke-width="6" fill="none"/>` +
    `<path d="${seg}" stroke="${bobbin}" stroke-width="2.5" fill="none"/>`;
}).join('');

const layer = (y, h, fill) => `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${h}" fill="${fill}" stroke="${palette.greyLight}" stroke-width="1"/>`;

const body = [
  layer(yTop, yMid - yTop, palette.bg),
  layer(yMid, yBot - yMid, '#dde3ec'),
  text(18, yTop + 23, 'layer 1', { size: 13, fill: palette.grey }),
  text(18, yMid + 23, 'layer 2', { size: 13, fill: palette.grey }),
  thread(bob, bobbin),
  thread(up, upper),
  overLegs,
  text(x0, 26, 'upper thread (needle)', { size: 15, fill: upper, weight: 600 }),
  text(x0, yBot + 30, 'bobbin thread', { size: 15, fill: bobbin, weight: 600 }),
  line(holes[1] + 7, yMid + 8, 232, 158, { stroke: palette.grey, width: 1 }),
  text(x1, 172, 'the loops interlock', { size: 14, anchor: 'end' }),
  text(x1, 190, 'between the layers', { size: 14, anchor: 'end' }),
].join('\n');

process.stdout.write(svgDocument({
  height: 204,
  title: 'Lockstitch in cross-section: the upper thread from the needle and the bobbin thread interlock at each stitch, between the two fabric layers.',
  body,
}));
