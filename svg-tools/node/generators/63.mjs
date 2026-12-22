// Card 63: feed dogs, animated (CSS, 6 s per cycle): they rise, move the fabric one stitch towards
// the back, drop, and return while the needle makes a stitch. Seen from the side, back of the
// machine on the right. Still frame: dogs raised, needle up, with the four steps of the cycle.
import { svgDocument, text, line, arrowMarker, palette } from '../lib/svg.mjs';

const hi = palette.primary, G = palette.grey, L = palette.greyLight, st = 28, fy = 84;
const teeth = Array.from({ length: 6 }, (_, k) => `L${122 + k * 8} ${fy + 14} L${126 + k * 8} ${fy + 5}`).join(' ');
const parts = [`<defs>${arrowMarker('a', hi, 6)}</defs>`];
parts.push(`<style>@media (prefers-reduced-motion: no-preference) {
.dogs { animation: dogs 6s linear infinite } .cloth { animation: cloth 6s linear infinite } .needle { animation: needle 6s ease-in-out infinite }
@keyframes dogs { 0% { transform: translate(0px, 13px) } 14%, 18% { transform: translate(0px, 0px) } 46%, 50% { transform: translate(${st}px, 0px) } 62%, 66% { transform: translate(${st}px, 13px) } 92%, 100% { transform: translate(0px, 13px) } }
@keyframes cloth { 0%, 18% { transform: translate(0px, 0px) } 46%, 100% { transform: translate(${st}px, 0px) } }
@keyframes needle { 0%, 62% { transform: translate(0px, 0px) } 76%, 80% { transform: translate(0px, 34px) } 94%, 100% { transform: translate(0px, 0px) } }
}</style>`);
// feed dogs, needle plate with its slot, fabric with its stitches
parts.push(`<g class="dogs"><path d="M122 ${fy + 30} ${teeth} L170 ${fy + 14} L170 ${fy + 30}Z" fill="${hi}"/></g>`);
parts.push(`<rect x="12" y="${fy + 7}" width="104" height="7" fill="${L}"/><rect x="204" y="${fy + 7}" width="104" height="7" fill="${L}"/>`);
parts.push(`<rect x="12" y="${fy - 3}" width="296" height="7" fill="${palette.primaryLight}" stroke="${palette.primaryDark}" stroke-width="1"/>`);
// stitches already sewn, from the needle to the back
parts.push(`<clipPath id="s"><rect x="160" y="${fy - 8}" width="148" height="16"/></clipPath><g clip-path="url(#s)"><g class="cloth">`);
for (let x = 160 - st; x < 320; x += st) parts.push(line(x + 3, fy - 3, x + st - 3, fy - 3, { stroke: palette.series[1], width: 3, strokeLinecap: 'round' }));
parts.push('</g></g>');
// presser foot (two toes) and needle
parts.push(`<path d="M110 ${fy - 13} L120 ${fy - 5} H154 V${fy - 15} H116Z M166 ${fy - 5} H208 V${fy - 15} H166Z M180 ${fy - 14} V24 H192 V${fy - 14}Z" fill="${G}"/>`);
parts.push(`<g class="needle"><path d="M157 14 H163 V${fy - 34} L160 ${fy - 20} L157 ${fy - 34}Z" fill="${palette.text}"/></g>`);
parts.push(text(148, 28, 'needle', { size: 14, anchor: 'end' }), text(200, 40, 'presser foot', { size: 14, fill: G }), text(14, fy - 12, 'fabric', { size: 14 }));
parts.push(text(110, fy + 32, 'feed dogs', { size: 14, weight: 600, fill: hi, anchor: 'end' }), text(308, fy + 32, 'to the back', { size: 14, anchor: 'end' }), line(210, fy + 27, 230, fy + 27, { stroke: hi, width: 2, markerEnd: 'url(#a)' }));
// the cycle
const x0 = 112, x1 = 208, y0 = 158, y1 = 192, a = (p, q, r, s) => line(p, q, r, s, { stroke: hi, width: 2.5, markerEnd: 'url(#a)' });
parts.push(a(x0, y1 - 3, x0, y0 + 3), a(x0 + 3, y0, x1 - 3, y0), a(x1, y0 + 3, x1, y1 - 3), a(x1 - 3, y1, x0 + 3, y1));
parts.push(text(x0 - 10, 180, '1. rise', { size: 14, anchor: 'end' }), text(160, y0 - 9, '2. move fabric', { size: 14, anchor: 'middle', weight: 600, fill: hi }), text(x1 + 10, 180, '3. drop', { size: 14 }), text(160, y1 + 20, '4. return', { size: 14, anchor: 'middle' }));
process.stdout.write(svgDocument({
  height: y1 + 32,
  title: 'Feed dogs seen from the side: toothed bars under the presser foot rise, move the fabric towards the back, drop and return, once per stitch.',
  body: parts.join('\n'),
}));
