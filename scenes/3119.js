// Card 3119: mattress stitch. Two pieces of stockinette, their knit sides in front, are sewn edge to
// edge: the yarn passes behind the bar between the edge stitch and the next one, on one piece, then
// on the other. Pulled, it brings the two lines of bars together, and the edge stitches turn to the
// inside.
//
// Each piece is described flat, in (d, y, z): d is the distance from the line of bars, towards the
// edge (d < 0: the rest of the piece); z towards the reader. The right piece is the mirror of the
// left one. Closing bends the pieces backwards along the line of bars and moves them closer.
export const title = 'Mattress stitch in 3D: a yarn passes behind the horizontal bar beside the edge stitch, on one piece then on the other; pulled tight, it closes the seam and the edge stitches turn to the inside.';

export const steps = [
  { caption: 'Two knitted pieces side by side, knit sides facing you. In orange: the bars beside the edge stitches.', state: { az: 0, el: 6, sew: 0, close: 0, match: 0 } },
  { caption: 'The yarn goes behind the first bar of one piece, and comes out above it.', duration: 2800, state: { az: 0, el: 6, sew: 0.07, close: 0, match: 0 } },
  { caption: 'Then behind the bar facing it on the other piece, and so on, from side to side.', duration: 6500, state: { az: 0, el: 6, sew: 1, close: 0, match: 0 } },
  { caption: 'Pull the yarn: the two lines of bars come together.', duration: 4200, state: { az: 0, el: 6, sew: 1, close: 1, match: 0 } },
  { caption: 'From behind: the edge stitches, in dark blue, have turned to the inside.', duration: 3200, state: { az: 152, el: 14, sew: 1, close: 1, match: 0 } },
  { caption: 'In front, with yarn of the same color, the seam disappears between two columns.', duration: 3200, state: { az: 0, el: 6, sew: 1, close: 1, match: 1 } },
];

const W = 21, H = 14, UP = 11.5, SIDE = 4.7, DEEP = 2.7, YARN = 2.05, THIN = 1.5, ROWS = 6, INNER = 2;
const SPREAD = 3.4, BEND = 5, FROM = -4.5, APART = W + 9, CLOSED = 1.5; // extra room at the bars; length of the bend, and where it starts; half distances between the lines of bars
const COLOR = { cloth: '#8fc3f4', edge: '#3f7fc0', bar: '#f57c00', yarn: '#d5204a', needle: '#6b7480' };
const clamp = (v) => Math.max(0, Math.min(1, v));

