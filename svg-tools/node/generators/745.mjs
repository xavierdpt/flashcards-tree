// Card 745: why UV islands need a margin. A row of texels across the gap between two islands, at
// mipmap levels 0 to 3: each level averages pairs of texels of the level above, so the 2-texel gap of
// level 0 is gone at level 1 (A and B texels become neighbours, which filtering blends), and at
// level 3 the islands' colours are averaged into one texel.
import { line, palette, svgDocument, text } from '../lib/svg.mjs';

const P = palette;
const X0 = 72; // left of the texel rows
const RW = 240; // width of every row
const RH = 28; // row height

// colours of island A, the empty margin, island B (tints, so dark labels stay readable)
const COL = { A: [0x64, 0xb5, 0xf6], gap: [0xff, 0xff, 0xff], B: [0xff, 0xb7, 0x4d] };
const hex = (rgb) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;

// level 0: A A A gap gap B B B; each texel is a mix {A, gap, B} of weights summing to 1
const level0 = ['A', 'A', 'A', 'gap', 'gap', 'B', 'B', 'B'].map((k) => ({ A: 0, gap: 0, B: 0, [k]: 1 }));
const levels = [level0];
while (levels.at(-1).length > 1) {
  const prev = levels.at(-1);
  levels.push(Array.from({ length: prev.length / 2 }, (_, i) => {
    const a = prev[2 * i], b = prev[2 * i + 1];
    return { A: (a.A + b.A) / 2, gap: (a.gap + b.gap) / 2, B: (a.B + b.B) / 2 };
  }));
}

const FRAC = { 0.125: '⅛', 0.25: '¼', 0.375: '⅜', 0.5: '½', 0.75: '¾', 1: '' };
const label = (m) => {
  const parts = ['A', 'gap', 'B'].filter((k) => m[k] > 0);
  if (parts.length === 1) return parts[0] === 'gap' ? '' : parts[0];
  if (parts.every((k) => m[k] === 0.5)) return parts.join('+'); // narrow texels: equal halves
  return parts.map((k) => `${FRAC[m[k]]}${k}`).join(' + ');
};
const colour = (m) => hex([0, 1, 2].map((c) => m.A * COL.A[c] + m.gap * COL.gap[c] + m.B * COL.B[c]));

const notes = [
  'a margin of 2 texels',
  'no empty texel left: A and B blend',
  'each texel mixes island and margin',
  'A and B averaged together',
];

const parts = [];
const Y0 = 36;
const STEP = 58;
levels.forEach((row, l) => {
  const y = Y0 + l * STEP;
  const w = RW / row.length;
  parts.push(text(8, y + RH / 2 + 5, `level ${l}`, { size: 14, weight: 600 }));
  row.forEach((m, i) => {
    const x = X0 + i * w;
    parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${RH}" fill="${colour(m)}" stroke="${P.grey}" stroke-width="1"/>`);
    const s = label(m);
    if (s) parts.push(text(x + w / 2, y + RH / 2 + 5, s, { anchor: 'middle', size: 13, fill: P.text, weight: 600 }));
  });
  parts.push(text(X0 + RW / 2, y + RH + 17, notes[l], { anchor: 'middle', size: 13, fill: l === 1 ? P.primaryDark : P.grey, weight: l === 1 ? 700 : 400 }));
});

// level 0: the margin, outlined
{
  const w = RW / 8;
  parts.push(`<rect x="${X0 + 3 * w}" y="${Y0}" width="${2 * w}" height="${RH}" fill="none" stroke="${P.primaryDark}" stroke-width="2.5"/>`);
}
// level 1: the boundary where texels tinted by A and by B are now neighbours
{
  const x = X0 + RW / 2;
  const y = Y0 + STEP;
  parts.push(line(x, y - 4, x, y + RH + 4, { stroke: P.primaryDark, width: 2.5 }));
}

// island names above level 0
parts.push(text(X0 + 1.5 * (RW / 8), 22, 'island A', { anchor: 'middle', size: 14, weight: 700 }));
parts.push(text(X0 + 6.5 * (RW / 8), 22, 'island B', { anchor: 'middle', size: 14, weight: 700 }));

process.stdout.write(svgDocument({
  height: Y0 + 3 * STEP + RH + 26,
  title: 'A row of texels across a 2-texel margin between UV islands A and B, at mipmap levels 0 to 3: ' +
    'each level averages pairs of texels, so no empty texel is left at level 1, where texels tinted by A and by B touch, ' +
    'and at level 3 both islands are averaged into one texel.',
  body: parts.join('\n'),
}));
