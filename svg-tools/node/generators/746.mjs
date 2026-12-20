// Card 746: packing should keep a garment's UV islands aligned with the fabric grain: then a striped texture runs
// the same way on every piece; free rotation packs tighter but turns the stripes at random angles. Grid: columns
// "grain aligned" / "rotated freely"; top row the UV square with a striped texture and three islands (front, back,
// sleeve) with their grain lines; bottom row the pieces as on the garment (grain vertical), with the stripes they
// get from the texture.
import { palette, svgDocument, text } from '../lib/svg.mjs';

const P = palette;
const W = 320;
const OK = P.series[2], BAD = P.series[3];
const S = 104, Y0 = 40; // UV square
const GY = 198; // centre line of the garment row
const BAND = 4, REP = 8; // vertical stripes in the texture

const SHAPES = {
  front: [[-14, -22], [14, -22], [16, 22], [-16, 22]],
  back: [[-14, -22], [14, -22], [16, 22], [-16, 22]],
  sleeve: [[-10, -11], [10, -11], [13, 11], [-13, 11]],
};
const rot = ([x, y], deg) => { const r = (deg * Math.PI) / 180; return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]; };
const fmt = (p) => p.map((n) => n.toFixed(1)).join(',');

const parts = [];
let clipN = 0;
// stripes in UV coordinates over the square [X0, X0+S] × [Y0, Y0+S]
const stripesUV = (X0, opacity = 1) => {
  const r = [];
  for (let x = X0; x < X0 + S; x += REP) r.push(`<rect x="${x}" y="${Y0 - 60}" width="${BAND}" height="${S + 120}"/>`);
  return `<g fill="${P.primary}"${opacity < 1 ? ` fill-opacity="${opacity}"` : ''}>${r.join('')}</g>`;
};
// a piece: outline polygon (absolute), stripes drawn through `transform` from UV space, grain arrow along `grainDeg`
const piece = (poly, stripes, transform, centre, grainDeg, name) => {
  const id = `c${clipN++}`;
  parts.push(`<clipPath id="${id}"><polygon points="${poly.map(fmt).join(' ')}"/></clipPath>`);
  parts.push(`<g clip-path="url(#${id})"><polygon points="${poly.map(fmt).join(' ')}" fill="${P.white}"/><g transform="${transform}">${stripes}</g></g>`);
  parts.push(`<polygon points="${poly.map(fmt).join(' ')}" fill="none" stroke="${P.text}" stroke-width="1.5" stroke-linejoin="round"/>`);
  const half = name === 'sleeve' ? 7 : 15;
  const [dx, dy] = rot([0, half], grainDeg);
  const A = [centre[0] - dx, centre[1] - dy], B = [centre[0] + dx, centre[1] + dy];
  parts.push(`<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="${P.text}" stroke-width="2"/>`);
  const ux = dx / half, uy = dy / half, s = 5;
  for (const [[x, y], sg] of [[A, -1], [B, 1]]) {
    const tip = [x + sg * ux * 1, y + sg * uy * 1];
    const base = [x - sg * ux * s, y - sg * uy * s];
    parts.push(`<polygon points="${fmt(tip)} ${fmt([base[0] - uy * s * 0.7, base[1] + ux * s * 0.7])} ${fmt([base[0] + uy * s * 0.7, base[1] - ux * s * 0.7])}" fill="${P.text}"/>`);
  }
};

const column = (cx, layout, title, colour, caption) => {
  const X0 = cx - S / 2;
  parts.push(text(cx, 22, title, { anchor: 'middle', size: 14, weight: 700, fill: colour }));
  parts.push(`<rect x="${X0}" y="${Y0}" width="${S}" height="${S}" fill="${P.white}" stroke="${P.grey}" stroke-width="1"/>`);
  parts.push(`<clipPath id="sq${cx}"><rect x="${X0}" y="${Y0}" width="${S}" height="${S}"/></clipPath><g clip-path="url(#sq${cx})">${stripesUV(X0, 0.15)}</g>`);
  const garmentX = { front: cx - 36, back: cx, sleeve: cx + 34 };
  for (const [name, [px, py, deg]] of Object.entries(layout)) {
    const pos = [X0 + px, Y0 + py];
    // in UV: the shape rotated by deg, at pos; the texture as is
    const uvPoly = SHAPES[name].map((p) => { const q = rot(p, deg); return [pos[0] + q[0], pos[1] + q[1]]; });
    piece(uvPoly, stripesUV(X0), '', pos, deg, name);
    // on the garment: the shape upright at G; the texture mapped by G + R(-deg)(uv - pos)
    const G = [garmentX[name], GY + (name === 'sleeve' ? -11 : 0)];
    const gPoly = SHAPES[name].map(([x, y]) => [G[0] + x, G[1] + y]);
    piece(gPoly, stripesUV(X0), `translate(${fmt(G)}) rotate(${-deg}) translate(${fmt(pos.map((n) => -n))})`, G, 0, name);
  }
  parts.push(text(cx, 244, caption, { anchor: 'middle', size: 13, weight: 700, fill: colour }));
};

parts.push(text(8, 96, 'UV', { size: 14, weight: 700 }));
parts.push(text(8, 202, 'garment', { size: 14, weight: 700 }));
parts.push(`<line x1="8" y1="158" x2="${W - 8}" y2="158" stroke="${P.greyLight}" stroke-width="1"/>`);

column(124, { front: [19, 52, 0], back: [53, 52, 0], sleeve: [86, 52, 0] }, 'grain aligned', OK, 'same direction');
column(252, { front: [28, 32, 90], back: [78, 36, -30], sleeve: [36, 80, 50] }, 'rotated freely', BAD, 'random angles');

process.stdout.write(svgDocument({
  height: 256,
  title: 'Two packings of the same three islands, front, back and sleeve, on a striped texture, each island with its ' +
    'grain line. Grain aligned: the islands are upright, so on the garment the stripes run the same way on every ' +
    'piece. Rotated freely: the islands are turned by different angles, so on the garment the stripes run at a ' +
    'different angle on each piece.',
  body: parts.join('\n'),
}));
