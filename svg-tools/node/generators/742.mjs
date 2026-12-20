// Card 742: overlapping UV islands share texels, so anything painted in the overlap appears on both parts of the
// surface. Left: the UV layout, a "front" island overlapped by a "sleeve" island (turned 180°), a logo (star)
// painted in the shared area. Right: the model, front panel and sleeve: the logo appears on the front and near the
// sleeve's cuff.
import { line, palette, svgDocument, text } from '../lib/svg.mjs';

const P = palette;
const W = 320;
const A = P.series[0], B = P.series[1], LOGO = P.series[3];

const parts = [];
const rect = (x, y, w, h, c, op = 0.25) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" fill-opacity="${op}" stroke="${c}" stroke-width="2"/>`;
const star = (cx, cy, r) => {
  const ps = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r * 0.45 : r;
    ps.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `<polygon points="${ps.join(' ')}" fill="${LOGO}" stroke="${P.white}" stroke-width="1" stroke-linejoin="round"/>`;
};
const halo = { stroke: P.white, strokeWidth: 4, paintOrder: 'stroke', strokeLinejoin: 'round' };

// geometry: front island 60×86, sleeve island 40×30 (turned 180° in UV)
const FW = 60, FH = 86, SW = 40, SH = 30;
const uvF = [24, 58], uvS = [66, 68]; // top-left corners in UV
const STAR = [75, 82]; // painted in the overlap
const mF = [196, 62], mS = [256, 62]; // top-left corners on the model (sleeve attached at the shoulder)
// front: translation; sleeve: rotation by 180° (UV top-left ↔ model bottom-right)
const onFront = [mF[0] + STAR[0] - uvF[0], mF[1] + STAR[1] - uvF[1]];
const onSleeve = [mS[0] + SW - (STAR[0] - uvS[0]), mS[1] + SH - (STAR[1] - uvS[1])];

// ---- left: UV layout
parts.push(text(74, 24, 'UV layout', { anchor: 'middle', size: 14, weight: 700 }));
parts.push(`<rect x="10" y="40" width="128" height="128" fill="none" stroke="${P.grey}" stroke-width="1"/>`);
parts.push(rect(...uvF, FW, FH, A));
parts.push(rect(...uvS, SW, SH, B));
parts.push(star(...STAR, 8));
parts.push(text(uvF[0] + FW / 2 - 4, uvF[1] + FH - 12, 'front', { anchor: 'middle', size: 13, weight: 700, fill: A, ...halo }));
parts.push(text(uvS[0] + SW / 2 + 6, uvS[1] - 6, 'sleeve', { anchor: 'middle', size: 13, weight: 700, fill: B, ...halo }));
parts.push(text(74, 188, 'islands overlap', { anchor: 'middle', size: 13, fill: P.grey }));

parts.push(line(160, 14, 160, 200, { stroke: P.greyLight, width: 1 }));

// ---- right: the model
parts.push(text(240, 24, 'model', { anchor: 'middle', size: 14, weight: 700 }));
parts.push(rect(...mF, FW, FH, A));
parts.push(rect(...mS, SW, SH, B));
parts.push(star(...onFront, 8), star(...onSleeve, 8));
parts.push(text(mF[0] + FW / 2, mF[1] + FH - 12, 'front', { anchor: 'middle', size: 13, weight: 700, fill: A, ...halo }));
parts.push(text(mS[0] + SW / 2, mS[1] + SH + 18, 'sleeve', { anchor: 'middle', size: 13, weight: 700, fill: B, ...halo }));
parts.push(text(240, 188, 'logo on both parts', { anchor: 'middle', size: 13, fill: P.grey }));

parts.push(text(W / 2, 222, 'one logo painted, two copies on the model', { anchor: 'middle', size: 13, weight: 700, fill: LOGO }));

process.stdout.write(svgDocument({
  height: 234,
  title: 'Left: a UV layout where a sleeve island overlaps the front island, with a star logo painted in the shared ' +
    'area. Right: the model, a front panel with the sleeve attached at the shoulder: the logo appears twice, on the ' +
    'front and near the cuff of the sleeve.',
  body: parts.join('\n'),
}));
