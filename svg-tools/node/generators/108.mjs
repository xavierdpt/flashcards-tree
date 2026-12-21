// Card 108: how a cable is made. Right: one crossing of a 4-stitch cable. Worked from right to
// left, the first two stitches (c, d) are held on a cable needle in front, the next two (a, b) are
// knitted, then the held ones: the order a b c d becomes c d a b, and c, d cross in front.
// Left: the crossing repeated every few rows on a purl background makes the twisted rope.
import { svgDocument, text, palette } from '../lib/svg.mjs';

const front = palette.primary, back = palette.greyLight;
const parts = [];

// ---- Swatch: two strands of stitches crossing twice on a purl background ----
const sx0 = 14, sx1 = 140, sy0 = 14, sy1 = 214;
parts.push(`<rect x="${sx0}" y="${sy0}" width="${sx1 - sx0}" height="${sy1 - sy0}" rx="4" fill="${palette.bg}"/>`);
for (let y = sy0 + 8; y < sy1; y += 10) for (let x = sx0 + 8; x < sx1; x += 10) {
  parts.push(`<circle cx="${x}" cy="${y}" r="1.3" fill="${palette.greyLight}"/>`);
}
const L = 58, R = 96, half = 20;
const crossings = [146, 82];   // centres, from the bottom up
// Each strand: a list of [x, y] stations, straight between crossings, an S-curve across each one.
function strand(startX) {
  let x = startX, d = `M${x} ${sy1}`;
  const segs = [];
  for (const yc of crossings) {
    const x2 = x === L ? R : L;
    d += ` L${x} ${yc + half}`;
    const seg = `M${x} ${yc + half} C${x} ${yc} ${x2} ${yc} ${x2} ${yc - half}`;
    d += ` C${x} ${yc} ${x2} ${yc} ${x2} ${yc - half}`;
    // the light fill of a front segment runs 3 units further, to cover the anti-aliased ends of its outline
    const ext = `M${x} ${yc + half + 3} L${x} ${yc + half} C${x} ${yc} ${x2} ${yc} ${x2} ${yc - half} L${x2} ${yc - half - 3}`;
    segs.push({ seg, ext, inFront: x === R, i: crossings.indexOf(yc) });   // the stitches moving right to left are held in front
    x = x2;
  }
  d += ` L${x} ${sy0}`;
  return { d, segs };
}
// The white halo under a front segment is clipped to the middle of the crossing, so that it shows
// where the strands overlap and leaves no seam where the segment joins the straight parts.
const ribbon = (d, haloClip, ext = d) => (haloClip ? `<path d="${d}" fill="none" stroke="${palette.white}" stroke-width="24" clip-path="url(#${haloClip})"/>` : '') +
  `<path d="${d}" fill="none" stroke="${palette.primaryDark}" stroke-width="20"/>` +
  `<path d="${ext}" fill="none" stroke="${palette.primaryLight}" stroke-width="16"/>`;
parts.push(`<defs>${crossings.map((yc, i) => `<clipPath id="h${i}"><rect x="${sx0}" y="${yc - half + 7}" width="${sx1 - sx0}" height="${2 * half - 14}"/></clipPath>`).join('')}</defs>`);
const strands = [strand(L), strand(R)];
for (const s of strands) parts.push(ribbon(s.d, false));
for (const s of strands) for (const g of s.segs) if (g.inFront) parts.push(ribbon(g.seg, `h${g.i}`, g.ext));

// ---- One crossing, stitch by stitch ----
const xs = [182, 212, 242, 272], yb = 150, yt = 66, r = 10;
const before = ['a', 'b', 'c', 'd'], after = ['c', 'd', 'a', 'b'];
const pos = (lbl, row) => xs[row.indexOf(lbl)];
const link = (lbl, col, halo) => {
  const d = `M${pos(lbl, before)} ${yb - r} C${pos(lbl, before)} ${(yb + yt) / 2} ${pos(lbl, after)} ${(yb + yt) / 2} ${pos(lbl, after)} ${yt + r}`;
  return (halo ? `<path d="${d}" fill="none" stroke="${palette.white}" stroke-width="7"/>` : '') +
    `<path d="${d}" fill="none" stroke="${col}" stroke-width="3"/>`;
};
for (const l of ['a', 'b']) parts.push(link(l, back, false));
for (const l of ['c', 'd']) parts.push(link(l, front, true));
const stitch = (x, y, lbl) => {
  const held = lbl === 'c' || lbl === 'd';
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${held ? front : palette.white}" stroke="${held ? front : palette.grey}" stroke-width="2"/>` +
    text(x, y + 5, lbl, { size: 14, anchor: 'middle', fill: held ? palette.white : palette.text, weight: 600 });
};
before.forEach((l, i) => parts.push(stitch(xs[i], yb, l)));
after.forEach((l, i) => parts.push(stitch(xs[i], yt, l)));
parts.push(text(227, yt - 20, 'after crossing', { size: 14, anchor: 'middle', fill: palette.grey }));
parts.push(text(227, yb + 30, 'before crossing', { size: 14, anchor: 'middle', fill: palette.grey }));
parts.push(text(164, 202, 'c, d: held in front', { size: 14, fill: front, weight: 600 }));
parts.push(text(164, 220, 'a, b: knitted first', { size: 14, fill: palette.grey }));

process.stdout.write(svgDocument({
  height: 230,
  title: 'A cable: two groups of stitches cross. Stitches c and d are held in front on a cable needle while a and b are knitted, so a b c d becomes c d a b; repeated every few rows on a purl background, the crossings make a rope.',
  body: parts.join('\n'),
}));
