// Card 3298: the Y cut of a welt pocket, in the order of the work. Two folded strips, the welts, are
// sewn on the right side of the garment; from the inside, a slit is cut between the two rows of
// stitching and forks at each end up to the last stitches; the triangles are folded back,
// the welts turn through the opening to the inside, and the triangles are sewn to the ends of the welts.
//
// The garment lies in the plane y = 0, its right side up. The opening is |x| < A, |z| < B; the rows
// of stitching are at z = -B and z = B. A welt lies on both sides of its row: its raw edge towards
// the middle, its fold outwards. Turned half a turn around the row, it brings its fold to the middle.
export const title = 'A welt pocket in 3D: two welts are sewn on the right side; a slit cut between the rows of stitching forks at each end up to the last stitches; the triangles and the welts turn through it to the inside, leaving square corners.';

export const steps = [
  { caption: 'The right side of the garment, with the place of the pocket marked.', state: { az: 18, el: 46, appear: 0, lay: 0, sew: 0, cut: 0, fork: 0, fold: 0, back: 0, turn: 0, hold: 0, done: 0 } },
  { caption: 'Here are the two welts: strips of fabric folded in two. Their folds are in brown.', duration: 1800, state: { az: 18, el: 46, appear: 1, lay: 0, sew: 0, cut: 0, fork: 0, fold: 0, back: 0, turn: 0, hold: 0, done: 0 } },
  { caption: 'Lay them on the garment, on each side of the mark, with the folds on the outside.', duration: 2400, state: { az: 18, el: 46, appear: 1, lay: 1, sew: 0, cut: 0, fork: 0, fold: 0, back: 0, turn: 0, hold: 0, done: 0 } },
  { caption: 'Sew each welt to the garment, exactly along the length of the pocket.', duration: 4200, state: { az: 18, el: 46, appear: 1, lay: 1, sew: 1, cut: 0, fork: 0, fold: 0, back: 0, turn: 0, hold: 0, done: 0 } },
  { caption: 'Turn it over. Between the two rows, cut a slit that stops before the ends.', duration: 4600, state: { az: 18, el: 46, appear: 1, lay: 1, sew: 1, cut: 1, fork: 0, fold: 0, back: 0, turn: 0, hold: 0, done: 0 } },
  { caption: 'At each end, cut a Y up to the last stitch of each row: it frees a small triangle.', duration: 4000, state: { az: 18, el: 46, appear: 1, lay: 1, sew: 1, cut: 1, fork: 1, fold: 0, back: 0, turn: 0, hold: 0, done: 0 } },
  { caption: 'Fold the triangle back. It stays attached at its base: you see its right side, in blue.', duration: 2600, state: { az: 18, el: 46, appear: 1, lay: 1, sew: 1, cut: 1, fork: 1, fold: 1, back: 0, turn: 0, hold: 0, done: 0 } },
  { caption: 'Turn the garment back to its right side. The welts lie on top, on each side of the slit.', duration: 3600, state: { az: 18, el: 46, appear: 1, lay: 1, sew: 1, cut: 1, fork: 1, fold: 1, back: 1, turn: 0, hold: 0, done: 0 } },
  { caption: 'Fold in the ends of one welt, turn it through the opening, and open them out behind.', duration: 8000, state: { az: 18, el: 46, appear: 1, lay: 1, sew: 1, cut: 1, fork: 1, fold: 1, back: 1, turn: 0.5, hold: 0, done: 0 } },
  { caption: 'The other welt goes through in the same way. The two folds meet in the middle.', duration: 8000, state: { az: 18, el: 46, appear: 1, lay: 1, sew: 1, cut: 1, fork: 1, fold: 1, back: 1, turn: 1, hold: 0, done: 0 } },
  { caption: 'Lift the end of the garment: the triangle lies on the welts. Sew it to them.', duration: 6500, state: { az: 18, el: 46, appear: 1, lay: 1, sew: 1, cut: 1, fork: 1, fold: 1, back: 1, turn: 1, hold: 1, done: 0 } },
  { caption: 'Lay the garment down again. The welts fill a neat rectangle with square corners.', duration: 3200, state: { az: 18, el: 46, appear: 1, lay: 1, sew: 1, cut: 1, fork: 1, fold: 1, back: 1, turn: 1, hold: 1, done: 1 } },
];

const WIDTH = 72, HEIGHT = 40, A = 50, B = 12, T = 21, RAW = 8, END = 9; // RAW: a welt inside its row; END: beyond the opening
const COLOR = { right: '#8fc3f4', wrong: '#e3e6eb', triangleBack: '#b4c0d0', welt: '#ffb04d', fold: '#9a5200', thread: '#d5204a', edge: '#585a5e', cut: '#162142' };
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (u) => u * u * (3 - 2 * u);
const part = (v, from, to) => clamp((v - from) / (to - from));

