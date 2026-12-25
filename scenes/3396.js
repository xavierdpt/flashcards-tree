// Card 3396: a dart makes a cone. A disc of fabric with a wedge marked on it: the two edges of the
// wedge are brought together, the wedge folds in two underneath, and the edges are stitched.
//
// The fabric is never stretched. A point is at a distance q from the point of the dart and at an
// angle a from the middle of the wedge. Outside the wedge, the fabric is part of a cone: closing the
// gap spreads (360 - wedge) degrees of fabric over more degrees of plan, which is possible only if
// it slopes. The two halves of the wedge stay flat, each between an edge and the fold.
export const title = 'A dart in 3D: the two edges of a wedge of fabric are brought together and stitched up to its point; the flat fabric rises into a cone whose tip is at the point of the dart, and a wider dart makes a more pointed cone.';

export const steps = [
  { caption: 'A flat piece of fabric. The dart is a wedge of 20°: 340° are left around its point.', state: { az: 14, el: 34, wedge: 20, closed: 0, sewn: 0 } },
  { caption: 'Bring its two edges together: the wedge folds underneath, and the fabric rises.', duration: 3200, state: { az: 14, el: 34, wedge: 20, closed: 1, sewn: 0 } },
  { caption: 'Stitch the edges together, up to the point of the dart.', duration: 2600, state: { az: 14, el: 34, wedge: 20, closed: 1, sewn: 1 } },
  { caption: 'Seen from the side: a cone, with its tip at the point of the dart.', duration: 2200, state: { az: 14, el: 5, wedge: 20, closed: 1, sewn: 1 } },
  { caption: 'With a wider dart, here 60°, the cone is more pointed.', duration: 3200, state: { az: 14, el: 5, wedge: 60, closed: 1, sewn: 1 } },
];

const R = 84, STITCHES = 12, DEG = Math.PI / 180;
const COLOR = { right: '#8fc3f4', wrong: '#e3e6eb', dart: '#ffb04d', dartBack: '#ffb04d', thread: '#d95f00', grid: '#5b93c9', edge: '#585a5e' };

