// Card 3397: moving a dart around its point. The front of a bodice, flat, with a dart open at the
// side; closed, it takes the shape of a cone; the seam line turns around the point while the cone
// stays as it is; opened there, the piece is flat again with the same dart at the shoulder.
//
// The fabric is never stretched. Its points are named on the closed shape: an angle t around the
// point of the dart and a distance q from it, so moving the seam (at the angle `seam`) moves none of
// them. Opening the dart spreads the piece over less than a full turn, until it is flat.
export const title = 'Moving a dart in 3D: a bodice front with a dart at the side is closed into a shallow cone; the seam line turns around the point to the shoulder without changing the cone, and the same angle opens there.';

export const steps = [
  { caption: 'The front of a bodice, flat. A dart of 30° opens at the side; its point is at the bust.', state: { az: 14, el: 38, seam: -84, closed: 0 } },
  { caption: 'Close the dart: the fabric rises into a cone around the point.', duration: 2600, state: { az: 14, el: 38, seam: -84, closed: 1 } },
  { caption: 'Turn the seam line around the point, to the shoulder: the shape does not change.', duration: 3600, state: { az: 14, el: 38, seam: -186, closed: 1 } },
  { caption: 'Open the dart there: the piece is flat again, with the same angle at the shoulder.', duration: 2600, state: { az: 14, el: 38, seam: -186, closed: 0 } },
  { caption: 'Close it: the same angle around the same point gives the same shape.', duration: 2600, state: { az: 14, el: 38, seam: -186, closed: 1 } },
];

const DEG = Math.PI / 180, HALF = 15 * DEG, TURN = 2 * Math.PI, STITCHES = 11;
const COLOR = { right: '#8fc3f4', wrong: '#e3e6eb', dart: '#ffb04d', thread: '#d95f00', grid: '#5b93c9', edge: '#585a5e' };
const mod = (a) => ((a % TURN) + TURN) % TURN;

// the outline, x to the right and y up from the bust point: waist, center front, neckline, shoulder, armhole, side
const curve = (a, b, c, n = 8) => Array.from({ length: n + 1 }, (_, i) => { // from a to c, drawn towards b
  const u = i / n, v = 1 - u;
  return [v * v * a[0] + 2 * u * v * b[0] + u * u * c[0], v * v * a[1] + 2 * u * v * b[1] + u * u * c[1]];
});
const OUTLINE = [[56, -72], ...curve([56, 38], [30, 40], [24, 76]), ...curve([-28, 68], [-22, 30], [-58, 22]), [-50, -72]];

/** The distance from the bust point to the outline, in the direction t (0: down, 90 degrees: right). */
function reach(t) {
  const dx = Math.sin(t), dy = -Math.cos(t);
  let best = Infinity;
  OUTLINE.forEach(([ax, ay], i) => {
    const [bx, by] = OUTLINE[(i + 1) % OUTLINE.length], ex = bx - ax, ey = by - ay, det = dx * ey - dy * ex;
    if (Math.abs(det) < 1e-9) return;
    const q = (ax * ey - ay * ex) / det, u = (ax * dy - ay * dx) / det;
    if (q > 0 && u >= -1e-6 && u <= 1 + 1e-6) best = Math.min(best, q);
  });
  return best;
}