export default function build({ THREE, text }) {
  const object = new THREE.Group(), cloth = new THREE.Group();
  object.add(cloth);

  /** A flat polygon (points [x, z], clockwise seen from above) at a height y, in two colours. */
  function polygon(parent, points, y, [above, below], outline = true) {
    const group = new THREE.Group(), index = [];
    for (let i = 1; i + 1 < points.length; i++) index.push(0, i + 1, i);
    for (const [color, side] of [[above, THREE.FrontSide], [below, THREE.BackSide]]) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points.flatMap(([x, z]) => [x, y, z])), 3));
      geometry.setIndex(index);
      geometry.computeVertexNormals();
      group.add(new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color, side })));
    }
    if (outline) group.add(path([...points, points[0]], y));
    parent.add(group);
    return group;
  }
  const path = (points, y, color = COLOR.edge) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(points.map(([x, z]) => new THREE.Vector3(x, y, z))),
    new THREE.LineBasicMaterial({ color }));
  const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const fade = (group, opacity) => {
    group.visible = opacity > 0;
    group.traverse((m) => { if (m.material) { m.material.transparent = opacity < 1 || !!m.material.map; m.material.opacity = opacity; } });
  };

  // the garment around the opening; the sides overlap the rest slightly, or specks show at the joins
  const fabric = [COLOR.right, COLOR.wrong];
  polygon(cloth, rect(-WIDTH, A, -HEIGHT, -B), 0, fabric, false);
  polygon(cloth, rect(-WIDTH, A, B, HEIGHT), 0, fabric, false);
  polygon(cloth, rect(-WIDTH, -A, -B - 0.3, B + 0.3), 0, fabric, false);
  cloth.add(path([[A, -HEIGHT], [-WIDTH, -HEIGHT], [-WIDTH, HEIGHT], [A, HEIGHT]], 0));
  // the right end of the garment, which can be lifted along the base of the triangle
  const panel = new THREE.Group();
  panel.position.x = A;
  cloth.add(panel);
  polygon(panel, rect(-0.2, WIDTH - A, -HEIGHT, HEIGHT), 0, fabric, false);
  panel.add(path([[0, -HEIGHT], [WIDTH - A, -HEIGHT], [WIDTH - A, HEIGHT], [0, HEIGHT]], 0));
  const border = path([...rect(-A, A, -B, B), [-A, -B]], 0.05); // once it is open
  cloth.add(border);

  /** A piece freed by the cuts, in a group placed on the side of the opening that holds it. */
  function flap(x, z, points, colors) {
    const hinge = new THREE.Group();
    hinge.position.set(x, 0, z);
    hinge.piece = polygon(hinge, points.map(([px, pz]) => [px - x, pz - z]), 0, colors);
    cloth.add(hinge);
    return hinge;
  }
  const long = [flap(0, -B, [[-A, -B], [A, -B], [A - T, 0], [T - A, 0]], fabric), flap(0, B, [[T - A, 0], [A - T, 0], [A, B], [-A, B]], fabric)];

  /**
   * The triangle at one end (side -1 or 1), still attached to the garment along its base: it bends
   * around over a short length, so that it lies flat against the garment; the welts come behind it.
   */
  function triangle(side) {
    const n = 24, bend = 2.6, position = new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3), index = [];
    for (let k = 0; k < n; k++) { const a = 2 * k; index.push(...(side > 0 ? [a, a + 2, a + 1, a + 1, a + 2, a + 3] : [a, a + 1, a + 2, a + 1, a + 3, a + 2])); }
    const meshes = [[COLOR.right, THREE.FrontSide], [COLOR.wrong, THREE.BackSide]].map(([color, face]) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', position);
      geometry.setIndex(index);
      const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color, side: face }));
      mesh.frustumCulled = false;
      cloth.add(mesh);
      return mesh;
    });
    // its two cut edges; its base is not one, so no line is drawn there
    const cutEdges = [0, 1].map((e) => {
      const l = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: COLOR.edge }));
      l.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 3), 3));
      l.frustumCulled = false;
      cloth.add(l);
      return l;
    });
    return (angle, tint) => {
      let inward = 0, y = 0;
      for (let k = 0; k <= n; k++) {
        const d = k / n * T, half = B * (1 - k / n);
        if (k) { const t = angle * Math.min(1, (d - T / n / 2) / bend); inward += Math.cos(t) * T / n; y -= Math.sin(t) * T / n; }
        [-half, half].forEach((z, e) => {
          position.setXYZ(2 * k + e, side * (A - inward), y, z);
          cutEdges[e].geometry.attributes.position.setXYZ(k, side * (A - inward), y, z);
        });
      }
      position.needsUpdate = true;
      for (const m of meshes) m.geometry.computeVertexNormals();
      meshes[1].material.color.set(COLOR.wrong).lerp(new THREE.Color(COLOR.triangleBack), tint);
      for (const l of cutEdges) { l.geometry.attributes.position.needsUpdate = true; l.visible = angle > 0; }
    };
  }
  const ends = [-1, 1].map(triangle);

  /** A straight band from one point to another, on a parent, of which reach(u) shows a part. */
  function band(parent, [x0, z0], [x1, z1], width, color, y) {
    const length = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / length * width / 2, nz = (x1 - x0) / length * width / 2;
    const geometry = new THREE.BufferGeometry(), position = new THREE.BufferAttribute(new Float32Array(12), 3);
    geometry.setAttribute('position', position);
    geometry.setIndex([0, 1, 3, 0, 3, 2]);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    mesh.frustumCulled = false;
    mesh.reach = (u) => {
      const x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u;
      position.set([x0 + nx, y, z0 + nz, x + nx, y, z + nz, x0 - nx, y, z0 - nz, x - nx, y, z - nz]);
      position.needsUpdate = true;
      mesh.visible = u > 0.001;
    };
    mesh.reach(1);
    parent.add(mesh);
    return mesh;
  }
  /** A row of stitches, the first starting and the last ending exactly at the points given. */
  const row = (parent, from, to, count, y, width, color = COLOR.thread) => Array.from({ length: count }, (_, k) => {
    const unit = 1 / (count - 0.34), at = (u) => [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u];
    return band(parent, at(k * unit), at((k + 0.66) * unit), width, color, y);
  });

  // the marks of the pocket
  const marks = [row(cloth, [-A, 0], [A, 0], 21, 0.3, 0.7, COLOR.cut), row(cloth, [-A, -B], [-A, B], 6, 0.3, 0.7, COLOR.cut), row(cloth, [A, -B], [A, B], 6, 0.3, 0.7, COLOR.cut)].flat();

  /** Text lying on a surface, or under it, upright for the reader. */
  function label(parent, str, x, y, z, size, under = false, weight = 600) {
    const { texture, aspect } = text(str, { weight });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size * aspect, size), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
    mesh.rotation.x = under ? Math.PI / 2 : -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.renderOrder = 2; // after the strip it lies on, also while that one fades in
    parent.add(mesh);
    return mesh;
  }
  label(cloth, 'right side', -43, 0.7, 32, 9.5);
  label(cloth, 'wrong side', -43, -0.7, 32, 9.5, true);
  const last = [-1, 1].flatMap((v) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.7, 3.3, 40), new THREE.MeshBasicMaterial({ color: COLOR.cut, side: THREE.DoubleSide }));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(A - 1.6, -0.8, v * B); // around the last stitch of the row
    cloth.add(ring);
    return [ring, label(cloth, 'last stitch', A + 8, -0.7, v * (B + 6.5), 5, true, 400)];
  });

  // the welts turn with the long pieces of the garment they are sewn to; the stitches are on the hinge
  const welts = [-1, 1].map((v, i) => {
    const welt = new THREE.Group(), inner = -v * RAW, outer = v * B;
    const z0 = Math.min(inner, outer), z1 = Math.max(inner, outer), F = A - 0.4; // F: where the ends fold
    polygon(welt, rect(-F, F, z0, z1), 1, [COLOR.welt, COLOR.welt], false);
    welt.add(path([[-F, inner], [F, inner]], 1), path([[-F, outer], [F, outer]], 1));
    for (const y of [0.7, 1.3]) band(welt, [-F, v * (B - 0.7)], [F, v * (B - 0.7)], 1.6, COLOR.fold, y); // its fold, on both sides
    welt.ends = [-1, 1].map((side) => {
      const end = new THREE.Group(), tip = side * (A + END - F);
      end.position.set(side * F, 1, 0);
      polygon(end, rect(Math.min(0, tip), Math.max(0, tip), z0, z1), 0, [COLOR.welt, COLOR.welt], false);
      end.add(path([[0, inner], [tip, inner], [tip, outer], [0, outer]], 0));
      for (const y of [-0.3, 0.3]) band(end, [0, v * (B - 0.7)], [tip, v * (B - 0.7)], 1.6, COLOR.fold, y);
      welt.add(end);
      return end;
    });
    label(welt, 'welt', 0, 1.6, v * 5.8, 8);
    label(welt, 'welt', 0, 0.4, v * 5.8, 8, true); // what shows once it is turned
    long[i].add(welt);
    return welt;
  });
  const above = long.map((hinge) => row(hinge, [-A, 0], [A, 0], 17, 1.4, 1.5));
  const below = long.map((hinge) => row(hinge, [-A, 0], [A, 0], 17, -0.4, 1.5));

  // the cuts, seen on both sides, drawn as the scissors go
  const slit = [-0.3, 0.3].flatMap((y) => [-1, 1].map((s) => band(cloth, [0, 0], [s * (A - T), 0], 0.9, COLOR.cut, y)));
  const forks = [-0.3, 0.3].flatMap((y) => [-1, 1].flatMap((s) => [-1, 1].map((v) => band(cloth, [s * (A - T), 0], [s * A, v * B], 0.6, COLOR.cut, y))));

  // the stitches that hold the triangles on the welts
  const holding = [-1, -3.1].flatMap((y) => [-1, 1].map((s) => row(cloth, [s * (A + 3), -6], [s * (A + 3), 6], 4, y, 1.6))); // seen from both sides
  const needle = new THREE.Mesh(new THREE.ConeGeometry(1.8, 38, 16), new THREE.MeshLambertMaterial({ color: COLOR.edge }));
  needle.rotation.x = Math.PI; // its point down
  object.add(needle);


  function pose({ appear, lay, sew, cut, fork, fold, back, turn, hold, done }, { moving: inMotion }) {
    // the garment is turned over to be cut, then back to turn the welts through
    const over = smooth(part(cut, 0, 0.4)) - smooth(part(back, 0.35, 1));
    cloth.rotation.x = over * Math.PI;

    const arriving = appear, height = (1 - lay) * 36; // they appear above the garment, then go down
    const through = smooth(fold);
    const cutting = part(cut, 0.5, 1), forked = part(fork, 0.4, 1);
    welts.forEach((welt, i) => {
      // one after the other: the ends fold over the welt, which is then no longer than the opening; it
      // turns around its row of stitches; the ends open out behind the triangles and the garment
      const v = i ? 1 : -1, own = part(turn, 0.04 + i * 0.48, 0.5 + i * 0.5), turned = smooth(part(own, 0.24, 0.74));
      fade(welt, arriving);
      const folded = smooth(part(own, 0, 0.22)) * (1 - smooth(part(own, 0.77, 1)));
      welt.ends.forEach((end, e) => { end.rotation.z = (e ? 1 : -1) * folded * 178 * Math.PI / 180; end.position.y = 1 + 0.7 * folded; }); // over the stitches
      welt.position.set(0, height, 0);
      long[i].rotation.x = -v * turned * Math.PI;
      long[i].position.y = -1.3 * part(turned, 0.75, 1);
      long[i].piece.children[2].visible = turned > 0;
    });
    ends.forEach((place) => place(through * Math.PI, forked));
    border.visible = through > 0;
    marks.forEach((m) => { m.visible = cut < 0.5; });
    slit.forEach((m) => m.reach(turn > 0.14 ? 0 : cutting));
    forks.forEach((m) => m.reach(turn > 0.14 ? 0 : forked));

    // the stitches, one row after the other
    const count = above[0].length;
    [above, below].forEach((rows, under) => rows.forEach((stitches, i) => stitches.forEach((m, k) => {
      m.visible = (sew * 2 - i) * count >= k + 0.5 && !(under && turn > 0.22 + i * 0.48);
    })));
    const lifted = smooth(part(hold, 0.25, 0.5)) * (1 - smooth(part(done, 0, 0.5)));
    panel.rotation.z = lifted * 118 * Math.PI / 180;
    const held = part(hold, 0.55, 1);
    holding.forEach((stitches) => stitches.forEach((m, k) => { m.visible = held * stitches.length >= k + 0.5; }));
    // the closer view is centred on the right end
    const close = smooth(part(fork, 0, 0.35)) * (1 - smooth(part(back, 0, 0.35)));
    const middle = smooth(part(turn, 0, 0.04)) * (1 - smooth(part(hold, 0, 0.2)));
    const near = smooth(part(hold, 0, 0.22)) * (1 - smooth(part(done, 0.5, 1))), size = 1 + 1.7 * close + 0.3 * middle + 1.3 * near; // a little closer for the welts
    cloth.scale.setScalar(size);
    cloth.position.set(-(A - 2) * size * (close + near), 0, 0);
    last.forEach((m) => { m.visible = close > 0.8 && fold === 0; });

    // the needle, above the stitch being sewn
    let point = null;
    if (sew > 0.01 && sew < 0.99) { const i = sew < 0.5 ? 0 : 1; point = [-A + (sew * 2 - i) * 2 * A, 1.7, i ? B : -B]; }
    if (held > 0.01 && held < 0.99) point = [A + 3, -1, -6 + held * 12];
    needle.visible = inMotion && !!point;
    if (point) {
      cloth.updateMatrixWorld();
      needle.position.copy(new THREE.Vector3(...point).applyMatrix4(cloth.matrix)).y += 19;
    }
  }

  return { object, pose, view: { distance: 298, target: [0, 0, 0], fov: 26, ratio: 0.75, free: true } };
}
