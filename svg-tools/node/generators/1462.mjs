// Card 1462: a pattern piece marked "cut on fold" is drafted as a half, laid with its fold line on the fold of
// doubled fabric and cut once, giving the whole symmetric piece; in the UV layout it is one symmetric island with
// no seam along the fold. Left: the half pattern of a bodice back against the fold of doubled fabric, with the
// "place on fold" bracket. Right: the UV island, the whole piece, stripes continuous across the fold line.
import { line, palette, svgDocument, text } from '../lib/svg.mjs';

const P = palette;
const W = 320;
const SC = 1.05;

// the half piece, x from the fold (0) outwards, y down
const HALF = 'M0 6 Q12 6 18 0 L44 8 Q38 26 41 34 Q44 42 49 46 L47 92 L0 90 Z';
const halfPath = (ox, oy, mirror = false) =>
  `<path d="${HALF}" transform="translate(${ox} ${oy}) scale(${mirror ? -SC : SC} ${SC})"`;

const parts = [`<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="${P.text}"/></marker></defs>`];

// ---- left: half pattern on the folded fabric
parts.push(text(78, 24, 'pattern on the fold', { anchor: 'middle', size: 14, weight: 700 }));
const FX = 30, FY = 44, FW = 104, FH = 120; // fabric (fold on the left edge)
parts.push(`<rect x="${FX + 5}" y="${FY + 5}" width="${FW}" height="${FH}" fill="${P.bg}" stroke="${P.greyLight}" stroke-width="1"/>`); // lower layer
parts.push(`<rect x="${FX}" y="${FY}" width="${FW}" height="${FH}" fill="${P.white}" stroke="${P.greyLight}" stroke-width="1"/>`);
parts.push(line(FX, FY, FX, FY + FH, { stroke: P.text, width: 2.5 }));
parts.push(`<text x="${FX - 8}" y="${FY + FH / 2}" text-anchor="middle" font-size="13" fill="${P.text}" transform="rotate(-90 ${FX - 8} ${FY + FH / 2})">fold</text>`);
parts.push(`${halfPath(FX, FY + 12)} fill="${P.primaryLight}" stroke="${P.primary}" stroke-width="${2 / SC}" stroke-linejoin="round"/>`);
// "place on fold" bracket: a line parallel to the fold, legs with arrows to the fold
const bx = FX + 30, b1 = FY + 54, b2 = FY + 94;
parts.push(line(bx, b1, bx, b2, { stroke: P.text, width: 1.5 }));
parts.push(line(bx, b1, FX + 3, b1, { stroke: P.text, width: 1.5, markerEnd: 'url(#ar)' }));
parts.push(line(bx, b2, FX + 3, b2, { stroke: P.text, width: 1.5, markerEnd: 'url(#ar)' }));
parts.push(text(78, 186, 'half drafted, cut once', { anchor: 'middle', size: 13, fill: P.grey }));

parts.push(line(160, 14, 160, 196, { stroke: P.greyLight, width: 1 }));

// ---- right: the UV island, the whole piece
parts.push(text(240, 24, 'UV island', { anchor: 'middle', size: 14, weight: 700 }));
const CX = 240, CY = 56;
parts.push(`<clipPath id="isl">${halfPath(CX, CY)}/>${halfPath(CX, CY, true)}/></clipPath>`);
const stripes = [];
for (let y = CY + 6; y < CY + 100; y += 10) stripes.push(`<rect x="${CX - 60}" y="${y}" width="120" height="5"/>`);
parts.push(`<g clip-path="url(#isl)"><rect x="${CX - 60}" y="${CY - 4}" width="120" height="110" fill="${P.primaryLight}"/><g fill="${P.primary}">${stripes.join('')}</g></g>`);
// outline of the whole piece: the two halves' outer edges (the fold edge is interior)
const OUTER = 'M0 6 Q12 6 18 0 L44 8 Q38 26 41 34 Q44 42 49 46 L47 92 L0 90';
for (const s of [SC, -SC]) parts.push(`<path d="${OUTER}" transform="translate(${CX} ${CY}) scale(${s} ${SC})" fill="none" stroke="${P.text}" stroke-width="${2 / SC}" stroke-linejoin="round"/>`);
parts.push(line(CX, CY + 2, CX, CY + 98, { stroke: P.grey, width: 1.5, strokeDasharray: '4 3' }));
parts.push(text(240, 186, 'one whole island', { anchor: 'middle', size: 13, fill: P.grey }));

parts.push(text(W / 2, 214, 'the fold line is not a UV seam', { anchor: 'middle', size: 13, weight: 700, fill: P.text }));

process.stdout.write(svgDocument({
  height: 226,
  title: 'Left: the half pattern of a bodice back laid against the fold of doubled fabric, with the "place on fold" ' +
    'bracket pointing to the fold; it is cut once. Right: its UV island is the whole symmetric piece, with stripes ' +
    'running straight across the fold line, shown dashed: the fold is not a UV seam.',
  body: parts.join('\n'),
}));
