// Card 3053: mitered corner of a binding, in the order of the work. A strip is sewn along the first
// side up to one seam allowance before the corner, folded up along a diagonal, folded back down level
// with the first edge, and sewn along the second side; then it is turned over the edge to the back.
//
// Plan coordinates: x to the right, v away from the reader (v = -z). The garment is x < 0, v < 0, its
// corner at the origin; the first side is v = 0 and the second x = 0. On the strip, s runs along it
// (s = x on the first side, 0 at the corner) and t across it, from the raw edge that is sewn.
// The strip is three sheets: `one` on the first side, `two` on the second, and `between` them the part
// that the folds hide. At the corner, the strip never stretches: when the two sides have the same
// profile, at a distance d outside the seam line, they meet on the diagonal, and what is left
// between them is a flap of width S - d, which is nothing at the edge of the garment (d = S).
// That is why the strip is rolled open, like the hem of 3076: it would be too short to swing outwards.
export const title = 'Binding a square corner in 3D: the first seam stops one seam allowance before the corner; the strip is folded up along a diagonal, then back down, and sewn along the second side; turned over the edge, it forms a miter on the front and on the back.';

export const steps = [
  { caption: 'The corner to bind, and the strip, wrong side up, one long edge folded in.', state: { az: 14, el: 50, lay: 0, sew: 0, up: 0, down: 0, second: 0, turn: 0, over: 0, back: 0, fix: 0, end: 0 } },
  { caption: 'Lay the strip along the first side, with the raw edges level.', duration: 2200, state: { az: 14, el: 50, lay: 1, sew: 0, up: 0, down: 0, second: 0, turn: 0, over: 0, back: 0, fix: 0, end: 0 } },
  { caption: 'Sew the first side, and stop one seam allowance before the corner.', duration: 3400, state: { az: 14, el: 50, lay: 1, sew: 1, up: 0, down: 0, second: 0, turn: 0, over: 0, back: 0, fix: 0, end: 0 } },
  { caption: 'Fold the strip straight up: a diagonal fold forms, from the corner past the last stitch.', duration: 3200, state: { az: 14, el: 50, lay: 1, sew: 1, up: 1, down: 0, second: 0, turn: 0, over: 0, back: 0, fix: 0, end: 0 } },
  { caption: 'Fold it back down: the new fold is level with the first edge.', duration: 3200, state: { az: 14, el: 50, lay: 1, sew: 1, up: 1, down: 1, second: 0, turn: 0, over: 0, back: 0, fix: 0, end: 0 } },
  { caption: 'Sew the second side, starting from the edge.', duration: 3400, state: { az: 14, el: 50, lay: 1, sew: 1, up: 1, down: 1, second: 1, turn: 0, over: 0, back: 0, fix: 0, end: 0 } },
  { caption: 'Roll the strip open, over the raw edges and down: the extra binding forms a miter.', duration: 7000, state: { az: 14, el: 50, lay: 1, sew: 1, up: 1, down: 1, second: 1, turn: 1, over: 0, back: 0, fix: 0, end: 0 } },
  { caption: 'Turn the work over: the rest of the strip stands up along the two edges.', duration: 3200, state: { az: 14, el: 50, lay: 1, sew: 1, up: 1, down: 1, second: 1, turn: 1, over: 1, back: 0, fix: 0, end: 0 } },
  { caption: 'Fold the first side down: at the corner, the extra strip folds into a triangle.', duration: 3400, state: { az: 14, el: 50, lay: 1, sew: 1, up: 1, down: 1, second: 1, turn: 1, over: 1, back: 0.5, fix: 0, end: 0 } },
  { caption: 'Fold the second side down over the triangle: a miter forms on the back too.', duration: 3400, state: { az: 14, el: 50, lay: 1, sew: 1, up: 1, down: 1, second: 1, turn: 1, over: 1, back: 1, fix: 0, end: 0 } },
  { caption: 'Sew the folded edge down on the back.', duration: 4000, state: { az: 14, el: 50, lay: 1, sew: 1, up: 1, down: 1, second: 1, turn: 1, over: 1, back: 1, fix: 1, end: 0 } },
  { caption: 'The finished corner, from the front.', duration: 3200, state: { az: 14, el: 50, lay: 1, sew: 1, up: 1, down: 1, second: 1, turn: 1, over: 1, back: 1, fix: 1, end: 1 } },
];

