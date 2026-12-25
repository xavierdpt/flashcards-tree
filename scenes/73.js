// Card 73: French seam. Two pieces are stitched wrong sides together and trimmed, folded around
// that seam until their right sides are together, stitched again so that the raw edges are
// enclosed, then opened out.
//
// The seams run along z. Each piece is a profile in the plane (x, y) extruded along z. A position s
// on the profile is 0 at the first seam: the piece itself is s > 0, its allowance hangs below, s < 0.
// The pieces start upright, wrong sides together; `fold` swings each one outwards and down, by half
// a turn, so that its right side comes inside; `close` brings them together at the second seam, and
// `open` swings what is beyond that seam out to the horizontal. The widths are exaggerated.
export const title = 'French seam in 3D: two pieces are stitched wrong sides together, trimmed, folded right sides together around the seam and stitched again; opened out, the raw edges are enclosed in a small tube on the wrong side.';

export const steps = [
  { caption: 'Two pieces of fabric, with their wrong sides facing each other.', state: { az: 48, el: 22, join: 0, trim: 0, fold: 0, close: 0, open: 0, zoom: 1 } },
  { caption: 'Stitch them together, then trim the allowances.', duration: 4600, state: { az: 48, el: 14, join: 1, trim: 1, fold: 0, close: 0, open: 0, zoom: 1 } },
  { caption: 'Fold both pieces around the seam: now the right sides are together.', duration: 3200, state: { az: 24, el: 15, join: 1, trim: 1, fold: 1, close: 0, open: 0, zoom: 1.35 } },
  { caption: 'Stitch again, below the raw edges: they are enclosed.', duration: 3000, state: { az: 24, el: 15, join: 1, trim: 1, fold: 1, close: 1, open: 0, zoom: 1.35 } },
  { caption: 'Opened out, the wrong side: a small tube, with no raw edge.', duration: 2400, state: { az: 22, el: 36, join: 1, trim: 1, fold: 1, close: 1, open: 1, zoom: 1.12 } },
  { caption: 'The right side: only a clean line.', duration: 2200, state: { az: 24, el: -38, join: 1, trim: 1, fold: 1, close: 1, open: 1, zoom: 1.05 } },
];

const LENGTH = 88, WIDE = 32, NARROW = 13, HALF = 78, BEND = 6, STRAIGHT = 15, SECOND = 26, APART = 30, STITCHES = 15;
const COLOR = { right: '#8fc3f4', wrong: '#e6e8ec', thread: '#f57c00', edge: '#585a5e', raw: '#162142' };
const clamp = (v) => Math.max(0, Math.min(1, v));

/** Follow bends [length, turn] from a vertical start, for a length l: {x, y, t}, t the direction. */
function along(bends, l) {
  let x = 0, y = 0, t = 0;
  for (const [length, turn] of bends) {
    const u = Math.min(l, length), k = turn / length;
    if (Math.abs(turn) < 1e-5) { x -= u * Math.sin(t); y += u * Math.cos(t); }
    else { x += (Math.cos(t + k * u) - Math.cos(t)) / k; y += (Math.sin(t + k * u) - Math.sin(t)) / k; t += k * u; }
    l -= u;
    if (l <= 0) break;
  }
  return { x, y, t };
}

/** The bends of a piece above the first seam. `lean`: how much it comes back to the middle. */
const shape = (fold, lean, open) => [
  [BEND, fold * Math.PI + lean], [STRAIGHT, 0], [SECOND - BEND - STRAIGHT, -lean], [BEND, -open * Math.PI / 2], [1000, 0],
];
// the lean that makes the two folded pieces touch at the second seam
let LEAN = 0;
for (let step = 0.5; step > 1e-5; step /= 2) if (along(shape(1, LEAN + step, 0), SECOND).x < 0) LEAN += step;

