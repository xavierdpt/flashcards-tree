// Card 3076: shortening jeans with their original hem. The bottom of a leg, part of it cut away: the
// hem is rolled up on the outside, sewn to the leg right beside the hem, rolled down again, and the
// fold that is left behind it is turned up inside the leg.
//
// The leg is a profile (r, y) turned around the vertical axis. A position s on the profile goes from
// the top of the leg to the edge of the hem and never changes: the fabric is only rolled, the turn
// moving along it, so its distance from the axis hardly varies and nothing is stretched.
//   F: where the leg is folded; S1 and S2: the two places joined by the new seam, at a distance E
//   from the fold on each side; the original hem starts just after S2.
export const title = 'Shortening jeans with the original hem in 3D: the hem is rolled up on the outside and sewn to the leg right beside the hem; turned back down, it hides the new seam, and the excess is a fold inside the leg.';

export const steps = [
  { caption: 'The bottom of a jeans leg, with its original hem. A part is cut away to show the inside.', state: { az: 26, el: 16, up: 0, sew: 0, down: 0, tuck: 0, mark: 0 } },
  { caption: 'Fold the hem up on the outside of the leg.', duration: 3200, state: { az: 26, el: 16, up: 1, sew: 0, down: 0, tuck: 0, mark: 0 } },
  { caption: 'Sew all around the leg, right beside the hem: the needle goes through both layers.', duration: 4200, state: { az: 26, el: 16, up: 1, sew: 1, down: 0, tuck: 0, mark: 0 } },
  { caption: 'Turn the hem back down. The excess is left behind it, as a fold.', duration: 3200, state: { az: 26, el: 16, up: 1, sew: 1, down: 1, tuck: 0, mark: 0 } },
  { caption: 'Turn this fold up, inside the leg.', duration: 3200, state: { az: 26, el: 16, up: 1, sew: 1, down: 1, tuck: 1, mark: 0 } },
  { caption: 'From the other side: the original hem is kept, and it hides the seam. Dashed: the old length.', duration: 3200, state: { az: -110, el: 10, up: 1, sew: 1, down: 1, tuck: 1, mark: 1 } },
];

const R = 40, TOP = 50, BEND = 1.3, E = 17, HEM = 13, F = 66; // BEND: radius of a turn
const S1 = F - E, S2 = F + E, LENGTH = S2 + 1 + HEM, SEAM = TOP - S1; // SEAM: its height
const FROM = 88, SWEEP = 285, STITCHES = 34, DEG = Math.PI / 180; // the leg is there from FROM, over SWEEP degrees
const COLOR = { right: '#4f83b8', wrong: '#cfdbe8', hem: '#7fa8d1', edge: '#26384f', stitch: '#e0a030', thread: '#d5204a', needle: '#585a5e' };
const smooth = (u) => u * u * (3 - 2 * u);

/**
 * A path that starts at (0, 0) going down (or up: way = -1), goes straight for a length `straight`,
 * then makes a half turn of radius `radius` towards `side` (1: outwards) and comes back.
 * Returns the point at a length l, shifted by `off` outwards from the starting line.
 */
function rolled(l, straight, radius, side, way = 1, off = 0) {
  if (l <= straight) return [off, -way * l];
  const a = Math.min(Math.PI, (l - straight) / radius), rest = Math.max(0, l - straight - Math.PI * radius);
  const k = radius - side * off; // the shifted line turns on a longer or shorter arc
  return [side * radius - side * k * Math.cos(a), -way * (straight + k * Math.sin(a) - rest)];
}