export default function build({ THREE }) {
  const object = new THREE.Group();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  let shut = 0;

  /** From the flat piece to space. side: -1 for the left piece, 1 for the right one. */
  function place(side, d, y, z) {
    const angle = shut * Math.PI / 2;
    let x = d, back = 0, t = 0;
    z *= 1 - 0.5 * shut * clamp((d - 1) / 4); // the edge stitches are squeezed against each other
    if (angle > 1e-4 && d > FROM) {
      const k = angle / BEND, u = Math.min(d - FROM, BEND), rest = Math.max(0, d - FROM - BEND);
      t = k * u;
      x = FROM + Math.sin(t) / k + rest * Math.cos(t);
      back = (1 - Math.cos(t)) / k + rest * Math.sin(t);
    }
    // z is measured at a right angle to the bent piece
    return V(side * (APART + (CLOSED - APART) * shut - x - z * Math.sin(t)), y, z * Math.cos(t) - back);
  }

  /** The point u (0 to 1) of the stitch of the column c (0: the edge stitch, then inwards) in a row, flat. */
  function stitch(c, u) {
    let d = W * (0.5 - c) + W * (u - 0.5) + SIDE * Math.sin(4 * Math.PI * u);
    d += (1 - shut) * SPREAD / 2 * Math.max(-1, Math.min(1, d / 3)); // a little more room between the edge stitch and the next one
    return [d, -UP * Math.cos(2 * Math.PI * u), -DEEP * Math.cos(4 * Math.PI * u)];
  }
  const middle = (ROWS - 1) / 2, height = (row) => (row - middle) * H;

  const tube = (points, radius, per) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'centripetal'), Math.round(points.length * per), radius, 10);
  const parts = [];
  function yarn(color, points) { // points: a function, called again when the pieces move
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ color }));
    mesh.frustumCulled = false;
    object.add(mesh);
    parts.push(() => { mesh.geometry.dispose(); mesh.geometry = tube(points(), YARN, 3); });
    return mesh;
  }
  for (const side of [-1, 1]) for (let row = 0; row < ROWS; row++) {
    // one row is one yarn; it is cut into three only to colour it: the piece, the bar, the edge stitch
    const flat = [];
    for (let c = INNER; c >= 0; c--) for (let k = c === INNER ? 0 : 1; k <= 28; k++) flat.push([c, k]);
    const bar = flat.findIndex(([c, k]) => c === 1 && k === 27), after = flat.findIndex(([c, k]) => c === 0 && k === 1);
    const put = (from, to) => () => flat.slice(from, to + 1).map(([c, k]) => { const [d, y, z] = stitch(c, k / 28); return place(side, d, y + height(row), z); });
    yarn(COLOR.cloth, put(0, bar));
    yarn(COLOR.bar, put(bar, after));
    yarn(COLOR.edge, put(after, flat.length - 1));
  }

  // the sewing yarn: behind each bar, from below to above, left then right; in front of the edges in between
  function sewing() {
    // pulled, the yarn sinks between the two pieces, down to the bars
    const behind = -DEEP - YARN - THIN - 0.2 + 1.8 * shut, front = 4.2 - 7 * shut;
    const points = [place(-1, 0, height(0) - UP - 22, front + 3)];
    let last = null;
    for (let row = 0; row < ROWS; row++) for (const side of [-1, 1]) {
      const y = height(row) - UP, under = place(side, 0, y - 5.2, front);
      if (last) { // across, over the edge stitches, closer to them as the seam closes
        const lift = 5.5 * (1 - shut);
        for (const u of [0.25, 0.5, 0.75]) points.push(last.clone().lerp(under, u).add(V(0, 0, lift)));
      }
      points.push(under, place(side, 0, y - 2.6, behind + 1.6), place(side, 0, y, behind), place(side, 0, y + 2.6, behind + 1.6));
      last = place(side, 0, y + 5.2, front);
      points.push(last);
    }
    points.push(last.clone().add(V(-4, 7, 5)), last.clone().add(V(-8, 20, 9)));
    return points;
  }
  const thread = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ color: COLOR.yarn }));
  thread.frustumCulled = false;
  object.add(thread);
  let path = null;
  parts.push(() => {
    path = new THREE.CatmullRomCurve3(sewing(), false, 'centripetal');
    path.arcLengthDivisions = 600;
    thread.geometry.dispose();
    thread.geometry = new THREE.TubeGeometry(path, 700, THIN, 10);
  });

  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.5, 24, 16), new THREE.MeshLambertMaterial({ color: COLOR.needle }));
  object.add(needle);

  // at the end, everything takes the colour of the knitting
  const tinted = object.children.filter((m) => m.isMesh && m !== needle).map((m) => [m.material, m.material.color.clone()]), plain = new THREE.Color(COLOR.cloth);
  let placed = null;
  function pose({ sew, close, match }, { moving: inMotion }) {
    shut = clamp(close);
    if (placed !== shut) { parts.forEach((build_) => build_()); placed = shut; }
    const blend = clamp((match - 0.5) / 0.5); // once the front is in view
    tinted.forEach(([material, color]) => material.color.copy(color).lerp(plain, blend));
    // the yarn is drawn up to where the needle is
    const rings = Math.floor(sew * 700);
    thread.geometry.setDrawRange(0, rings * 10 * 6);
    thread.visible = rings > 0;
    needle.visible = close === 0 && sew > 0.005 && sew < 0.995;
    if (needle.visible) {
      const p = path.getPointAt(sew), way = path.getTangentAt(sew);
      needle.quaternion.setFromUnitVectors(V(0, 1, 0), way);
      needle.position.copy(p).addScaledVector(way, 11);
    }
  }

  return { object, pose, view: { distance: 330, target: [0, -4, 0], fov: 26, ratio: 0.85 } };
}
