// Card 87: gauge. A knitted swatch with a 10 cm square marked on it: the gauge is the number of
// stitches across that width and the number of rows up that height.
import { svgDocument, text, line, arrowMarker, palette } from '../lib/svg.mjs';

const st = palette.primary, rw = palette.series[1], lo = palette.greyLight;
const S = 128, nSt = 8, nRw = 10;                 // the 10 cm square, stitches and rows inside it
const cw = S / nSt, ch = S / nRw;                 // stitch width, row height
const cols = nSt + 2, rows = nRw + 2;             // the swatch: one stitch and one row of margin
const sx = 24, sy = 12;                           // swatch top-left
const qx = sx + cw, qy = sy + ch;                 // square top-left
const hiRow = 4, hiCol = 5;                       // the row and the column counted (inside the square)

const knit = (x, y, col) => `<path d="M${x - 5} ${y - 4.5} L${x} ${y + 4.5} L${x + 5} ${y - 4.5}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;

// arrowMarker() points along the line; the start of a dimension line needs one pointing backwards
const backMarker = `<marker id="ab" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M10 0L0 5L10 10z" fill="${palette.text}"/></marker>`;
const parts = [`<defs>${arrowMarker('a', palette.text, 7)}${backMarker}</defs>`];
parts.push(`<rect x="${sx}" y="${sy}" width="${cols * cw}" height="${rows * ch}" rx="3" fill="${palette.bg}"/>`);
for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
  const inSq = r >= 1 && r <= nRw && c >= 1 && c <= nSt;
  const col = inSq && r === hiRow + 1 ? st : inSq && c === hiCol + 1 ? rw : lo;
  parts.push(knit(sx + c * cw + cw / 2, sy + r * ch + ch / 2, col));
}
parts.push(`<rect x="${qx}" y="${qy}" width="${S}" height="${S}" fill="none" stroke="${palette.text}" stroke-width="1.5" stroke-dasharray="5 3"/>`);

// dimension lines: 10 cm across (below) and 10 cm up (right)
const dimY = sy + rows * ch + 14, dimX = sx + cols * cw + 14;
parts.push(line(qx + 2, dimY, qx + S - 2, dimY, { width: 1.5, markerEnd: 'url(#a)', markerStart: 'url(#ab)' }));
parts.push(line(dimX, qy + S - 2, dimX, qy + 2, { width: 1.5, markerEnd: 'url(#a)', markerStart: 'url(#ab)' }));
parts.push(text(qx + S / 2, dimY + 20, '10 cm:', { size: 14, anchor: 'middle' }));
parts.push(text(qx + S / 2, dimY + 38, 'stitches across', { size: 15, anchor: 'middle', fill: st, weight: 600 }));
parts.push(text(dimX + 10, qy + S / 2 - 4, '10 cm:', { size: 14 }));
parts.push(text(dimX + 10, qy + S / 2 + 14, 'rows up', { size: 15, fill: rw, weight: 600 }));

process.stdout.write(svgDocument({
  height: dimY + 48,
  title: 'Gauge: on a knitted swatch, a 10 cm square is marked; the gauge is the number of stitches across it and the number of rows up it.',
  body: parts.join('\n'),
}));
