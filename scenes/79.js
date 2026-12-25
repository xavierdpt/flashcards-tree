// Card 79: Hong Kong seam finish. The seam that joins two pieces, seen from the inside, is pressed
// open; one allowance is lifted from the garment, a bias strip is sewn along the raw edge of one allowance, turned over it to the underside and stitched; the other
// allowance is then bound in the same way.
//
// The seam runs along z, at x = 0, y = 0; the wrong sides of the two pieces face up. Both are the
// same profile in the plane (x, y), mirrored: a position s is 0 at the seam, s > 0 on the piece
// itself, s < 0 on its allowance, which bends back over the piece. A strip has its own profile, a
// position w from the edge aligned with the raw edge, placed relative to the end of the allowance.
export const title = 'Hong Kong seam finish in 3D: on a seam that joins two pieces and is pressed open, a bias strip is sewn along the raw edge of each allowance, turned over the edge to the underside and stitched, so that each edge is bound separately.';

export const steps = [
  { caption: 'Inside a garment: a seam holds two pieces together. Its allowances stand up.', state: { az: 24, el: 24, open: 0, lift: 0, bring: 0, sew: 0, turn: 0, fix: 0, both: 0, close: 0 } },
  { caption: 'Press the seam open: each allowance has a raw edge.', duration: 2000, state: { az: 24, el: 24, open: 1, lift: 0, bring: 0, sew: 0, turn: 0, fix: 0, both: 0, close: 0 } },
  { caption: 'Lift one allowance off the garment, and lay a bias strip along its raw edge.', duration: 3000, state: { az: 24, el: 24, open: 1, lift: 1, bring: 1, sew: 0, turn: 0, fix: 0, both: 0, close: 0 } },
  { caption: 'First line, in green: it holds the strip on the top of the allowance.', duration: 2600, state: { az: 24, el: 24, open: 1, lift: 1, bring: 1, sew: 1, turn: 0, fix: 0, both: 0, close: 0 } },
  { caption: 'Seen closer, from the cut end: turn the strip over the raw edge, and underneath.', duration: 5600, state: { az: 24, el: 24, open: 1, lift: 1, bring: 1, sew: 1, turn: 1, fix: 0, both: 0, close: 1 } },
  { caption: 'Second line, in red: through the allowance, it holds the part of the strip underneath.', duration: 3600, state: { az: 24, el: 24, open: 1, lift: 1, bring: 1, sew: 1, turn: 1, fix: 1, both: 0, close: 1 } },
  { caption: 'Lay the allowance down, and bind the other one in the same way.', duration: 4400, state: { az: 24, el: 24, open: 1, lift: 0, bring: 1, sew: 1, turn: 1, fix: 1, both: 1, close: 0 } },
];

const LENGTH = 88, HALF = 46, BEND = 5, WIDE = 46, STITCHES = 9;
const STRIP = 42, SEAM = 7, BACK = 4, OVER = 8, UNDER = 9.5; // the strip: its width, its seam, its two bends and what lies between
const FIRST = SEAM - 0.6, SECOND = SEAM + 4; // the two lines of stitching, from the raw edge
const PRESSED = 88, LIFTED = 60; // the angle of an allowance pressed open, and lifted, in degrees
const COLOR = { right: '#8fc3f4', wrong: '#e6e8ec', strip: '#ffb04d', stripBack: '#ffe3bd', first: '#1b8a3a', second: '#d5204a', seam: '#f57c00', edge: '#585a5e', raw: '#162142' };
const clamp = (v) => Math.max(0, Math.min(1, v));
const part = (v, from, to) => clamp((v - from) / (to - from));

/** Follow bends [length, turn] from a vertical start, for a length l: {x, y, t}, turning towards +x. */
function along(bends, l) {
  let x = 0, y = 0, t = 0;
  for (const [length, turn] of bends) {
    const u = Math.min(l, length), k = turn / length;
    if (Math.abs(turn) < 1e-5) { x += u * Math.sin(t); y += u * Math.cos(t); }
    else { x += (Math.cos(t) - Math.cos(t + k * u)) / k; y += (Math.sin(t + k * u) - Math.sin(t)) / k; t += k * u; }
    l -= u;
    if (l <= 0) break;
  }
  return { x, y, t };
}