export default function build({ THREE, text }) {
  const object = new THREE.Group();
  const shape = { seam: 0, gap: 0, plan: 1, slope: 0 };
  const TOP = 24; // how high the point rises, whatever the dart is doing

  function set(seam, closed) {
    const gap = HALF * (1 - closed), plan = (Math.PI - HALF) / (Math.PI - gap);
    Object.assign(shape, { seam: seam * DEG, gap, plan, slope: Math.sqrt(Math.max(0, 1 - plan * plan)), rise: TOP * closed });
  }
  /** The point at a distance q, at the angle d after the seam line (0 and a full turn: its two edges). */
  function after(q, d, lift = 0) {
    const a = shape.seam + shape.gap + d * (Math.PI - shape.gap) / Math.PI, r = q * shape.plan + lift * shape.slope;
    return [r * Math.sin(a), shape.rise - q * shape.slope + lift * shape.plan, r * Math.cos(a)];
  }
  const at = (q, t, lift) => after(q, mod(t - shape.seam), lift);

  const moving = [];
  function follow(count, fill, mesh) {
    const position = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
    mesh.geometry.setAttribute('position', position);
    mesh.frustumCulled = false;
    moving.push(() => {
      fill().forEach((p, i) => position.setXYZ(i, ...p));
      position.needsUpdate = true;
      if (mesh.isMesh) mesh.geometry.computeVertexNormals();
    });
    object.add(mesh);
    return mesh;
  }

  // the outline is sampled at fixed places on the fabric, corners included, and read from the seam line on
  const angles = [...OUTLINE.map(([x, y]) => mod(Math.atan2(x, -y))), ...Array.from({ length: 120 }, (_, i) => i * TURN / 120)].sort((a, b) => a - b);
  const edges = angles.map(reach), count = angles.length + 2;
  function rim(lift = 0) {
    const end = reach(shape.seam), points = [after(end, 0, lift)];
    // a place on the seam line itself must count as its start, whatever the rounding
    angles.map((t, k) => { const d = mod(t - shape.seam); return [d > TURN - 1e-6 ? 0 : d, edges[k]]; })
      .sort((a, b) => a[0] - b[0]).forEach(([d, q]) => points.push(after(q, d, lift)));
    points.push(after(end, TURN, lift));
    return points;
  }
  const fan = [];
  for (let i = 0; i + 1 < count; i++) fan.push(3 * i, 3 * i + 1, 3 * i + 2);
  for (const [color, side] of [[COLOR.right, THREE.FrontSide], [COLOR.wrong, THREE.BackSide]]) {
    follow(3 * (count - 1), () => {
      const top = after(0, 0), r = rim(), points = [];
      for (let i = 0; i + 1 < count; i++) points.push(top, r[i], r[i + 1]);
      return points;
    }, (() => { const g = new THREE.BufferGeometry(); g.setIndex(fan); return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, side })); })());
  }
  const ink = new THREE.LineBasicMaterial({ color: COLOR.edge });
  follow(count + 2, () => { const top = after(0, 0, 0.3); return [top, ...rim(0.3), top]; }, new THREE.Line(new THREE.BufferGeometry(), ink));

  // the grid of the fabric, straight on the first flat piece: it shows which part turns when the dart moves
  const first = steps[0].state.seam * DEG;
  const onFabric = (x, z) => { // from the first flat piece to the closed shape
    const d = mod(Math.atan2(x, z) - first);
    return d < HALF || d > TURN - HALF ? null : { q: Math.hypot(x, z), t: first + (d - HALF) * Math.PI / (Math.PI - HALF) };
  };
  const pairs = [];
  for (let k = -7; k <= 7; k++) for (let i = -30; i < 30; i++) for (const swap of [0, 1]) {
    const ends = [i, i + 1].map((m) => (swap ? onFabric(m * 3, k * 13) : onFabric(k * 13, m * 3)));
    if (ends.every((e) => e && e.q < reach(e.t))) pairs.push(ends);
  }
  follow(pairs.length * 2, () => pairs.flatMap(([a, b]) => {
    const da = mod(a.t - shape.seam), db = mod(b.t - shape.seam);
    return Math.abs(da - db) > Math.PI ? [after(0, 0), after(0, 0)] : [after(a.q, da, 0.3), after(b.q, db, 0.3)]; // cut by the seam line
  }), new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: COLOR.grid, transparent: true, opacity: 0.6 })));

  // the open dart, between its two edges, and its angle
  const plain = (points, indices, material) => { const g = new THREE.BufferGeometry(); g.setIndex(indices); return follow(points.length, () => points.map((p) => p()), new THREE.Mesh(g, material)); };
  const wedge = plain([() => after(0, 0), () => after(reach(shape.seam), 0), () => after(reach(shape.seam), TURN)], [0, 1, 2],
    new THREE.MeshBasicMaterial({ color: COLOR.dart, side: THREE.DoubleSide, transparent: true }));

  function label(str, size, place) {
    const { texture, aspect } = text(str), mesh = new THREE.Mesh(new THREE.PlaneGeometry(size * aspect, size),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.renderOrder = 2; // over the open dart
    object.add(mesh);
    moving.push(() => { const [x, y, z] = place(); mesh.position.set(x, y, z); });
    return mesh;
  }
  const angle = label('30°', 9, () => { const [x, y, z] = after(38, 0); const [u, , w] = after(38, TURN); return [(x + u) / 2, y + 1.2, (z + w) / 2]; });
  label('shoulder', 8.5, () => at(90, Math.atan2(9, -70), 0));
  label('side', 8.5, () => at(46, Math.atan2(-37, 40), 3.4));

  // the seam line, once the dart is closed, and the point of the dart
  const thread = new THREE.MeshBasicMaterial({ color: COLOR.thread, side: THREE.DoubleSide });
  const stitches = Array.from({ length: STITCHES }, (_, k) => {
    const corner = (u, v) => () => {
      const [x, y, z] = after((k + 0.15 + 0.7 * v) * reach(shape.seam) / STITCHES, 0, 0.9), side = u * 1.2;
      return [x + side * Math.cos(shape.seam), y, z - side * Math.sin(shape.seam)];
    };
    return plain([corner(-1, 0), corner(1, 0), corner(-1, 1), corner(1, 1)], [0, 1, 3, 0, 3, 2], thread);
  });
  const tip = new THREE.Mesh(new THREE.SphereGeometry(2.6, 20, 14), thread);
  object.add(tip);

  let placed = '';
  function pose({ seam, closed }) {
    const key = [seam, closed].join();
    if (placed !== key) { set(seam, closed); moving.forEach((place) => place()); placed = key; }
    stitches.forEach((m) => { m.visible = closed > 0.97; });
    wedge.visible = closed < 0.99;
    angle.visible = closed < 0.15;
    tip.position.set(0, shape.rise, 0);
  }

  return { object, pose, view: { distance: 345, target: [0, 0, -1], fov: 26, ratio: 0.85, free: true } };
}
