// Card 741: a garment's UV layout can be taken from its sewing pattern, because each flat piece is only bent,
// barely stretched, when draped. An A-line skirt of two panels (front, back): left, the two flat pattern pieces
// in the unit UV square, annular sectors (the exact development of a cone frustum); right, the draped skirt,
// the front panel seen from the front. Radial lines of the pattern become the waist-to-hem lines of the skirt;
// the side seams (red) are the straight sides of the pieces.
import { line, palette, svgDocument, text } from '../lib/svg.mjs';

const P = palette;
const W = 320;
const SEAM = P.series[3];
const FRONT = P.series[0], BACK = P.series[1];
const NL = 6; // strips between radial lines

// the skirt: a cone frustum, waist radius RW, hem radius RH, height H (drawing units)
const RW = 22, RH = 48, H = 80;
const L = Math.hypot(H, RH - RW); // slant length
const D1 = (RW * L) / (RH - RW); // apex to waist, along the slant
const D2 = D1 + L; // apex to hem
const PHI = (Math.PI * RH) / D2; // angle of the sector of one panel (half the frustum)

const parts = [];
const pts = (ps) => ps.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
const poly = (ps, fill, stroke, opacity = 0.22) =>
  `<polygon points="${pts(ps)}" fill="${fill}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"/>`;
const range = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
const seam = (a, b) => line(...a, ...b, { stroke: SEAM, width: 3, strokeLinecap: 'round' });

// ---- left: the pattern pieces in the UV square
parts.push(text(77, 24, 'flat pattern', { anchor: 'middle', size: 14, weight: 700 }));
const X0 = 12, Y0 = 40, S = 130;
parts.push(`<rect x="${X0}" y="${Y0}" width="${S}" height="${S}" fill="none" stroke="${P.grey}" stroke-width="1"/>`);
const SC = 0.55; // uniform scale from the skirt to UV
const piece = (apexY, colour, name) => {
  const cx = X0 + S / 2;
  const at = (rho, a) => [cx + rho * SC * Math.sin(a), apexY + rho * SC * Math.cos(a)];
  const angles = range(24).map((s) => -PHI / 2 + s * PHI);
  const outer = angles.map((a) => at(D2, a));
  const inner = angles.map((a) => at(D1, a)).reverse();
  parts.push(poly([...outer, ...inner], colour, colour));
  for (let k = 1; k < NL; k++) {
    const a = -PHI / 2 + (k * PHI) / NL;
    parts.push(line(...at(D1, a), ...at(D2, a), { stroke: colour, width: 1, strokeOpacity: 0.6 }));
  }
  parts.push(seam(at(D1, -PHI / 2), at(D2, -PHI / 2)), seam(at(D1, PHI / 2), at(D2, PHI / 2)));
  const [mx, my] = at((D1 + D2) / 2 + 4, 0);
  parts.push(text(mx, my + 5, name, { anchor: 'middle', size: 14, weight: 700, stroke: P.white, strokeWidth: 4, paintOrder: 'stroke', strokeLinejoin: 'round' }));
};
const top = D1 * SC * Math.cos(PHI / 2); // apex to the ends of the waist arc
piece(Y0 + 10 - top, FRONT, 'front');
piece(Y0 + 70 - top, BACK, 'back');

parts.push(line(160, 14, 160, 198, { stroke: P.greyLight, width: 1 }));

// ---- right: the draped skirt (front view, from slightly above)
parts.push(text(240, 24, 'draped skirt', { anchor: 'middle', size: 14, weight: 700 }));
{
  const cx = 240, yW = 66, yH = yW + H, ryW = 5, ryH = 12;
  const ring = (r, ry, y, sign) => range(24).map((s) => { const t = s * Math.PI; return [cx - r * Math.cos(t), y + sign * ry * Math.sin(t)]; });
  // inside of the back panel, seen through the waist opening
  parts.push(poly([...ring(RW, ryW, yW, -1), ...ring(RW, ryW, yW, 1).reverse()], BACK, BACK, 0.35));
  // the front panel
  parts.push(poly([...ring(RW, ryW, yW, 1), ...ring(RH, ryH, yH, 1).reverse()], FRONT, FRONT));
  for (let k = 1; k < NL; k++) {
    const t = (k * Math.PI) / NL;
    parts.push(line(cx - RW * Math.cos(t), yW + ryW * Math.sin(t), cx - RH * Math.cos(t), yH + ryH * Math.sin(t),
      { stroke: FRONT, width: 1, strokeOpacity: 0.6 }));
  }
  parts.push(seam([cx - RW, yW], [cx - RH, yH]), seam([cx + RW, yW], [cx + RH, yH]));
  parts.push(text(cx, yW + H / 2 + 8, 'front', { anchor: 'middle', size: 14, weight: 700, stroke: P.white, strokeWidth: 4, paintOrder: 'stroke', strokeLinejoin: 'round' }));
  parts.push(text(cx, 190, 'side seams in red', { anchor: 'middle', size: 13, fill: SEAM }));
}

parts.push(text(77, 190, 'pieces = UV islands', { anchor: 'middle', size: 13, fill: P.grey }));
parts.push(text(W / 2, 220, 'each piece is bent, barely stretched', { anchor: 'middle', size: 13, fill: P.grey }));

process.stdout.write(svgDocument({
  height: 232,
  title: 'An A-line skirt made of two panels. Left: the flat front and back pattern pieces, annular sectors, lying in ' +
    'the unit UV square as two islands. Right: the draped skirt, whose front panel is the same piece bent into part of ' +
    'a cone: the radial lines of the pattern become the lines from waist to hem, and the straight sides of the pieces ' +
    'are the side seams, in red.',
  body: parts.join('\n'),
}));
