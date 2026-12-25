// Card 71: plain seam. Two pieces of fabric are placed right sides together and stitched along the
// seam line; they are opened out, and the allowances are pressed open, then to one side.
//
// The seam runs along z, at x = 0, y = 0. Each piece is a profile in the plane (x, y) extruded along
// z. A position s on the profile is 0 at the seam: the piece itself is s > 0, its allowance s < 0.
// The pieces start upright, back to back with the allowances below; `body` swings them outwards to
// the horizontal, and `left`, `right` swing each allowance out under its own piece (1) or under the
// other one (-1). At the seam both profiles stay vertical, so the seam line never moves.
export const title = 'Plain seam in 3D: two pieces are stitched right sides together along the seam line, then opened out, with the seam allowances on the wrong side pressed open or pressed to one side.';

export const steps = [
  { caption: 'Two pieces of fabric, with their right sides facing each other.', state: { az: 48, el: 24, join: 0, body: 0, left: 0, right: 0 } },
  { caption: 'Place them together and stitch along the seam line.', duration: 3200, state: { az: 48, el: 24, join: 1, body: 0, left: 0, right: 0 } },
  { caption: 'Open the pieces out: the right sides are on top, the allowances underneath.', duration: 2200, state: { az: 24, el: 30, join: 1, body: 1, left: 0.3, right: 0.3 } },
  { caption: 'From below, the wrong side: the allowances are pressed open, one to each side.', duration: 2400, state: { az: 24, el: -38, join: 1, body: 1, left: 1, right: 1 } },
  { caption: 'Or both allowances are pressed to one side.', duration: 2000, state: { az: 24, el: -38, join: 1, body: 1, left: 1, right: -1 } },
];

const LENGTH = 92, ALLOWANCE = 32, HALF = 84, BEND = 5, APART = 34, STITCHES = 15;
const COLOR = { right: '#8fc3f4', wrong: '#e6e8ec', thread: '#f57c00', edge: '#585a5e' };
const clamp = (v) => Math.max(0, Math.min(1, v));

/** The end of an arc of length l that starts vertical and turns by k per unit of length. */
const arc = (l, k) => (Math.abs(k) < 1e-5 ? [0, l] : [(Math.cos(k * l) - 1) / k, Math.sin(k * l) / k]);

