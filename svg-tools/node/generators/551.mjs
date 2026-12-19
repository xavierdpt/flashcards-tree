// Card 551: a woven fabric is stiff along the warp but stretchy on the bias. Two patches of the same
// weave pulled vertically: along the warp, the yarns themselves must stretch, so the patch barely
// lengthens; on the bias (yarns at 45° to the load), the square cells shear into rhombi by rotating
// at the crossings (yarn lengths unchanged), so the patch lengthens and narrows.
import { arrowMarker, line, palette, svgDocument, text } from '../lib/svg.mjs';

const P = palette;
const N = 4; // cells per side
const L = 80; // yarn length across the patch
const CY = 132; // centre height of both patches

const parts = [`<defs>${arrowMarker('pull', P.text, 7)}</defs>`];

/** Patch spanned by yarn vectors a and b, centred at c: point at lattice coordinates (u, v) in [0, 1]. */
const at = (c, a, b) => (u, v) => [c[0] + (u - 0.5) * a[0] + (v - 0.5) * b[0], c[1] + (u - 0.5) * a[1] + (v - 0.5) * b[1]];
const pts = (ps) => ps.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');

function patch(c, a, b, { dashed = false } = {}) {
  const p = at(c, a, b);
  const out = [];
  if (!dashed) {
    // one highlighted cell, to follow how a square of the weave deforms
    const i = 1, j = 2;
    out.push(`<polygon points="${pts([p(i / N, j / N), p((i + 1) / N, j / N), p((i + 1) / N, (j + 1) / N), p(i / N, (j + 1) / N)])}" fill="${P.primaryLight}"/>`);
  }
  const style = dashed ? { stroke: P.greyLight, width: 1, strokeDasharray: '3 3' } : { stroke: P.primary, width: 1.8 };
  for (let k = 0; k <= N; k++) {
    const t = k / N;
    if (!dashed || k === 0 || k === N) {
      out.push(line(...p(t, 0), ...p(t, 1), style));
      out.push(line(...p(0, t), ...p(1, t), style));
    }
  }
  return out.join('\n');
}

/** Pull arrows above and below a patch whose top and bottom are at yTop and yBot. */
function pulls(x, yTop, yBot) {
  return [
    line(x, yTop - 4, x, yTop - 26, { stroke: P.text, width: 2, markerEnd: 'url(#pull)' }),
    line(x, yBot + 4, x, yBot + 26, { stroke: P.text, width: 2, markerEnd: 'url(#pull)' }),
  ].join('\n');
}

// ---- left: pulled along the warp (warp yarns vertical, weft horizontal)
{
  const c = [80, CY];
  parts.push(text(80, 22, 'along the warp', { anchor: 'middle', size: 15, weight: 700 }));
  parts.push(patch(c, [L, 0], [0, L], { dashed: true }));
  const s = 1.05; // the yarns themselves stretch only a little
  parts.push(patch(c, [L * 0.99, 0], [0, L * s]));
  parts.push(pulls(80, CY - (L * s) / 2, CY + (L * s) / 2));
  parts.push(text(80, 246, 'yarns must stretch', { anchor: 'middle', size: 14, fill: P.grey }));
  parts.push(text(80, 265, 'stiff', { anchor: 'middle', size: 15, weight: 700, fill: P.text }));
}

parts.push(line(160, 40, 160, 268, { stroke: P.greyLight, width: 1 }));

// ---- right: pulled on the bias (yarns at ±45° to the load)
{
  const c = [240, CY];
  const yarns = (deg) => {
    const r = (deg * Math.PI) / 180;
    return [[L * Math.sin(r), L * Math.cos(r)], [-L * Math.sin(r), L * Math.cos(r)]];
  };
  parts.push(text(240, 22, 'on the bias (45°)', { anchor: 'middle', size: 15, weight: 700 }));
  parts.push(patch(c, ...yarns(45), { dashed: true }));
  // same yarn length, smaller angle to the load: the cells become rhombi
  const theta = 30;
  parts.push(patch(c, ...yarns(theta)));
  const half = L * Math.cos((theta * Math.PI) / 180);
  parts.push(pulls(240, CY - half, CY + half));
  parts.push(text(240, 246, 'weave shears', { anchor: 'middle', size: 14, fill: P.grey }));
  parts.push(text(240, 265, 'stretchy, narrows', { anchor: 'middle', size: 15, weight: 700, fill: P.primaryDark }));
}

process.stdout.write(svgDocument({
  height: 278,
  title: 'The same woven patch pulled vertically: along the warp it barely lengthens because the yarns must stretch; ' +
    'on the bias, with yarns at 45° to the load, the square cells shear into rhombi, so the patch lengthens and narrows.',
  desc: 'Dashed grey outlines show each patch before loading; the blue grid is the loaded weave, with one cell shaded.',
  body: parts.join('\n'),
}));