export default function build({ THREE, text }) {
  const object = new THREE.Group();
  const now = { up: 0, down: 0, tuck: 0, bend: BEND };

  /** The profile: the point (r, y) at the position s. */
  function profile(s) {
    const { up, down, tuck, bend } = now, halfTurn = Math.PI * bend;
    if (!down && !tuck) { // the turn goes from the edge of the hem to F
      const start = LENGTH - (LENGTH - F + halfTurn / 2) * up;
      const [x, y] = rolled(s, start, bend, 1);
      return [R + x, TOP + y];
    }
    if (s <= S1) return [R, TOP - s];
    if (s >= S2) { // the hem, held at the seam: the turn goes from its edge to the seam
      const l = s - S2, [x, y] = rolled(l, (LENGTH - S2) * (1 - down), bend, 1, -1);
      return [R + 2 * bend + x, SEAM + y];
    }
    // the excess: two layers, joined at F by a half turn, that roll up together inside the leg
    const flat = E - halfTurn / 2, l = Math.min(s - S1, S2 - s, flat), turn = (E - 1) * (1 - tuck), radius = 1.9 * bend;
    const inner = rolled(l, turn, radius, -1, 1, -bend), outer = rolled(l, turn, radius, -1, 1, bend);
    if (l < flat) { const [x, y] = s < F ? inner : outer; return [R + bend + x, SEAM + y]; }
    const a = (s - S1 - flat) / bend, mx = (inner[0] + outer[0]) / 2, my = (inner[1] + outer[1]) / 2, ux = inner[0] - mx, uy = inner[1] - my;
    return [R + bend + mx + ux * Math.cos(a) - uy * Math.sin(a), SEAM + my + ux * Math.sin(a) + uy * Math.cos(a)];
  }
  const around = (r, y, t) => { const a = (FROM + t * SWEEP) * DEG; return [r * Math.sin(a), y, r * Math.cos(a)]; };

  const samples = (from, to, step = 0.5) => Array.from({ length: Math.ceil((to - from) / step) + 1 }, (_, i) => Math.min(to, from + i * step));
  const places = [];
  /** A part of the leg between two positions, in two colours. */
  function cloth(from, to, colors, turns = 72) {
    const list = samples(from, to), position = new THREE.BufferAttribute(new Float32Array(list.length * (turns + 1) * 3), 3), index = [];
    for (let i = 0; i + 1 < list.length; i++) for (let j = 0; j < turns; j++) { const a = i * (turns + 1) + j, b = a + turns + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
    const meshes = colors.map((color, k) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', position);
      g.setIndex(index);
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, side: k ? THREE.BackSide : THREE.FrontSide }));
      m.frustumCulled = false;
      object.add(m);
      return m;
    });
    places.push(() => {
      let n = 0;
      for (const s of list) { const [r, y] = profile(s); for (let j = 0; j <= turns; j++) position.setXYZ(n++, ...around(r, y, j / turns)); }
      position.needsUpdate = true;
      meshes.forEach((m) => m.geometry.computeVertexNormals());
    });
  }
  cloth(0, S2 + 1, [COLOR.right, COLOR.wrong]);
  cloth(S2 + 1, LENGTH, [COLOR.hem, COLOR.wrong]);

  /** The two cut ends of the leg, drawn as a band; the hem, folded in itself, is thicker. */
  for (const t of [0, 1]) for (const [from, to, width] of [[0, S2 + 1, 1], [S2 + 1, LENGTH, 2.2]]) {
    const list = samples(from, to, 0.4), position = new THREE.BufferAttribute(new Float32Array(list.length * 6), 3), index = [];
    for (let i = 0; i + 1 < list.length; i++) index.push(2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', position);
    g.setIndex(index);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: COLOR.edge, side: THREE.DoubleSide }));
    m.frustumCulled = false;
    object.add(m);
    const shift = t ? 0.004 : -0.004; // just outside the cut, to be seen
    places.push(() => {
      list.forEach((s, i) => {
        const p = profile(s), q = profile(Math.min(LENGTH, s + 0.05)), o = profile(Math.max(0, s - 0.05));
        const dx = q[0] - o[0], dy = q[1] - o[1], n = Math.hypot(dx, dy) || 1;
        position.setXYZ(2 * i, ...around(p[0] - dy / n * width / 2, p[1] + dx / n * width / 2, t + shift));
        position.setXYZ(2 * i + 1, ...around(p[0] + dy / n * width / 2, p[1] - dx / n * width / 2, t + shift));
      });
      position.needsUpdate = true;
    });
  }

  /** Stitches around the leg at a position s of the fabric, on both of its sides. */
  function topstitching(s, count, color, width) {
    for (const d of [-0.5, 0.5]) for (let k = 0; k < count; k++) {
      const g = new THREE.BufferGeometry(), position = new THREE.BufferAttribute(new Float32Array(12), 3);
      g.setAttribute('position', position);
      g.setIndex([0, 1, 3, 0, 3, 2]);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
      m.frustumCulled = false;
      object.add(m);
      places.push(() => {
        const p = profile(s), q = profile(s + 0.1), dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy);
        [[0.2, -1], [0.8, -1], [0.2, 1], [0.8, 1]].forEach(([u, v], i) => position.setXYZ(i, ...around(p[0] - dy / n * d + dx / n * v * width / 2, p[1] + dx / n * d + dy / n * v * width / 2, (k + u) / count)));
        position.needsUpdate = true;
      });
    }
  }
  topstitching(S2 + 2.6, 40, COLOR.stitch, 1.1); // that of the original hem

  // the new seam: each stitch goes through the leg and the turned up part
  const seam = Array.from({ length: STITCHES }, (_, k) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2 * BEND + 1.5, 1.2, 0.6 * R * SWEEP * DEG / STITCHES), new THREE.MeshBasicMaterial({ color: COLOR.thread }));
    const t = (k + 0.5) / STITCHES;
    m.position.set(...around(R + BEND, SEAM, t));
    m.rotation.y = (FROM + t * SWEEP - 90) * DEG;
    object.add(m);
    return m;
  });
  const needle = new THREE.Mesh(new THREE.ConeGeometry(1.5, 30, 16), new THREE.MeshLambertMaterial({ color: COLOR.needle }));
  object.add(needle);

  // the old length
  const old = Array.from({ length: 40 }, (_, k) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.55 * R * 2 * Math.PI / 40), new THREE.MeshBasicMaterial({ color: COLOR.edge, transparent: true }));
    const a = k * 9 * DEG;
    m.position.set(R * Math.sin(a), TOP - LENGTH, R * Math.cos(a));
    m.rotation.y = a - Math.PI / 2;
    object.add(m);
    return m;
  });

  function label(str, size, x, y, z) {
    const { texture, aspect } = text(str), m = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
    m.scale.set(size * aspect, size, 1);
    m.position.set(x, y, z);
    m.renderOrder = 3;
    object.add(m);
    return m;
  }
  const names = [label('original hem', 9, -30, TOP - LENGTH - 9, 40), label('excess', 9, 62, SEAM - 10, 30), label('excess', 9, 8, SEAM + 27, -30)];

  let placed = '';
  function pose({ up, sew, down, tuck, mark }, { moving: inMotion }) {
    // everything is pressed flat at the end: the turns get tighter
    const pressed = Math.max(0, (tuck - 0.6) / 0.4), bend = BEND * (1 - 0.6 * pressed);
    Object.assign(now, { up, down, tuck: Math.min(1, tuck / 0.75), bend });
    seam.forEach((m, k) => { // the stitches are squeezed in the fold, under the edge of the hem
      m.scale.set(1 + ((2 * bend + 0.2) / (2 * BEND + 1.5) - 1) * pressed, 1 - 0.6 * pressed, 1);
      m.position.set(...around(R + bend, SEAM - 0.3 * pressed, (k + 0.5) / STITCHES));
    });
    const key = [up, down, tuck].join();
    if (placed !== key) { places.forEach((place) => place()); placed = key; }
    seam.forEach((m, k) => { m.visible = sew * STITCHES >= k + 0.5; });
    needle.visible = inMotion && sew > 0.01 && sew < 0.99;
    if (needle.visible) { // pointing at the leg from outside, level with the seam
      const a = (FROM + sew * SWEEP) * DEG, out = R + 2 * BEND + 15;
      needle.position.set(out * Math.sin(a), SEAM, out * Math.cos(a));
      needle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a)));
    }
    old.forEach((m) => { m.visible = mark > 0; m.material.opacity = smooth(mark); });
    names[0].visible = up === 0;
    names[1].visible = down === 1 && tuck === 0;
    names[2].visible = tuck === 1 && mark === 0;
  }

  return { object, pose, view: { distance: 330, target: [0, 2, 0], fov: 26, ratio: 0.88 } };
}
