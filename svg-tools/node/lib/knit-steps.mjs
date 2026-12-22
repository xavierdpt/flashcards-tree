// The four steps of a knit or a purl stitch (cards 93 and 94), in a 2 x 2 grid. The left needle
// holds the old stitch (blue): its left leg passes behind the needle, its right leg in front.
//   knit: the right needle enters from the front and its tip ends behind the left needle;
//   purl: it enters behind the right leg and its tip comes out in front of the left needle.
// The new loop (orange) ends on the right needle: over the old loop's head (knit: a V) or behind
// it (purl: a bump).
import { svgDocument, text, palette } from './svg.mjs';

const OLD = palette.primary, NEW = palette.series[1], LN = palette.greyLight, RN = palette.grey, W = palette.white;
const stroke = (d, c, w, halo = true) => (halo ? `<path d="${d}" fill="none" stroke="${W}" stroke-width="${w + 3.5}"/>` : '') +
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const yarn = (d, c, halo) => stroke(d, c, 4.5, halo);
// a needle from (x0, y0) to its tip (x1, y1)
const needle = (x0, y0, x1, y1, c) => {
  const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
  return `<path d="M0 -4L${(L - 12).toFixed(1)} -4L${L.toFixed(1)} 0L${(L - 12).toFixed(1)} 4L0 4Z" fill="${c}" stroke="${W}" stroke-width="1.5" transform="translate(${x0} ${y0}) rotate(${a.toFixed(1)})"/>`;
};

// old stitch on the left needle (y = 44)
const leftLeg = yarn('M58 102 C62 84 52 70 53 46 C53 32 79 32 79 44', OLD);
const rightLeg = yarn('M79 44 C80 70 70 84 74 102', OLD);
const left = needle(0, 44, 104, 44, LN);
// right needle through the stitch: its two halves meet where it passes through the opening, so that
// one can be drawn behind the stitch and the other in front. Each is the whole needle, clipped.
const [ex, ey, tx, ty] = [102, 104, 22, 10.7], mid = Math.hypot(ex - 66, ey - 62);
const half = (id, x, w) => `<clipPath id="${id}"><rect x="${x}" y="-8" width="${w}" height="16"/></clipPath>`;
const clips = `<defs>${half('shaft', -5, mid + 5.5)}${half('tip', mid - 0.5, 200)}</defs>`;
const clipped = (id) => needle(ex, ey, tx, ty, RN).replace('<path', `<path clip-path="url(#${id})"`);
const tip = clipped('tip'), shaft = clipped('shaft');

function step1(purl) {
  return purl ? shaft + leftLeg + left + rightLeg + tip : tip + leftLeg + left + rightLeg + shaft;
}
function step2(purl) {
  const over = yarn('M31 37 C35 28 42 24 50 22 C80 14 110 14 142 12', NEW);
  if (purl) return shaft + leftLeg + left + rightLeg + yarn('M31 37 C36 50 70 34 142 70', NEW) + tip + over;
  return yarn('M31 37 C36 46 70 24 142 28', NEW, false) + tip + over + leftLeg + left + rightLeg + shaft;
}
function step3(purl) {
  const n = needle(142, 84, 36, 68, RN);
  const back = yarn('M66 90 C56 88 57 62 66 56 C90 40 110 30 142 26', NEW);
  const front = yarn('M66 90 C76 90 76 66 70 58', NEW);
  const tail = purl ? yarn('M70 58 C88 56 110 60 142 58', NEW) : yarn('M70 58 C84 34 110 16 142 12', NEW);
  return purl ? back + n + front + leftLeg + left + rightLeg + tail : back + tail + leftLeg + left + rightLeg + n + front;
}
function step4(purl) {
  const old = yarn('M46 104 C50 94 42 88 44 78 C48 62 96 62 100 78 C102 88 94 94 98 104', OLD);
  const legs = yarn('M62 96 C66 80 58 66 59 46 M82 96 C78 80 86 66 85 46', NEW);
  const head = yarn('M59 46 C59 30 85 30 85 46', NEW);
  return needle(0, 44, 26, 44, LN) + needle(142, 44, 38, 44, RN) + (purl ? legs + old : old + legs) + head;
}

export function knitSteps({ purl, captions, title }) {
  const parts = [clips];
  [step1, step2, step3, step4].forEach((f, i) => {
    const x = 10 + (i % 2) * 156, y = 6 + Math.floor(i / 2) * 134;
    parts.push(text(x, y + 14, `${i + 1}. ${captions[i]}`, { size: 14, weight: 600 }));
    parts.push(`<g transform="translate(${x} ${y + 14})">${f(purl)}</g>`);
  });
  const y = 292;
  parts.push(text(10, y, 'old stitch', { size: 14, fill: OLD, weight: 600 }), text(92, y, 'new loop', { size: 14, fill: NEW, weight: 600 }));
  parts.push(text(310, y, purl ? 'yarn in front' : 'yarn at the back', { size: 14, anchor: 'end' }));
  return svgDocument({ height: 304, title, body: parts.join('\n') });
}
