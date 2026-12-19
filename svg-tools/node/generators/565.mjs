// Card 565: a cheap continuous vertex–face contact by ray casting in a position-based solver. Side view:
// the segment from the vertex's start position q0 to its predicted position q crosses the (fixed)
// triangle at q_c; the constraint (q - q_c)·n - h >= 0 is a plane through q_c offset by the thickness h,
// and projecting it moves q back to the side it came from, at distance h in front of the face.
import { arrowMarker, line, palette, svgDocument, text } from '../lib/svg.mjs';
import { tex } from '../lib/tex.mjs';

const P = palette;
const W = 320;
const yF = 156; // the triangle, seen edge-on
const h = 26; // thickness
const q0 = [96, 62];
const q = [196, 214];
const t = (yF - q0[1]) / (q[1] - q0[1]);
const qc = [q0[0] + t * (q[0] - q0[0]), yF];
const qp = [q[0], yF - h]; // q after projection: moved along n onto the plane at distance h

const parts = [`<defs>${arrowMarker('n', P.text, 7)}${arrowMarker('fix', P.primaryDark, 7)}</defs>`];

// behind the face, lightly shaded
parts.push(`<rect x="24" y="${yF}" width="${W - 48}" height="${236 - yF}" fill="${P.bg}"/>`);
// the triangle, edge-on
parts.push(line(24, yF, W - 24, yF, { stroke: P.text, width: 3 }));
parts.push(text(W - 26, yF + 18, 'triangle (fixed)', { anchor: 'end', size: 13, fill: P.grey }));
// its normal
parts.push(line(44, yF, 44, yF - 58, { stroke: P.text, width: 1.8, markerEnd: 'url(#n)' }));
parts.push((await tex('n', { size: 16, color: P.text })).place(52, yF - 46, { anchor: 'start' }));

// the constraint plane, at distance h in front of the face
parts.push(line(24, yF - h, W - 24, yF - h, { stroke: P.primary, width: 1.5, strokeDasharray: '6 4' }));
{
  const x = W - 40;
  parts.push(line(x, yF - h + 2, x, yF - 2, { stroke: P.grey, width: 1 }));
  parts.push(line(x - 4, yF - h, x + 4, yF - h, { stroke: P.grey, width: 1 }));
  parts.push((await tex('h', { size: 16, color: P.grey })).place(x + 7, yF - h / 2 + 5, { anchor: 'start' }));
}

// the cast segment q0 -> q
parts.push(line(...q0, ...q, { stroke: P.grey, width: 1.8, strokeDasharray: '5 4' }));
// the correction q -> q'
parts.push(line(q[0], q[1] - 6, qp[0], qp[1] + 7, { stroke: P.primaryDark, width: 2.2, markerEnd: 'url(#fix)' }));

// points
const dot = ([x, y], fill, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${P.white}" stroke-width="1.5"/>`;
parts.push(dot(q0, P.text));
parts.push(dot(q, P.greyLight));
parts.push(`<circle cx="${q[0]}" cy="${q[1]}" r="5" fill="none" stroke="${P.grey}" stroke-width="1.5"/>`);
parts.push(dot(qc, P.text, 4));
parts.push(dot(qp, P.primary, 6));

// labels
parts.push((await tex('q_0', { size: 16, color: P.text })).place(q0[0] - 12, q0[1] + 5, { anchor: 'end' }));
parts.push(text(q0[0] + 10, q0[1] - 8, 'start', { size: 13, fill: P.grey }));
parts.push((await tex('q', { size: 16, color: P.grey })).place(q[0] + 11, q[1] + 5, { anchor: 'start' }));
parts.push(text(q[0] + 24, q[1] + 5, 'predicted', { size: 13, fill: P.grey }));
parts.push((await tex('q_c', { size: 16, color: P.text })).place(qc[0] - 10, yF + 22, { anchor: 'end' }));
parts.push(text(qp[0] + 10, qp[1] - 8, 'after projection', { size: 13, weight: 700, fill: P.primaryDark }));

// the constraint
const c = await tex('(q - q_c) \\cdot n - h \\ge 0', { size: 16, color: P.text });
parts.push(c.place(W / 2, 260, { anchor: 'middle' }));

process.stdout.write(svgDocument({
  height: 274,
  title: 'Side view of a ray-cast vertex–face contact: the segment from the start position q0 to the predicted position q ' +
    'crosses the fixed triangle at q_c; the constraint (q − q_c)·n − h ≥ 0, a plane at thickness h in front of the face, ' +
    'moves q back to the side it came from.',
  body: parts.join('\n'),
}));