export default function build({ THREE, text }) {
  const object = new THREE.Group();
  // side: -1 for the piece that opens to the left, 1 to the right
  const pieces = [-1, 1].map((side) => ({ side, body: 0, allowance: 0, below: BEND, gap: 1 }));

  /** The point at s, z on a piece, at a distance d from it on its right side (d < 0: wrong side). */
  function at(piece, s, z, d = 0) {
    const bend = s >= 0 ? BEND : piece.below, turn = s >= 0 ? piece.body : -piece.allowance;
    const l = Math.abs(s), u = Math.min(l, bend), v = l - u, t = turn * u / bend;
    let [x, y] = arc(u, turn / bend);
    x -= v * Math.sin(t); y += v * Math.cos(t);
    if (s < 0) { x = -x; y = -y; }
    x += d * Math.cos(t); y += d * Math.sin(t);
    return [-piece.side * (x - piece.gap), y, z];
  }

  // everything lying on a piece is a grid of points [s, z, d], placed again when the pieces move
  const moving = [];
  function follow(piece, points, mesh) {
    const position = new THREE.BufferAttribute(new Float32Array(points.length * 3), 3);
    mesh.geometry.setAttribute('position', position);
    mesh.frustumCulled = false;
    moving.push(() => {
      points.forEach((p, i) => position.setXYZ(i, ...at(piece, ...p)));
      position.needsUpdate = true;
      if (mesh.isMesh) mesh.geometry.computeVertexNormals();
    });
    object.add(mesh);
    return mesh;
  }

  const profile = [-ALLOWANCE];
  for (let s = -10; s <= 10; s++) profile.push(s);
  profile.push(LENGTH);

  function fabric(piece) {
    const points = profile.flatMap((s) => [[s, -HALF, 0], [s, HALF, 0]]), index = [];
    for (let r = 0; r + 1 < profile.length; r++) { const i = 2 * r; index.push(i, i + 1, i + 3, i, i + 3, i + 2); }
    const [front, back] = piece.side < 0 ? [THREE.BackSide, THREE.FrontSide] : [THREE.FrontSide, THREE.BackSide];
    for (const [color, side] of [[COLOR.right, front], [COLOR.wrong, back]]) {
      const geometry = new THREE.BufferGeometry();
      geometry.setIndex(index);
      follow(piece, points, new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color, side })));
    }
    const rim = [...profile.map((s) => [s, HALF]), ...[...profile].reverse().map((s) => [s, -HALF]), [-ALLOWANCE, HALF]];
    follow(piece, rim, new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: COLOR.edge })));
  }

  /** Text on a piece, centred at s, z. `along`, `up`: directions [ds, dz] of the line and of its top. */
  function label(piece, str, s, z, d, along, up, { size = 17, weight = 600 } = {}) {
    const { texture, aspect } = text(str, { weight });
    const w = size * aspect / 2, h = size / 2;
    const corner = (a, b) => [s + a * w * along[0] + b * h * up[0], z + a * w * along[1] + b * h * up[1], d];
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex([0, 1, 3, 0, 3, 2]);
    geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2));
    return follow(piece, [corner(-1, -1), corner(1, -1), corner(-1, 1), corner(1, 1)],
      new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: THREE.DoubleSide })));
  }

  pieces.forEach(fabric);
  const [left, right] = pieces;
  const upright = [label(right, 'wrong side', 50, 0, -0.8, [0, -1], [1, 0]), label(left, 'right side', 80, 18, 0.8, [0, -1], [1, 0])];
  const above = pieces.map((p) => label(p, 'right side', 52, 20, 0.8, [p.side, 0], [0, -1]));
  const below = pieces.map((p) => label(p, 'wrong side', 62, 0, -0.8, [0, -1], [p.side, 0], { size: 15 }));

  const open = pieces.map((p) => label(p, 'seam allowance', -19, 0, 0.8, [0, -1], [-p.side, 0], { size: 14, weight: 400 }));
  const oneSide = label(right, 'seam allowances', -19, 0, -0.8, [0, -1], [1, 0], { size: 14, weight: 400 });

  // the stitches, on the wrong side of each piece: the bend hides them once the seam is open
  const pitch = 2 * HALF / STITCHES;
  const stitches = Array.from({ length: STITCHES }, (_, k) => pieces.map((p) => {
    const z = HALF - k * pitch, geometry = new THREE.BufferGeometry();
    geometry.setIndex([0, 1, 3, 0, 3, 2]);
    return follow(p, [[-1.3, z - 2, -0.7], [-1.3, z - pitch + 2, -0.7], [1.3, z - 2, -0.7], [1.3, z - pitch + 2, -0.7]],
      new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: COLOR.thread, side: THREE.DoubleSide })));
  }));
  const needle = new THREE.Mesh(new THREE.ConeGeometry(2.2, 42, 16), new THREE.MeshLambertMaterial({ color: COLOR.edge }));
  needle.rotation.z = Math.PI / 2; // its point towards the fabric
  object.add(needle);

  let placed = '';
  function pose(state, { moving: inMotion }) {
    // the pieces come together first, then they are stitched
    const near = clamp(state.join / 0.35), sewn = clamp((state.join - 0.4) / 0.6);
    const quarter = Math.PI / 2;
    pieces.forEach((p) => { p.body = state.body * quarter; p.gap = 0.1 + (1 - near) * APART; });
    left.allowance = state.left * quarter;
    right.allowance = state.right * quarter;
    right.below = BEND + 3.5 * clamp(-state.right); // it passes under the other allowance
    const key = [near, state.body, state.left, state.right].join();
    if (placed !== key) { moving.forEach((place) => place()); placed = key; }
    stitches.forEach((pair, k) => pair.forEach((m) => { m.visible = sewn * STITCHES >= k + 0.5; }));
    needle.visible = inMotion && sewn > 0.01 && sewn < 0.99;
    needle.position.set(23, 0, HALF - sewn * 2 * HALF);
    upright[0].visible = state.body < 0.3;
    upright[1].visible = near < 0.9; // then the other piece covers it
    above.forEach((m) => { m.visible = state.body >= 0.3 && state.el > 0; });
    below.forEach((m) => { m.visible = state.body >= 0.3 && state.el <= 0; });
    open.forEach((m) => { m.visible = state.el <= 0 && state.right > 0.6; });
    oneSide.visible = state.el <= 0 && state.right < -0.6;
  }

  return { object, pose, view: { distance: 480, target: [0, 14, 0], fov: 26, ratio: 0.8 } };
}
