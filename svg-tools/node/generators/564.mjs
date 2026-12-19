// Card 564: what each kind of cloth–body contact catches, in cross-section (cloth in blue, body in grey).
// Proximity: a cloth vertex within the thickness of a body face. Continuous vertex–face: a vertex whose
// path during the step crossed a thin part of the body, ending outside the thickness, which proximity
// misses. Edge–edge: a sharp body feature (an edge, seen end-on) poking through the cloth between two
// vertices, which no vertex test sees.
import { arrowMarker, line, palette, svgDocument, text } from '../lib/svg.mjs';

const P = palette;
const W = 320;
const PW = W / 3;
const HIT = P.series[1];
const BODY = '#c9cdd3';

const parts = [`<defs>${arrowMarker('path', P.primaryDark, 6)}</defs>`];

const cloth = (pts) => `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${P.primary}" stroke-width="2.2" stroke-linejoin="round"/>` +
  pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="${P.primaryDark}"/>`).join('');
const ring = ([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="none" stroke="${HIT}" stroke-width="2.2"/>`;

function caption(k, title, l1, l2) {
  const cx = k * PW + PW / 2;
  parts.push(text(cx, 22, title, { anchor: 'middle', size: 14, weight: 700 }));
  parts.push(text(cx, 176, l1, { anchor: 'middle', size: 13, fill: P.grey }));
  parts.push(text(cx, 193, l2, { anchor: 'middle', size: 13, fill: P.grey }));
}

// ---- 1. vertex–face proximity
{
  const ox = 0;
  const yS = 120; // body surface
  const h = 20; // thickness
  parts.push(`<rect x="${ox + 8}" y="${yS}" width="${PW - 16}" height="${150 - yS}" fill="${BODY}"/>`);
  parts.push(line(ox + 8, yS - h, ox + PW - 8, yS - h, { stroke: P.grey, width: 1, strokeDasharray: '3 3' }));
  const pts = [[ox + 14, 72], [ox + 38, 80], [ox + 60, 108], [ox + 84, 84], [ox + 98, 76]];
  parts.push(cloth(pts));
  parts.push(ring(pts[2]));
  parts.push(text(ox + 12, yS + 22, 'body', { size: 13, fill: P.text }));
  parts.push(text(ox + 12, 60, 'cloth', { size: 13, fill: P.primaryDark }));
  caption(0, 'proximity', 'vertex within', 'the thickness');
}

parts.push(line(PW, 34, PW, 196, { stroke: P.greyLight, width: 1 }));

// ---- 2. continuous vertex–face: the vertex jumped through a thin part in one step
{
  const ox = PW;
  parts.push(`<rect x="${ox + 10}" y="${98}" width="${PW - 20}" height="12" rx="3" fill="${BODY}"/>`);
  const start = [ox + 52, 62];
  const end = [ox + 60, 146];
  parts.push(line(...start, end[0] - 0.9, end[1] - 9, { stroke: P.primaryDark, width: 1.6, strokeDasharray: '4 3', markerEnd: 'url(#path)' }));
  parts.push(`<circle cx="${start[0]}" cy="${start[1]}" r="4" fill="${P.white}" stroke="${P.primaryDark}" stroke-width="1.8"/>`);
  parts.push(`<circle cx="${end[0]}" cy="${end[1]}" r="4" fill="${P.primaryDark}"/>`);
  const t = (104 - start[1]) / (end[1] - start[1]);
  parts.push(ring([start[0] + t * (end[0] - start[0]), 104]));
  parts.push(text(start[0] + 9, start[1] + 4, 'start', { size: 13, fill: P.grey }));
  parts.push(text(end[0] + 9, end[1] + 4, 'end', { size: 13, fill: P.grey }));
  caption(1, 'continuous', 'path crossed', 'a face');
}

parts.push(line(2 * PW, 34, 2 * PW, 196, { stroke: P.greyLight, width: 1 }));

// ---- 3. edge–edge: a sharp body feature pokes between two cloth vertices
{
  const ox = 2 * PW;
  const yC = 96; // cloth line
  parts.push(`<path d="M${ox + 22} 150 L${ox + 46} 150 L${ox + 56} 78 L${ox + 66} 150 L${ox + 86} 150 Z" fill="${BODY}"/>`);
  const pts = [[ox + 14, yC], [ox + 38, yC], [ox + 76, yC], [ox + 98, yC]];
  parts.push(cloth(pts));
  parts.push(ring([ox + 56, 78]));
  parts.push(`<circle cx="${ox + 56}" cy="78" r="2.5" fill="${P.text}"/>`);
  caption(2, 'edge–edge', 'body edge pokes', 'between vertices');
}

process.stdout.write(svgDocument({
  height: 204,
  title: 'Three cross-sections of cloth against a body: vertex–face proximity catches a cloth vertex within the thickness ' +
    'of a body face; continuous vertex–face contact catches a vertex whose path crossed a thin part of the body in one step; ' +
    'edge–edge contact catches a sharp body edge poking through the cloth between two cloth vertices.',
  body: parts.join('\n'),
}));