export default function build({ THREE, text }) {
  const object = new THREE.Group(), cloth = new THREE.Group();
  object.add(cloth);
  const flat = [[BEND, Math.PI / 2], [1000, 0]];
  const pieces = [-1, 1].map((side) => ({ side, allowance: flat, strip: [[1000, 0]], above: 0 }));
  const [left, right] = pieces;

  /** The point at s, z on a piece, at a distance d from it on its right side (d < 0: wrong side). */
  function at(piece, s, z, d = 0) {
    const p = along(s >= 0 ? flat : piece.allowance, Math.abs(s)), up = s >= 0 ? -1 : 1;
    return [piece.side * (0.1 + p.x - d * Math.cos(p.t)), up * (p.y + d * Math.sin(p.t)), z];
  }
  /** The point at w, z on the strip of a piece, at a distance d from it on its wrong side. */
  function onStrip(piece, w, z, d = 0) {
    const end = along(piece.allowance, WIDE), q = along(piece.strip, w);
    // u: beyond the raw edge; v: above the allowance
    const u = -q.y + d * Math.sin(q.t), v = 1 + piece.above + q.x + d * Math.cos(q.t);
    return [piece.side * (0.1 + end.x + u * Math.sin(end.t) - v * Math.cos(end.t)), end.y + u * Math.cos(end.t) + v * Math.sin(end.t), z];
  }

  /** The point at a distance `back` from the raw edge, towards the seam, and v above the allowance. */
  function byEdge(piece, back, z, v) {
    const end = along(piece.allowance, WIDE);
    return [piece.side * (0.1 + end.x - back * Math.sin(end.t) - v * Math.cos(end.t)), end.y - back * Math.cos(end.t) + v * Math.sin(end.t), z];
  }

  // everything is made of grids of points [position, z, d] on a piece or a strip, placed again when it moves
  const moving = [];
  function follow(place, piece, points, mesh) {
    const position = new THREE.BufferAttribute(new Float32Array(points.length * 3), 3);
    mesh.geometry.setAttribute('position', position);
    mesh.frustumCulled = false;
    moving.push(() => {
      points.forEach((p, i) => position.setXYZ(i, ...place(piece, ...p)));
      position.needsUpdate = true;
      if (mesh.isMesh) mesh.geometry.computeVertexNormals();
    });
    cloth.add(mesh);
    return mesh;
  }
  const line = (place, piece, points) => follow(place, piece, points,
    new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: COLOR.edge })));
  function band(place, piece, points, material) {
    const index = [], geometry = new THREE.BufferGeometry();
    for (let i = 0; i + 3 < points.length; i += 2) index.push(i, i + 1, i + 3, i, i + 3, i + 2);
    geometry.setIndex(index);
    return follow(place, piece, points, new THREE.Mesh(geometry, material));
  }
  /** A sheet with its two sides in two colours, its outline, and its cut end facing the reader. */
  function sheet(place, piece, profile, [front, back], thickness, color) {
    const points = profile.flatMap((s) => [[s, -HALF, 0], [s, HALF, 0]]);
    return [
      band(place, piece, points, new THREE.MeshLambertMaterial({ color: front, side: THREE.FrontSide })),
      band(place, piece, points, new THREE.MeshLambertMaterial({ color: back, side: THREE.BackSide })),
      line(place, piece, [...profile.map((s) => [s, HALF]), ...[...profile].reverse().map((s) => [s, -HALF]), [profile[0], HALF]]),
      band(place, piece, profile.flatMap((s) => [[s, HALF + 0.3, -thickness / 2], [s, HALF + 0.3, thickness / 2]]),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })),
    ];
  }

  const range = (from, to, step) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
  const profile = [-WIDE, ...range(-BEND - 1, BEND + 1, 0.5), LENGTH];
  const stripProfile = [0, ...range(SEAM - 0.5, SEAM + BACK + 0.5, 0.5), ...range(SEAM + BACK + OVER - 0.4, SEAM + BACK + OVER + UNDER + 0.6, 0.6), STRIP];
  const pitch = 2 * HALF / STITCHES;
  for (const piece of pieces) {
    const mirror = (colors) => (piece.side > 0 ? colors : [...colors].reverse());
    sheet(at, piece, profile, mirror([COLOR.wrong, COLOR.right]), 1.1, COLOR.edge);
    band(at, piece, [[-WIDE, HALF + 0.5, -0.9], [-WIDE, HALF + 0.5, 0.9], [-BEND, HALF + 0.5, -0.9], [-BEND, HALF + 0.5, 0.9]],
      new THREE.MeshBasicMaterial({ color: COLOR.raw, side: THREE.DoubleSide }));
    piece.sheets = sheet(onStrip, piece, stripProfile, mirror([COLOR.strip, COLOR.stripBack]), 1.8, '#d97800');
    const row = (place, s, d, color) => Array.from({ length: STITCHES }, (_, k) => {
      const z = HALF - k * pitch;
      return band(place, piece, [[s - 1, z - 2, d], [s - 1, z - pitch + 2, d], [s + 1, z - 2, d], [s + 1, z - pitch + 2, d]],
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    });
    piece.first = row(onStrip, FIRST, 0.7, COLOR.first);        // on the wrong side of the strip, covered once it is turned
    piece.second = row(at, -(WIDE - SECOND), 0.7, COLOR.second); // on the allowance, beside the strip
    // both threads at the cut end, through the layers they hold: from v0 to v1 above the allowance
    const through = (back, v0, v1, color) => [
      band(byEdge, piece, [[back - 0.6, HALF + 1, v0], [back + 0.6, HALF + 1, v0], [back - 0.6, HALF + 1, v1], [back + 0.6, HALF + 1, v1]],
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })),
      ...[v0, v1].map((v) => band(byEdge, piece, [[back - 1.7, HALF + 1, v - 0.4], [back + 1.7, HALF + 1, v - 0.4], [back - 1.7, HALF + 1, v + 0.4], [back + 1.7, HALF + 1, v + 0.4]],
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })))];
    piece.firstEnd = through(FIRST, -1.2, 2.2, COLOR.first);
    piece.secondEnd = through(SECOND, -3.7, 1.2, COLOR.second);
  }

  // the seam that joins the two pieces, in its own colour: on the allowances, then in the crease between them
  const seamThread = new THREE.MeshBasicMaterial({ color: COLOR.seam, side: THREE.DoubleSide });
  const standing = Array.from({ length: STITCHES }, (_, k) => {
    const z = HALF - k * pitch;
    return band(at, right, [[-1.2, z - 2, -0.7], [-1.2, z - pitch + 2, -0.7], [1.2, z - 2, -0.7], [1.2, z - pitch + 2, -0.7]], seamThread);
  });
  const crease = Array.from({ length: STITCHES }, (_, k) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, pitch - 4), seamThread);
    m.position.set(0, 2.8, HALF - (k + 0.5) * pitch);
    cloth.add(m);
    return m;
  });
  const knot = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 0.6), seamThread); // where it crosses the cut end
  knot.position.z = HALF + 0.8;
  cloth.add(knot);

  /** Text read along z, centred at s on a piece. */
  function label(place, piece, str, s, d, up, { size = 15, weight = 600 } = {}) {
    const { texture, aspect } = text(str, { weight });
    const w = size * aspect / 2, h = size / 2, corner = (a, b) => [s + b * h * up, -a * w, d];
    const mesh = band(place, piece, [corner(-1, -1), corner(1, -1), corner(-1, 1), corner(1, 1)],
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    mesh.geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2));
    return mesh;
  }
  for (const piece of pieces) {
    piece.wrong = label(at, piece, 'wrong side', 66, -0.8, -piece.side);
    piece.name = label(at, piece, 'allowance', -26, 0.8, piece.side, { size: 14, weight: 400 });
    piece.stripName = label(onStrip, piece, 'bias strip', 21, 0.8, piece.side, { size: 14, weight: 400 });
  }

  const needle = new THREE.Mesh(new THREE.ConeGeometry(2.2, 42, 16), new THREE.MeshLambertMaterial({ color: COLOR.edge }));
  cloth.add(needle);

  /** Give an allowance its angle and its strip a place; returns what is left to show. */
  function bind(piece, { open, lift, bring, sew, turn, fix }) {
    // the strip turns back over its seam, then around the raw edge
    const over = part(turn, 0, 0.5) * Math.PI, under = part(turn, 0.45, 1) * Math.PI;
    piece.allowance = [[BEND, (open * PRESSED - lift * (PRESSED - LIFTED)) * Math.PI / 180], [1000, 0]];
    piece.strip = [[SEAM, 0], [BACK, over], [OVER, 0], [UNDER, under], [1000, 0]];
    piece.above = (1 - part(bring, 0.45, 1)) * 34;
    const arriving = part(bring, 0.4, 0.55);
    piece.sheets.forEach((m) => { m.visible = arriving > 0; m.material.transparent = arriving < 1; m.material.opacity = arriving; });
    piece.first.forEach((m, k) => { m.visible = sew * STITCHES >= k + 0.5; });
    piece.second.forEach((m, k) => { m.visible = fix * STITCHES >= k + 0.5; });
    piece.firstEnd.forEach((m) => { m.visible = sew > 0.05; });
    piece.secondEnd.forEach((m) => { m.visible = fix > 0.05; });
    piece.name.visible = open > 0.9 && arriving === 0;
    piece.stripName.visible = bring === 1 && turn < 0.15;
  }

  left.allowance = [[BEND, LIFTED * Math.PI / 180], [1000, 0]];
  const focus = new THREE.Vector3(...byEdge(left, 6, HALF, 0));

  let placed = '';
  function pose(state, { moving: inMotion }) {
    const { open, lift, bring, sew, turn, fix, both, close } = state;
    // come closer to the edge first, then turn the strip; at the end, go back before laying it down
    const near = part(close, 0, 0.35) * (1 - part(both, 0, 0.35));
    bind(left, { ...state, turn: part(turn, 0.35, 1), lift: 1 - lift > 0 && both > 0 ? 1 - part(1 - lift, 0.35, 0.75) : lift });
    // the other allowance is shown bound, once the first one lies flat again
    const done = part(both, 0.75, 1);
    bind(right, { open, lift: 0, bring: done > 0 ? 1 : 0, sew: done, turn: 1, fix: done });
    right.sheets.forEach((m) => { m.material.transparent = done < 1; m.material.opacity = done; });
    standing.forEach((m) => { m.visible = open < 0.5; });
    crease.forEach((m) => { m.visible = open >= 0.5; });
    left.wrong.visible = open > 0.9 && lift < 0.1; // otherwise hidden by the allowances
    const key = [open, lift, bring, turn, both].join();
    if (placed !== key) { moving.forEach((place) => place()); placed = key; }
    const tip = sew > 0.01 && sew < 0.99 ? onStrip(left, FIRST, HALF - sew * 2 * HALF)
      : fix > 0.01 && fix < 0.99 ? at(left, -(WIDE - SECOND), HALF - fix * 2 * HALF) : null;
    needle.visible = inMotion && !!tip;
    // the closer view is centred on the bound edge, with the cut end turned to the reader
    const size = 1 + 3.4 * near;
    cloth.scale.setScalar(size);
    cloth.rotation.y = 0.24 * near;
    cloth.position.set(0, 12, 0).sub(focus.clone().multiplyScalar(size).applyEuler(cloth.rotation)).multiplyScalar(near);
    pieces.forEach((p) => { if (near > 0.3) p.name.visible = false; });
    if (tip) { // square to the lifted allowance, its point on it
      const t = LIFTED * Math.PI / 180, n = [Math.cos(t), Math.sin(t)];
      needle.rotation.set(0, 0, Math.atan2(n[0], -n[1]));
      needle.position.set(tip[0] + 21 * n[0], tip[1] + 21 * n[1], tip[2]);
    }
  }

  return { object, pose, view: { distance: 400, target: [0, 12, 0], fov: 26, ratio: 0.8, free: true } };
}