const S = 10, WIDTH = 88, DEPTH = 66, THICK = 3;  // S: the seam allowance; the garment: x, v and thickness
const GAP = 0.6, HEM = 9, HEM_GAP = 0.3;          // between two layers of the strip; its folded edge
const TURN = 1, ROUND = 1.2;                      // radius of the turn that rolls along the strip, and over the garment's edge
const O = [0, 1], C = [S + 1.2, 1 + 2 * TURN];    // the seam line, and the edge the strip goes over: [d, height]
const BOTTOM = -THICK - 0.6, BACK = 12.4;         // the back of the garment, and the width of the strip on it
const LEVEL = C[0] - ROUND, ELBOW = S + Math.PI * TURN + LEVEL; // where the strip starts to go down
const PIVOT = ELBOW + ROUND * Math.PI / 2 + C[1] - ROUND - BOTTOM, END = PIVOT + BACK;
const LAYER = { one: -1, between: 0, two: 1 };
const DROP = { one: 0, between: 0.8, two: 2 };  // on the back, the second side covers the first
const COLOR = { right: '#8fc3f4', wrong: '#e3e6eb', strip: '#ffb04d', stripBack: '#ffe3bd', thread: '#d5204a', edge: '#585a5e', cut: '#aeb4be', mark: '#162142' };
const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
const smooth = (u) => u * u * (3 - 2 * u);
const mix = (a, b, u) => a + (b - a) * u;
const part = (v, from, to) => clamp((v - from) / (to - from));

const pointing = (a) => [-Math.cos(a), Math.sin(a)]; // 0: inwards, on the garment; half a turn: outwards
const normal = ([dx, dy]) => [dy, -dx]; // towards the wrong side of the strip

/**
 * Distance outside the seam line, and height, of the strip at t, for one of its layers. `lying` is the
 * length that still lies on the garment: then the strip turns back over itself, stays level as far as
 * the garment's edge, and goes down there.
 */
function profile(lying, t, layer, lift) {
  const k = LAYER[layer] * GAP;
  if (t <= S) return { d: S - t, off: 0, y: O[1] + k };
  const l = t - S - lying, arc = l / TURN;
  let d, y, a;
  if (l <= 0) [d, y, a] = [S - t, O[1], 0];
  else if (arc < Math.PI) [d, y, a] = [-lying - TURN * Math.sin(arc), O[1] + TURN * (1 - Math.cos(arc)), arc];
  else {
    [d, y, a] = [l - Math.PI * TURN - lying, C[1], Math.PI];
    const past = d - LEVEL, over = past / ROUND;
    if (past > 0) [d, y, a] = over < Math.PI / 2 ? [LEVEL + ROUND * Math.sin(over), C[1] - ROUND * (1 - Math.cos(over)), Math.PI + over]
      : [C[0], C[1] - ROUND - (past - ROUND * Math.PI / 2), 1.5 * Math.PI];
  }
  const n = normal(pointing(a)), down = C[1] - ROUND;
  y -= DROP[layer] * clamp((down - y) / (down - BOTTOM)) * (1 - lying / (END - S));
  return { d, off: n[0] * (k + lift), y: y + n[1] * (k + lift) };
}

