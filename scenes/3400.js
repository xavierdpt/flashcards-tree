// Card 3400: a wedge inserted in a flat piece of fabric. A disc is cut from its edge to its centre,
// the cut is opened, a wedge is put in the gap and sewn on both sides: with more than 360 degrees
// around the centre, the fabric is a saddle.
//
// The fabric is never stretched. Every point stays at its distance q from the centre, in a direction
// that follows a closed curve on a sphere; that curve must be as long as the angle of fabric to
// place, 360 degrees plus the gap, so it waves up and down twice, just enough to be that long.
export const title = 'An inserted wedge in 3D: a flat disc is cut to its centre and a wedge is sewn into the opening; with more than 360 degrees of fabric around the centre, it becomes a saddle, two sides rising and two sides falling.';

export const steps = [
  { caption: 'A flat piece of fabric, 360° around its center, cut from the edge to the center.', state: { az: 14, el: 34, gap: 0, bring: 0, sewn: 0 } },
  { caption: 'Open the cut: the piece can no longer lie flat.', duration: 2800, state: { az: 14, el: 34, gap: 50, bring: 0, sewn: 0 } },
  { caption: 'Put a wedge of 50° in the opening.', duration: 2400, state: { az: 14, el: 34, gap: 50, bring: 1, sewn: 0 } },
  { caption: 'Sew it along both edges: there are now 410° of fabric around the center.', duration: 3000, state: { az: 14, el: 34, gap: 50, bring: 1, sewn: 1 } },
  { caption: 'From another side: a saddle. Two sides rise, and the two others fall.', duration: 2600, state: { az: 58, el: 27, gap: 50, bring: 1, sewn: 1 } },
];

const R = 84, STITCHES = 11, DEG = Math.PI / 180, TURN = 2 * Math.PI, N = 360;
const COLOR = { right: '#8fc3f4', wrong: '#e3e6eb', wedge: '#ffb04d', wedgeBack: '#ffdcae', thread: '#d95f00', grid: '#5b93c9', edge: '#585a5e' };
const clamp = (v) => Math.max(0, Math.min(1, v));

