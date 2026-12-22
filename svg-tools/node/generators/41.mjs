// Card 41: woven vs knit. Left: two sets of threads interlaced at right angles (one weft thread
// highlighted). Right: one yarn formed into interlocking loops (one row highlighted). The knit is
// seen from the knit side: the legs of each loop pass over the head of the loop below.
import { svgDocument, text, palette } from '../lib/svg.mjs';

const hi = palette.primary, lo = palette.greyLight, warp = palette.grey, w = palette.white;
const parts = [];

// ---- woven: plain weave, the crossings alternate over and under ----
const n = 6, p = 22, x0 = 14, y0 = 34, S = n * p;
const c = (k) => k * p + p / 2;
const seg = (x1, y1, x2, y2, col) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${w}" stroke-width="13"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="9"/>`;
for (let i = 0; i < n; i++) parts.push(seg(x0 + c(i), y0, x0 + c(i), y0 + S, warp));
for (let j = 0; j < n; j++) parts.push(seg(x0, y0 + c(j), x0 + S, y0 + c(j), j === 2 ? hi : lo));
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
  if ((i + j) % 2) {
    const x = x0 + c(i), y = y0 + c(j);
    parts.push(seg(x, y - 7, x, y + 7, warp), `<line x1="${x}" y1="${y - 8}" x2="${x}" y2="${y + 8}" stroke="${warp}" stroke-width="9"/>`);
  }
}

// ---- knit: each row is one curve; t runs over 2 pi per stitch, feet at t = 0, head at t = pi ----
const W = 33, H = 19, A = 7, rowH = 24, st = 4, kx = 174, ky = y0 + 21, rows = 5;
const pt = (t, r) => [kx + W * t / (2 * Math.PI) + A * Math.sin(2 * t), ky + r * rowH - H * -Math.cos(t)];
const curve = (a, b, r) => {
  const q = [];
  const k = Math.ceil((b - a) * 6);
  for (let i = 0; i <= k; i++) q.push(pt(a + (b - a) * i / k, r).map((v) => v.toFixed(1)).join(' '));
  return `M${q.join('L')}`;
};
const yarn = (d, col, halo) => (halo ? `<path d="${d}" fill="none" stroke="${w}" stroke-width="7.5"/>` : '') +
  `<path d="${d}" fill="none" stroke="${col}" stroke-width="4.5" stroke-linecap="butt" stroke-linejoin="round"/>`;
const rowCol = (r) => (r === 2 ? hi : lo);
for (let r = 0; r < rows; r++) parts.push(yarn(curve(0, 2 * Math.PI * st, r), rowCol(r)));
for (let r = 0; r < rows; r++) for (let s = 0; s < 2 * st; s++) {
  const m = Math.PI * (s + 0.5);
  parts.push(yarn(curve(m - 0.6, m + 0.6, r), rowCol(r), true));
}

const mid1 = x0 + S / 2, mid2 = kx + W * st / 2, yb = y0 + S + 24;
parts.push(text(mid1, 22, 'woven', { size: 15, weight: 600, anchor: 'middle' }));
parts.push(text(mid2, 22, 'knit', { size: 15, weight: 600, anchor: 'middle' }));
parts.push(text(mid1, yb, 'two sets of threads,', { size: 14, anchor: 'middle' }), text(mid1, yb + 18, 'at right angles', { size: 14, anchor: 'middle' }));
parts.push(text(mid2, yb, 'one yarn,', { size: 14, anchor: 'middle' }), text(mid2, yb + 18, 'interlocking loops', { size: 14, anchor: 'middle' }));

process.stdout.write(svgDocument({
  height: yb + 30,
  title: 'A woven fabric interlaces two sets of threads at right angles; a knit fabric is one yarn formed into rows of interlocking loops.',
  body: parts.join('\n'),
}));
