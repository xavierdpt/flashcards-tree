// Card 46: binding a curved edge. A bias strip stretches along the curve and lies flat; a strip
// cut on the straight grain cannot, and ripples. Above each, the threads in the strip.
import { svgDocument, text, palette } from '../lib/svg.mjs';

const hi = palette.primary, bad = palette.series[1], y0 = 62, R = 48, w = 14;
const arc = (cx, r, wave) => Array.from({ length: 91 }, (_, i) => {
  const a = Math.PI * i / 90, q = r + wave * Math.sin(18 * a);
  return `${(cx + q * Math.cos(a)).toFixed(1)} ${(y0 + q * Math.sin(a)).toFixed(1)}`;
});
const panel = (cx, head, sub1, sub2, col, wave, tilt) => {
  const o = [text(cx, 20, head, { size: 15, weight: 600, anchor: 'middle', fill: col })];
  const id = `p${cx}`;
  o.push(`<defs><pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(${tilt})"><path d="M0 0H6M0 0V6" stroke="${col}" stroke-width="1.6"/></pattern></defs>`);
  o.push(`<rect x="${cx - 48}" y="30" width="96" height="18" fill="url(#${id})" stroke="${col}" stroke-width="2"/>`);
  // fabric with a neckline cut out of it
  o.push(`<path d="M${cx - 70} ${y0}H${cx - R - 6}A${R + 6} ${R + 6} 0 0 0 ${cx + R + 6} ${y0}H${cx + 70}V${y0 + 82}H${cx - 70}Z" fill="${palette.greyLight}" opacity="0.5"/>`);
  o.push(`<path d="M${arc(cx, R, wave).join('L')}L${arc(cx, R + w, wave).reverse().join('L')}Z" fill="${wave ? '#fde6cc' : palette.primaryLight}" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>`);
  if (wave) for (let k = 0; k < 9; k++) {
    const a = Math.PI * (k + 0.5) / 9;
    o.push(`<path d="M${(cx + (R + 3) * Math.cos(a)).toFixed(1)} ${(y0 + (R + 3) * Math.sin(a)).toFixed(1)}L${(cx + (R + w - 3) * Math.cos(a)).toFixed(1)} ${(y0 + (R + w - 3) * Math.sin(a)).toFixed(1)}" stroke="${col}" stroke-width="1.5"/>`);
  }
  o.push(text(cx, y0 + 104, sub1, { size: 14, anchor: 'middle' }), text(cx, y0 + 122, sub2, { size: 14, anchor: 'middle', weight: 600, fill: col }));
  return o.join('');
};
process.stdout.write(svgDocument({
  height: y0 + 134,
  title: 'Binding a neckline: a strip cut on the bias stretches along the curve and lies flat, while a strip cut on the straight grain cannot stretch and ripples.',
  body: panel(82, 'on the bias', 'stretches:', 'lies flat', hi, 0, 45) + panel(238, 'straight grain', 'cannot stretch:', 'ripples', bad, 2.6, 0),
}));