export default function build({ THREE, text }) {
  const object = new THREE.Group(), cloth = new THREE.Group();
  object.add(cloth);
  const basic = (color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });

  // the garment, its cut edges in grey
  const sides = [COLOR.cut, COLOR.cut, COLOR.right, COLOR.wrong, COLOR.cut, COLOR.cut];
  const block = new THREE.BoxGeometry(WIDTH, THICK, DEPTH);
  const garment = new THREE.Mesh(block, sides.map((color) => new THREE.MeshLambertMaterial({ color, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }))); // or its sides show through the strip
  garment.add(new THREE.LineSegments(new THREE.EdgesGeometry(block), new THREE.LineBasicMaterial({ color: COLOR.edge })));
  garment.position.set(-WIDTH / 2, -THICK / 2, DEPTH / 2);
  cloth.add(garment);

  let state = null, lying = 0; // what the sheets are drawn from

  /** The point of a layer at t, from its start (end = 0) to its end (end = 1) along the strip: [x, y, v]. */
  function place(layer, t, end, lift) {
    const { lay, up, down, turn, back } = state;
    const away = 1 - smooth(lay), arrive = ([x, y, v]) => [x, y + 20 * away, v + 34 * away];
    if (turn === 0 && layer !== 'one') { // folded flat, first around the diagonal, then around v = 0
      const s = (layer === 'two' ? end * DEPTH : (end - 1) * t) - 0.3 * (1 - end) * (1 - (layer === 'two' ? down : up)); // no gap while it is flat
      const a = up * Math.PI, b = down * Math.PI, along = (s - t) / 2, off = (s + t) / 2;
      const turned = off * Math.cos(a) - lift * Math.sin(a) * Math.SQRT1_2;
      const x = along + turned;
      let v = along - turned, y = off * Math.SQRT2 * Math.sin(a) + lift * Math.cos(a);
      if (layer === 'two') [v, y] = [v * Math.cos(b) - y * Math.sin(b), v * Math.sin(b) + y * Math.cos(b)];
      return arrive([x, O[1] - GAP + y + GAP * up + (layer === 'two' ? GAP * down : 0), v]);
    }
    const p = profile(lying, t, layer, lift), corner = C[0] - S;
    const tuck = 3 * GAP * clamp(back / 0.08); // on the back, the end of the first side goes under the second
    // the triangle that folds in at the corner joins the end of the first side to the fold of the second
    if (back > 0 && t > PIVOT - 0.01 && layer === 'between') return end ? place('two', t, 0, 0.35) : place('one', t, 1, 0);
    if (back > 0 && t > PIVOT) { // on the back: the first side folds down, then the second over it
      const one = smooth(part(back, 0, 0.5)) * Math.PI / 2, two = smooth(part(back, 0.5, 1)) * Math.PI / 2;
      const e = t - PIVOT, angle = layer === 'one' ? one : two, off = LAYER[layer] * GAP + lift, rise = LAYER[layer] * GAP * e / BACK + lift, base = BOTTOM - DROP[layer];
      const swing = (down1) => [corner - down1 * Math.sin(angle) - off * Math.cos(angle), base - down1 * Math.cos(angle) + rise * Math.sin(angle)];
      if (layer === 'one') { const [v, y] = swing(e); return [mix(-WIDTH, corner - tuck, end), y, v]; }
      const fold = e * Math.tan(one / 2); // the diagonal fold turns as the first side goes down
      const [x, y] = swing(e);
      return [x, y, corner - mix(fold, corner + DEPTH, end)];
    }
    const miter = p.d - S, top = Math.max(0, miter); // where the two sides meet, and the fold beyond
    if (layer === 'between') return [miter + p.off, p.y, mix(miter, top, end)];
    if (layer === 'one') return arrive([mix(-WIDTH, miter - (t > PIVOT - 0.01 ? tuck : 0), end), p.y, miter + p.off]);
    return [miter + p.off, p.y, mix(top, -DEPTH, end)];
  }

  // the three sheets, each with the edge that is folded in; their rows follow the bends of the strip
  const ARC = 10, HALF = 5, steps = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
  const COUNT = 2 + ARC + 1 + HALF + 1 + 3;
  const rows = (hem) => {
    const turn = S + lying, edge = turn + Math.PI * TURN + lying + LEVEL; // where the two turns start
    const all = [0, S, ...steps(ARC).map((u) => turn + u * Math.PI * TURN), ...steps(HALF).map((u) => edge + u * ROUND * Math.PI / 2), PIVOT, END - HEM, END]
      .map((t) => clamp(t, hem ? END - HEM : 0, END)).sort((a, b) => a - b);
    return hem ? all.reverse() : all;
  };
  const updates = [];
  function sheet(layer, hem) {
    const count = COUNT, across = [0, 1], wide = 2, index = [], position = new THREE.BufferAttribute(new Float32Array(count * wide * 3), 3);
    for (let i = 0; i + 1 < count; i++) for (let j = 0; j + 1 < wide; j++) {
      const a = i * wide + j, b = a + wide; // the folded edge is cut in the same triangles as the strip it lies on, or it would show through
      index.push(...(hem ? [a, b, b + 1, a, b + 1, a + 1] : [a, b, a + 1, a + 1, b, b + 1]));
    }
    const meshes = [[COLOR.stripBack, THREE.FrontSide], [COLOR.strip, THREE.BackSide]].map(([color, side]) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', position);
      geometry.setIndex(index);
      const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color, side, flatShading: true }));
      mesh.frustumCulled = false;
      cloth.add(mesh);
      return mesh;
    });
    const line = (n) => {
      const l = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: COLOR.edge }));
      l.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      l.frustumCulled = false;
      cloth.add(l);
      return l;
    };
    const ends = [line(count), line(count)], long = [line(wide), line(wide)];
    updates.push(() => {
      rows(hem).forEach((t, i) => across.forEach((f, j) => {
        const [x, y, v] = place(layer, t, f, hem && i ? HEM_GAP : 0), p = [x, y, -v];
        position.setXYZ(i * wide + j, ...p);
        if (j === 0) ends[0].geometry.attributes.position.setXYZ(i, ...p);
        if (j === wide - 1) ends[1].geometry.attributes.position.setXYZ(i, ...p);
        if (i === 0) long[0].geometry.attributes.position.setXYZ(j, ...p);
        if (i === count - 1) long[1].geometry.attributes.position.setXYZ(j, ...p);
      }));
      position.needsUpdate = true;
      for (const l of [...ends, ...long]) l.geometry.attributes.position.needsUpdate = true;
      const { up, down, turn } = state, hidden = layer === 'between' && turn === 1 && (hem || state.back === 0);
      meshes.forEach((m) => { m.visible = !hidden; });
      long.forEach((l) => { l.visible = !hidden; });
      // no line where the strip only goes on, not folded yet
      const folded = { one: [true, up > 0], between: [up > 0, down > 0], two: [down > 0, true] }[layer];
      ends.forEach((l, i) => { l.visible = folded[i] && !hidden; });
    });
  }
  for (const layer of ['one', 'between', 'two']) { sheet(layer, false); sheet(layer, true); }

  /** A flat stroke from one point [x, v] to another, at a height y. */
  function stroke([x0, v0], [x1, v1], y, width, color) {
    const l = Math.hypot(x1 - x0, v1 - v0), nx = -(v1 - v0) / l * width / 2, nv = (x1 - x0) / l * width / 2;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x0 + nx, y, -v0 - nv, x1 + nx, y, -v1 - nv, x0 - nx, y, -v0 + nv, x1 - nx, y, -v1 + nv]), 3));
    geometry.setIndex([0, 1, 3, 0, 3, 2]);
    const mesh = new THREE.Mesh(geometry, basic(color));
    cloth.add(mesh);
    return mesh;
  }
  /** A row of stitches; the first starts and the last ends exactly at the points given. */
  const row = (from, to, count, y) => Array.from({ length: count }, (_, k) => {
    const at = (u) => [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u], unit = 1 / (count - 0.36);
    return stroke(at(k * unit), at((k + 0.64) * unit), y, 1.4, COLOR.thread);
  });
  const LINE = S - 0.8; // just inside the seam line, so that the turned strip covers the stitches
  const seams = [
    { from: [-WIDTH, -LINE], to: [-S, -LINE], count: 16, y: O[1] - GAP + 0.25 },
    { from: [-LINE, 0], to: [-LINE, -DEPTH], count: 14, y: O[1] + GAP + 0.25 },
  ].map((seam) => ({ ...seam, above: row(seam.from, seam.to, seam.count, seam.y), below: row(seam.from, seam.to, seam.count, -THICK - 0.2) }));

  // the stitches that hold the folded edge on the back, each from the fold to the garment
  const FOLD = BACK - (C[0] - S); // distance from the garment's edge to the fold
  const slanted = [
    ...Array.from({ length: 13 }, (_, k) => { const x = -WIDTH + 4 + k * 5.6; return stroke([x, -FOLD - 1.3], [x + 1.8, -FOLD + 1.6], BOTTOM - DROP.one - GAP - 0.5, 1.1, COLOR.thread); }),
    ...Array.from({ length: 9 }, (_, k) => { const v = -FOLD - 4 - k * 5.6; return stroke([-FOLD - 1.3, v - 1.8], [-FOLD + 1.6, v], BOTTOM - DROP.two + GAP - 0.5, 1.1, COLOR.thread); }),
  ];

  /** Text lying on a surface, or under it, upright for the reader. */
  function label(str, x, y, v, size, { under = false, weight = 600 } = {}) {
    const { texture, aspect } = text(str, { weight });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size * aspect, size), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
    mesh.rotation.set(under ? Math.PI / 2 : -Math.PI / 2, 0, under ? Math.PI : 0);
    mesh.position.set(x, y, -v);
    mesh.renderOrder = 2;
    cloth.add(mesh);
    return mesh;
  }
  label('right side', -62, 0.3, -56, 9);
  label('wrong side', -45, -THICK - 0.3, -42, 9, { under: true });
  const name = label('binding strip', -52, 0, 0, 8, { weight: 400 });

  // the distance between the last stitch and the corner
  const Y = O[1] + 0.4;
  const marks = [
    stroke([-S, -LINE], [-S, 7], Y, 0.6, COLOR.mark), stroke([0, -LINE], [0, 7], Y, 0.6, COLOR.mark), stroke([-S, 4.5], [0, 4.5], Y, 0.9, COLOR.mark),
    label('one seam allowance', -S / 2, Y, 13.5, 10),
  ];

  const needle = new THREE.Mesh(new THREE.ConeGeometry(1.6, 32, 16), new THREE.MeshLambertMaterial({ color: COLOR.edge }));
  needle.rotation.x = Math.PI; // its point down
  object.add(needle);

  const middle = new THREE.Vector3(-WIDTH / 2, -THICK / 2, DEPTH / 2); // the work is turned over in place, around it
  const wideView = new THREE.Vector3(-13, 0, 4), closeView = new THREE.Vector3(-36, 0, 24); // the points at the centre of the picture
  const view = new THREE.Vector3(), turned = new THREE.Vector3();

  function pose(next, { moving: inMotion }) {
    const { lay, sew, up, down, second, turn, over, fix, end } = next;
    state = { ...next, up: smooth(up), down: smooth(down), turn: part(turn, 0.14, 1) };
    lying = (END - S) * (1 - state.turn);
    updates.forEach((update) => update());

    cloth.rotation.z = Math.PI * (smooth(over) - smooth(end)); // turned over like a page, then back: the inside of the corner faces the reader
    // closer from step 7 on, before the strip opens: nothing sticks out to the right any more
    const near = smooth(part(turn, 0, 0.14)), size = 1 + 0.4 * near;
    cloth.scale.setScalar(size);
    cloth.position.copy(middle).sub(turned.copy(middle).applyEuler(cloth.rotation)).sub(view.lerpVectors(wideView, closeView, near)).multiplyScalar(size);

    const away = 1 - smooth(lay);
    name.position.set(-52, O[1] - GAP + 0.3 + 20 * away, 18.5 - 34 * away);
    name.visible = up === 0;
    marks.forEach((m) => { m.visible = sew === 1 && up === 0; });
    seams.forEach(({ above, below, count }, i) => {
      const done = (i ? second : sew) * count;
      above.forEach((m, k) => { m.visible = done >= k + 0.5; });
      below.forEach((m, k) => { m.visible = done >= k + 0.5; });
    });
    slanted.forEach((m, k) => { m.visible = fix * slanted.length >= k + 0.5; });

    let point = null;
    seams.forEach(({ from, to, y }, i) => {
      const u = i ? second : sew;
      if (u > 0.01 && u < 0.99) point = [from[0] + (to[0] - from[0]) * u, y, -(from[1] + (to[1] - from[1]) * u)];
    });
    if (fix > 0.01 && fix < 0.99) {
      const k = Math.min(slanted.length - 1, Math.floor(fix * slanted.length)), p = slanted[k].geometry.attributes.position;
      point = [p.getX(0), p.getY(0), p.getZ(0)];
    }
    needle.visible = inMotion && !!point;
    if (point) {
      cloth.updateMatrix();
      needle.position.set(...point).applyMatrix4(cloth.matrix).y += 16;
    }
  }

  return { object, pose, view: { distance: 372, target: [0, 0, 0], fov: 26, ratio: 0.8, free: true } };
}