export default function build({ THREE, text }) {
  const object = new THREE.Group(), cloth = new THREE.Group();
  object.add(cloth);
  let bends = shape(0, 0, 0), gap = 0, drop = 0;

  /** The point at s, z on a piece (side -1 left, 1 right), at a distance d on its wrong side (d < 0: right side). */
  function at(side, s, z, d = 0) {
    const p = s >= 0 ? along(bends, s) : { x: 0, y: s, t: 0 };
    return [-side * (p.x + d * Math.cos(p.t) - gap), p.y + d * Math.sin(p.t), z];
  }

  // everything lying on a piece is a grid of points [s, z, d], placed again when the pieces move
  const moving = [];
  function follow(side, points, mesh, falls = false) {
    const position = new THREE.BufferAttribute(new Float32Array(points.length * 3), 3);
    mesh.geometry.setAttribute('position', position);
    mesh.frustumCulled = false;
    moving.push(() => {
      points.forEach((p, i) => { const [x, y, z] = at(side, ...p); position.setXYZ(i, x, y - (falls ? drop : 0), z); });
      position.needsUpdate = true;
      if (mesh.isMesh) mesh.geometry.computeVertexNormals();
    });
    cloth.add(mesh);
    return mesh;
  }
  const line = (side, points, falls) => follow(side, points,
    new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: COLOR.edge })), falls);

  function fabric(side, profile, falls) {
    const points = profile.flatMap((s) => [[s, -HALF, 0], [s, HALF, 0]]), index = [];
    for (let r = 0; r + 1 < profile.length; r++) { const i = 2 * r; index.push(i, i + 1, i + 3, i, i + 3, i + 2); }
    const [inside, outside] = side < 0 ? [THREE.BackSide, THREE.FrontSide] : [THREE.FrontSide, THREE.BackSide];
    return [[COLOR.wrong, inside], [COLOR.right, outside]].map(([color, face]) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setIndex(index);
      return follow(side, points, new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color, side: face })), falls);
    });
  }

  const profile = [-NARROW];
  for (let s = 0; s <= SECOND + BEND; s++) profile.push(s);
  profile.push(LENGTH);
  const offcuts = [], cutEdges = [];
  for (const side of [-1, 1]) {
    fabric(side, profile);
    line(side, [...profile.map((s) => [s, HALF]), ...[...profile].reverse().map((s) => [s, -HALF])]);
    cutEdges.push(line(side, [[-NARROW, -HALF], [-NARROW, HALF]]));
    offcuts.push(...fabric(side, [-WIDE, -NARROW], true),
      line(side, [[-NARROW, HALF], [-WIDE, HALF], [-WIDE, -HALF], [-NARROW, -HALF]], true));
  }

  /** The cut end of a piece, facing the reader, drawn as a band of the given thickness. */
  function section(side, profile_, thickness, color) {
    const h = thickness / 2, points = profile_.flatMap((s) => [[s, HALF + 0.3, -h], [s, HALF + 0.3, h]]), index = [];
    for (let r = 0; r + 1 < profile_.length; r++) { const i = 2 * r; index.push(i, i + 1, i + 3, i, i + 3, i + 2); }
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(index);
    follow(side, points, new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })));
  }
  for (const side of [-1, 1]) {
    section(side, profile.slice(1), 1.1, COLOR.edge);
    section(side, [-NARROW, 0], 2, COLOR.raw);
  }

  /** Text on a piece, centred at s, z. `along_`, `up`: directions [ds, dz] of the line and of its top. */
  function label(side, str, s, z, d, along_, up, size = 17) {
    const { texture, aspect } = text(str, { weight: 600 });
    const w = size * aspect / 2, h = size / 2;
    const corner = (a, b) => [s + a * w * along_[0] + b * h * up[0], z + a * w * along_[1] + b * h * up[1], d];
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex([0, 1, 3, 0, 3, 2]);
    geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2));
    return follow(side, [corner(-1, -1), corner(1, -1), corner(-1, 1), corner(1, 1)],
      new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: THREE.DoubleSide })));
  }
  const upright = label(1, 'right side', 48, 0, -0.8, [0, -1], [1, 0]);
  const behind = label(-1, 'wrong side', 76, 16, 0.8, [0, -1], [1, 0]);
  const hanging = label(1, 'wrong side', 58, 0, 0.8, [0, -1], [-1, 0]);
  const above = [-1, 1].map((side) => label(side, 'wrong side', 60, 0, 0.8, [0, -1], [-side, 0], 15));
  const below = [-1, 1].map((side) => label(side, 'right side', 60, 0, -0.8, [0, -1], [side, 0], 15));

  /** A line of stitches at s, on the outside of both pieces. */
  const pitch = 2 * HALF / STITCHES;
  const seam = (s, d) => Array.from({ length: STITCHES }, (_, k) => [-1, 1].map((side) => {
    const z = HALF - k * pitch, geometry = new THREE.BufferGeometry();
    geometry.setIndex([0, 1, 3, 0, 3, 2]);
    return follow(side, [[s - 1.2, z - 2, d], [s - 1.2, z - pitch + 2, d], [s + 1.2, z - 2, d], [s + 1.2, z - pitch + 2, d]],
      new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: COLOR.thread, side: THREE.DoubleSide })));
  }));
  const first = seam(0, -0.7), second = seam(SECOND - 1.5, 0.7);
  const show = (stitches, amount) => stitches.forEach((pair, k) => pair.forEach((m) => { m.visible = amount * STITCHES >= k + 0.5; }));

  const needle = new THREE.Mesh(new THREE.ConeGeometry(2.2, 42, 16), new THREE.MeshLambertMaterial({ color: COLOR.edge }));
  needle.rotation.z = Math.PI / 2; // its point towards the fabric
  cloth.add(needle);

  let placed = '';
  function pose({ join, trim, fold, close, open, zoom }, { moving: inMotion }) {
    // one after the other: the pieces meet, they are stitched, the allowances are trimmed
    const near = clamp(join / 0.25), sewn = clamp((join - 0.3) / 0.4), cut = clamp((trim - 0.75) / 0.25);
    const touch = clamp(close / 0.25), again = clamp((close - 0.3) / 0.7);
    bends = shape(fold, LEAN * touch, open);
    gap = 0.1 + (1 - near) * APART;
    drop = cut * 40;
    const size = zoom * (1 - 0.22 * Math.sin(Math.PI * fold)); // smaller while the pieces are spread wide
    cloth.scale.setScalar(size);
    cloth.position.y = size * (56 * fold - 28 * open);
    const key = [near, cut, fold, touch, open].join();
    if (placed !== key) { moving.forEach((place) => place()); placed = key; }
    show(first, sewn);
    show(second, again);
    offcuts.forEach((m) => { m.visible = cut < 0.99; });
    cutEdges.forEach((m) => { m.visible = cut > 0; });
    const sewing = [sewn, again].find((v) => v > 0.01 && v < 0.99);
    needle.visible = inMotion && sewing !== undefined;
    if (needle.visible) needle.position.set(23, again > 0 ? at(1, SECOND - 1.5, 0)[1] : 0, HALF - sewing * 2 * HALF);
    upright.visible = fold < 0.4;
    behind.visible = near < 0.9;
    hanging.visible = fold > 0.6 && open < 0.3;
    above.forEach((m) => { m.visible = open > 0.6; });
    below.forEach((m) => { m.visible = open > 0.6; });
  }

  return { object, pose, view: { distance: 450, target: [0, 12, 0], fov: 26, ratio: 0.8 } };
}