export default function build({ THREE, text }) {
  const object = new THREE.Group();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const shape = { half: 0, gap: 0, plan: 1, slope: 0, rise: 0, fold: V(0, 0, 1), across: V(1, 0, 0) };

  /** Compute the shape for a wedge (degrees), closed from 0 (flat) to 1. */
  function set(wedge, closed) {
    const half = wedge / 2 * DEG, gap = half * (1 - closed);
    const plan = (Math.PI - half) / (Math.PI - gap), slope = Math.sqrt(Math.max(0, 1 - plan * plan));
    // the fold of the wedge: at an angle `half` from both edges, in the vertical plane between them
    const edge = V(plan * Math.sin(gap), -slope, plan * Math.cos(gap));
    const middle = V(0, edge.y, edge.z).normalize(), lean = Math.min(1, Math.cos(half) / Math.hypot(edge.y, edge.z));
    const down = V(0, -middle.z, middle.y);
    const fold = middle.clone().multiplyScalar(lean).addScaledVector(down, Math.sqrt(1 - lean * lean));
    const across = edge.clone().addScaledVector(fold, -Math.cos(half)).divideScalar(Math.sin(half));
    Object.assign(shape, { half, gap, plan, slope, fold, across, rise: R * slope });
  }

  /** The point at a distance q from the point of the dart, at an angle a from the middle of the wedge. */
  function at(q, a, lift = 0) {
    const s = Math.sign(a) || 1, b = Math.abs(a);
    if (b < shape.half - 1e-9) { // on the wedge
      const p = shape.fold.clone().multiplyScalar(Math.cos(b)).addScaledVector(shape.across, Math.sin(b)).multiplyScalar(q);
      return [s * p.x, p.y + shape.rise + lift, p.z];
    }
    const t = s * (shape.gap + (b - shape.half) / shape.plan);
    return [q * shape.plan * Math.sin(t) + lift * shape.slope * Math.sin(t), shape.rise - q * shape.slope + lift * shape.plan, q * shape.plan * Math.cos(t) + lift * shape.slope * Math.cos(t)];
  }

  // everything on the fabric is placed again when its shape changes
  const moving = [];
  function follow(points, mesh) {
    const position = new THREE.BufferAttribute(new Float32Array(points.length * 3), 3);
    mesh.geometry.setAttribute('position', position);
    mesh.frustumCulled = false;
    moving.push(() => {
      points.forEach((point, i) => position.setXYZ(i, ...point()));
      position.needsUpdate = true;
      if (mesh.isMesh) mesh.geometry.computeVertexNormals();
    });
    object.add(mesh);
    return mesh;
  }
  const line = (points, color) => follow(points, new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color })));
  /** A sheet place(u, v), u and v from 0 to 1, in one colour above and another one below. */
  function sheet(nu, nv, place, materials) {
    const points = [], index = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) points.push(() => place(i / nu, j / nv));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; index.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); }
    return materials.map((material) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setIndex(index);
      return follow(points, new THREE.Mesh(geometry, material));
    });
  }
  const twoSides = (above, below) => [new THREE.MeshLambertMaterial({ color: above, side: THREE.BackSide }), new THREE.MeshLambertMaterial({ color: below, side: THREE.FrontSide })];

  // the fabric around the wedge, then the two halves of the wedge
  const around = (u) => shape.half + u * 2 * (Math.PI - shape.half); // from one edge to the other
  const wrap = (a) => (a > Math.PI ? a - 2 * Math.PI : a);
  sheet(120, 1, (u, v) => at(v * R, u === 1 ? -shape.half : wrap(around(u))), twoSides(COLOR.right, COLOR.wrong));
  line(Array.from({ length: 121 }, (_, i) => () => at(R, i === 120 ? -shape.half : wrap(around(i / 120)))), COLOR.edge);
  for (const s of [-1, 1]) {
    const inside = (u) => (s < 0 ? u - 1 : u) * shape.half * (1 - 1e-6);
    sheet(6, 1, (u, v) => at(v * R, inside(u) || s * 1e-9), twoSides(COLOR.dart, COLOR.dartBack));
    line(Array.from({ length: 7 }, (_, i) => () => at(R, inside(i / 6) || s * 1e-9)), COLOR.edge);
    line([() => at(0, s * shape.half, 0.4), () => at(R, s * shape.half, 0.4)], COLOR.edge);
  }

  // the grid of the fabric, straight when it is flat; the part on the wedge is left out
  const cell = 14, n = 40;
  for (let k = -5; k <= 5; k++) {
    const c = k * cell, reach = Math.sqrt(R * R - c * c);
    for (const [px, pz] of [[(w) => c, (w) => w], [(w) => w, (w) => c]]) {
      const segments = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: COLOR.grid, transparent: true, opacity: 0.6 }));
      const points = [];
      for (let i = 0; i < n; i++) {
        const ends = [i, i + 1].map((m) => { const w = (2 * m / n - 1) * reach, x = px(w), z = pz(w); return [Math.hypot(x, z), Math.atan2(x, z)]; });
        // both ends outside the wedge, or nothing (a segment without length)
        const shown = () => ends.every(([, a]) => Math.abs(a) >= shape.half);
        for (const [q, a] of ends) points.push(() => (shown() ? at(q, a, 0.35) : at(0, Math.PI, 0)));
      }
      follow(points, segments);
    }
  }

  // the stitches, from the wide end to the point
  const stitches = Array.from({ length: STITCHES }, (_, k) => {
    const from = R - (k + 0.15) * R / STITCHES, to = R - (k + 0.85) * R / STITCHES;
    const place = (u, v) => { const [x, y, z] = at(from + (to - from) * v, shape.half, 0.8); return [x + (u - 0.5) * 2.4, y, z]; };
    return sheet(1, 1, place, [new THREE.MeshBasicMaterial({ color: COLOR.thread, side: THREE.DoubleSide })])[0];
  });
  const needle = new THREE.Mesh(new THREE.ConeGeometry(1.8, 38, 16), new THREE.MeshLambertMaterial({ color: COLOR.edge }));
  needle.rotation.x = Math.PI; // its point down
  object.add(needle);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(2.6, 20, 14), new THREE.MeshBasicMaterial({ color: COLOR.thread }));
  object.add(tip);

  /** Text lying on the fabric, centred at x, z on the flat piece, upright for the reader. */
  function label(str, x, z, size) {
    const { texture, aspect } = text(str);
    const place = (u, v) => { const px = x + (u - 0.5) * size * aspect, pz = z - (v - 0.5) * size; return at(Math.hypot(px, pz), Math.atan2(px, pz), 0.9); };
    const [mesh] = sheet(10, 3, place, [new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: THREE.DoubleSide })]);
    const uv = [];
    for (let j = 0; j <= 3; j++) for (let i = 0; i <= 10; i++) uv.push(i / 10, j / 3);
    mesh.geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    return mesh;
  }
  const names = [label('20°', 0, 70, 11), label('340°', 0, -40, 15)];

  let placed = '';
  function pose({ wedge, closed, sewn }, { moving: inMotion }) {
    const key = [wedge, closed].join();
    if (placed !== key) { set(wedge, closed); moving.forEach((place) => place()); placed = key; }
    stitches.forEach((m, k) => { m.visible = sewn * STITCHES >= k + 0.5; });
    needle.visible = inMotion && sewn > 0.01 && sewn < 0.99;
    if (needle.visible) { const [x, y, z] = at(R * (1 - sewn), shape.half); needle.position.set(x, y + 19, z); }
    tip.position.set(0, shape.rise, 0);
    names[0].visible = closed < 0.1;
    names[1].visible = closed < 0.3;
  }

  return { object, pose, view: { distance: 375, target: [0, 13, 0], fov: 26, ratio: 0.75 } };
}
