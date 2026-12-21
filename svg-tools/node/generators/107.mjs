// Card 107: seed stitch vs 1x1 rib, both seen from the right side. In rib the knits stack on knits
// and the purls on purls, forming columns; in seed stitch each knit sits on a purl and each purl on
// a knit, so the stitches alternate in both directions.
import { svgDocument, text, palette } from '../lib/svg.mjs';

const knitC = palette.primary, purlC = palette.series[1];
const n = 6, cell = 20;

const knit = (x, y) => `<path d="M${x - 5} ${y - 6} L${x} ${y + 6} L${x + 5} ${y - 6}" fill="none" stroke="${knitC}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
const purl = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="3" fill="none" stroke="${purlC}" stroke-width="2"/>`;

function swatch(gx, gy, isKnit) {
  const out = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const x = gx + c * cell, y = gy + r * cell, k = isKnit(r, c);
      out.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${k ? palette.white : palette.bg}" stroke="${palette.greyLight}" stroke-width="0.75"/>`);
      out.push((k ? knit : purl)(x + cell / 2, y + cell / 2));
    }
  }
  return out.join('');
}

const gy = 32, w = n * cell;
const lx = 24, rx = 320 - 24 - w;
const by = gy + n * cell;

const body = [
  text(lx + w / 2, 22, '1x1 rib', { size: 15, weight: 600, anchor: 'middle' }),
  text(rx + w / 2, 22, 'seed stitch', { size: 15, weight: 600, anchor: 'middle' }),
  swatch(lx, gy, (r, c) => c % 2 === 0),
  swatch(rx, gy, (r, c) => (r + c) % 2 === 0),
  text(lx + w / 2, by + 20, 'columns', { size: 14, anchor: 'middle', fill: palette.grey }),
  text(rx + w / 2, by + 20, 'alternates both ways', { size: 14, anchor: 'middle', fill: palette.grey }),
  // key
  knit(104, by + 47),
  text(114, by + 52, 'knit', { size: 14 }),
  purl(182, by + 47),
  text(194, by + 52, 'purl', { size: 14 }),
].join('\n');

process.stdout.write(svgDocument({
  height: by + 64,
  title: 'Knit and purl stitches seen from the right side: in 1x1 rib they form columns, in seed stitch they alternate in both directions like a checkerboard.',
  body,
}));
