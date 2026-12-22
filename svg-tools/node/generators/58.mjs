// Card 58: single and doubled thread in a hand needle. Single: one strand is sewn, the other end
// is a short loose tail. Doubled: both ends are together, so two strands are sewn.
import { svgDocument, text, palette } from '../lib/svg.mjs';

const hi = palette.primary, lo = palette.grey, N = palette.text, ex = 206;   // ex: the needle's eye
const needle = (y) => `<path d="M${ex - 8} ${y} Q${ex - 8} ${y - 5} ${ex} ${y - 5} L${ex + 20} ${y - 3.5} L306 ${y} L${ex + 20} ${y + 3.5} L${ex} ${y + 5} Q${ex - 8} ${y + 5} ${ex - 8} ${y}Z" fill="${N}"/><ellipse cx="${ex + 3}" cy="${y}" rx="7" ry="2.4" fill="${palette.white}"/>`;
const thread = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
const knot = (y, c) => `<circle cx="20" cy="${y}" r="5" fill="${c}"/>`;
const parts = [];

let y = 54;
parts.push(text(12, 22, 'single', { size: 15, weight: 600 }), text(308, 22, 'finer, less visible: hems', { size: 14, anchor: 'end' }));
parts.push(needle(y), knot(y + 8, lo), thread(`M20 ${y + 8} C80 ${y + 18} 150 ${y + 14} ${ex + 3} ${y}`, lo), thread(`M${ex + 3} ${y} C${ex - 20} ${y - 10} 170 ${y - 14} 146 ${y - 9}`, lo));
parts.push(text(84, y - 6, 'loose tail', { size: 14, fill: lo, anchor: 'middle' }));

y = 142;
parts.push(text(12, 110, 'doubled', { size: 15, weight: 600, fill: hi }), text(308, 110, 'stronger: buttons', { size: 14, anchor: 'end', weight: 600 }));
parts.push(needle(y), knot(y + 4, hi), thread(`M20 ${y + 4} C70 ${y - 10} 150 ${y - 10} ${ex + 3} ${y}`, hi), thread(`M20 ${y + 4} C70 ${y + 16} 150 ${y + 14} ${ex + 3} ${y}`, hi));
parts.push(text(100, y + 32, 'two strands sewn', { size: 14, anchor: 'middle', fill: hi, weight: 600 }));

process.stdout.write(svgDocument({
  height: 186,
  title: 'A hand needle with a single thread, one strand and a loose tail, finer and less visible for hems; and with a doubled thread, two strands, stronger for sewing on buttons.',
  body: parts.join('\n'),
}));
