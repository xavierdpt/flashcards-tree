// Card 1467: horizontal stripes match across a side seam when the points sewn together get the same v, up to a
// whole number of stripe repeats. Two panels, each: the UV square with a striped texture, the front and back
// islands (the edges sewn together in red), and below, the two pieces sewn at that seam. Left: the back island
// is offset by half a repeat in v, the stripes jump at the seam. Right: offset by exactly one repeat, they
// continue.
import { line, palette, svgDocument, text } from '../lib/svg.mjs';

const P = palette;
const W = 320;
const SEAM = P.series[3];
const BAND = 8, REP = 2 * BAND; // stripe: 8 dark, 8 light
const S = 110, Y0 = 44; // UV square
const IW = 36, IH = 60; // island size
const SY = 190; // top of the sewn view

const parts = [];
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}"${extra}/>`;

// dark bands of the texture inside [x, x+w] × [y, y+h], where the texture's v phase at drawing row y is vy
const bands = (x, y, w, h, vy, opacity = 1) => {
  const out = [];
  const first = Math.floor((vy - Y0) / REP) * REP + Y0; // a band start at or above vy
  for (let b = first; b < vy + h; b += REP) {
    const top = Math.max(b, vy), bot = Math.min(b + BAND, vy + h);
    if (bot > top) out.push(rect(x, y + (top - vy), w, bot - top, P.primary, opacity < 1 ? ` fill-opacity="${opacity}"` : ''));
  }
  return out.join('');
};

const panel = (cx, backOffset, title, caption, ok) => {
  const X0 = cx - S / 2;
  parts.push(text(cx, 26, title, { anchor: 'middle', size: 13, weight: 700 }));
  // UV square with the texture, faint
  parts.push(rect(X0, Y0, S, S, P.white, ` stroke="${P.grey}" stroke-width="1"`));
  parts.push(bands(X0, Y0, S, S, Y0, 0.18));
  // islands
  const fx = X0 + 14, fy = Y0 + 20;
  const bx = X0 + 60, by = fy + backOffset;
  for (const [x, y, name] of [[fx, fy, 'front'], [bx, by, 'back']]) {
    parts.push(rect(x, y, IW, IH, P.white));
    parts.push(bands(x, y, IW, IH, y));
    parts.push(rect(x, y, IW, IH, 'none', ` stroke="${P.text}" stroke-width="1.5"`));
    parts.push(text(x + IW / 2, y - 4, name, { anchor: 'middle', size: 13, fill: P.text }));
  }
  parts.push(line(fx + IW, fy, fx + IW, fy + IH, { stroke: SEAM, width: 3 }));
  parts.push(line(bx, by, bx, by + IH, { stroke: SEAM, width: 3 }));
  // sewn: front's red edge against back's red edge, the sewn points at the same height
  const px = cx - IW;
  parts.push(bands(px, SY, IW, IH, fy), bands(px + IW, SY, IW, IH, by));
  parts.push(rect(px, SY, 2 * IW, IH, 'none', ` stroke="${P.text}" stroke-width="1.5"`));
  parts.push(line(px + IW, SY - 6, px + IW, SY + IH + 6, { stroke: SEAM, width: 3 }));
  parts.push(text(cx, SY - 12, 'sewn', { anchor: 'middle', size: 13, fill: P.grey }));
  parts.push(text(cx, SY + IH + 22, caption, { anchor: 'middle', size: 13, weight: 700, fill: ok ? P.series[2] : SEAM }));
};

panel(80, BAND, 'v off by ½ repeat', 'stripes jump', false);
parts.push(line(160, 14, 160, 280, { stroke: P.greyLight, width: 1 }));
panel(240, REP, 'v off by 1 repeat', 'stripes match', true);

process.stdout.write(svgDocument({
  height: 290,
  title: 'Two layouts of a front and a back island on a horizontally striped texture, with the edges sewn together at ' +
    'the side seam in red, and below each the two pieces sewn at that seam. Left: the back island is offset by half a ' +
    'stripe repeat in v, so the stripes jump at the seam. Right: it is offset by exactly one repeat, so the stripes match.',
  body: parts.join('\n'),
}));