export default function build({ THREE, text }) {
  const object = new THREE.Group();
  let gap = 0, lift = 0, curve = [];

  /** The closed curve of height `wave`: its directions, each with the angle of fabric up to it. */
  function closedCurve(wave) {
    const points = [];
    let length = 0, last = null;
    for (let i = 0; i <= N; i++) {
      const t = i / N * TURN, up = -wave * Math.cos(2 * t); // low in front, where the wedge goes
      const p = [Math.cos(up) * Math.sin(t), Math.sin(up), Math.cos(up) * Math.cos(t)];
      if (last) length += 2 * Math.asin(Math.min(1, Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]) / 2));
      points.push([length, p]);
      last = p;
    }
    return points;
  }
  function set(g) {
    gap = g;
    let low = 0, high = 1.2;
    for (let i = 0; i < 24; i++) { const middle = (low + high) / 2; if (closedCurve(middle)[N][0] < TURN + gap) low = middle; else high = middle; }
    curve = closedCurve(low);
  }
  /** The point at a distance q from the centre, after an angle s of fabric counted from the middle of the gap. */
  function at(q, s, above = 0) {
    const total = curve[N][0], w = (((s % (TURN + gap)) + TURN + gap) % (TURN + gap)) * total / (TURN + gap);
    let a = 0, b = N;
    while (b - a > 1) { const m = (a + b) >> 1; if (curve[m][0] <= w) a = m; else b = m; }
    const u = (w - curve[a][0]) / (curve[b][0] - curve[a][0] || 1);
    const [x, y, z] = [0, 1, 2].map((k) => curve[a][1][k] + (curve[b][1][k] - curve[a][1][k]) * u), n = Math.hypot(x, y, z);
    return [q * x / n, q * y / n + above, q * z / n];
  }
  const cloth = (q, a, above) => at(q, gap / 2 + a, above); // a: from the cut, 0 to a full turn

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
  const line = (points) => follow(points, new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: COLOR.edge, transparent: true })));
  const full = TURN * (1 - 1e-7);

  // the piece, with its outline and the two edges of the cut
  sheet(144, 1, (u, v) => cloth(v * R, u * full), twoSides(COLOR.right, COLOR.wrong));
  line([() => cloth(0, 0, 0.3), ...Array.from({ length: 145 }, (_, i) => () => cloth(R, i / 144 * full, 0.3)), () => cloth(0, 0, 0.3)]);

  // the wedge, which comes down into the gap
  const inGap = (q, u) => at(q, (u - 0.5) * gap * (1 - 1e-7), lift + 0.1);
  const wedge = [...sheet(16, 1, (u, v) => inGap(v * R, u), twoSides(COLOR.wedge, COLOR.wedgeBack)),
    line([() => inGap(0, 0), ...Array.from({ length: 17 }, (_, i) => () => inGap(R, i / 16)), () => inGap(0, 0)])];

  // the grid of the fabric, straight when it is flat
  const pairs = [];
  for (let k = -5; k <= 5; k++) for (let i = -28; i < 28; i++) for (const swap of [0, 1]) {
    const ends = [i, i + 1].map((m) => { const x = swap ? m * 3 : k * 14, z = swap ? k * 14 : m * 3; return [Math.hypot(x, z), (Math.atan2(x, z) + TURN) % TURN]; });
    if (ends.every(([q]) => q <= R) && Math.abs(ends[0][1] - ends[1][1]) < Math.PI) pairs.push(...ends);
  }
  follow(pairs.map(([q, a]) => () => cloth(q, Math.min(a, full), 0.35)),
    new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: COLOR.grid, transparent: true, opacity: 0.6 })));

  // the two seams, from the edge to the centre
  const thread = new THREE.MeshBasicMaterial({ color: COLOR.thread, side: THREE.DoubleSide });
  const seams = [-1, 1].map((side) => Array.from({ length: STITCHES }, (_, k) => {
    const from = R - (k + 0.15) * R / STITCHES, to = R - (k + 0.85) * R / STITCHES;
    return sheet(1, 1, (u, v) => { const [x, y, z] = at(from + (to - from) * v, side * gap / 2, 0.9); return [x + (u - 0.5) * 2.4, y, z]; }, [thread])[0];
  }));
  const needle = new THREE.Mesh(new THREE.ConeGeometry(1.8, 38, 16), new THREE.MeshLambertMaterial({ color: COLOR.edge }));
  needle.rotation.x = Math.PI; // its point down
  object.add(needle);
  object.add(new THREE.Mesh(new THREE.SphereGeometry(2.4, 20, 14), thread));

  /** Text lying on the fabric: place(x, z) gives the point for the flat position x, z. */
  function label(str, x, z, size, place) {
    const { texture, aspect } = text(str);
    const [mesh] = sheet(10, 3, (u, v) => place(x + (u - 0.5) * size * aspect, z - (v - 0.5) * size),
      [new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: THREE.DoubleSide })]);
    const uv = [];
    for (let j = 0; j <= 3; j++) for (let i = 0; i <= 10; i++) uv.push(i / 10, j / 3);
    mesh.geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    mesh.renderOrder = 2;
    return mesh;
  }
  const whole = label('360°', 0, -44, 15, (x, z) => cloth(Math.hypot(x, z), (Math.atan2(x, z) + TURN) % TURN, 0.9));
  const added = label('+ 50°', 0, 60, 13, (x, z) => at(Math.hypot(x, z), Math.atan2(x, z), lift + 1));

  let placed = '';
  function pose(state, { moving: inMotion }) {
    const arrived = clamp(state.bring / 0.25);
    lift = (1 - state.bring) * 46;
    const key = [state.gap, state.bring].join();
    if (placed !== key) { if (gap !== state.gap * DEG || !curve.length) set(state.gap * DEG); moving.forEach((place) => place()); placed = key; }
    wedge.forEach((m) => { m.visible = arrived > 0; m.material.transparent = arrived < 1; m.material.opacity = arrived; });
    whole.visible = state.gap < 12;
    added.visible = state.bring > 0.6;
    // one seam after the other
    seams.forEach((seam, i) => seam.forEach((m, k) => { m.visible = (state.sewn * 2 - i) * STITCHES >= k + 0.5; }));
    needle.visible = inMotion && state.sewn > 0.01 && state.sewn < 0.99;
    if (needle.visible) {
      const i = state.sewn < 0.5 ? 0 : 1, [x, y, z] = at(R * (1 - (state.sewn * 2 - i)), [-1, 1][i] * gap / 2);
      needle.position.set(x, y + 19, z);
    }
  }

  return { object, pose, view: { distance: 390, target: [0, -2, 0], fov: 26, ratio: 0.8 } };
}
