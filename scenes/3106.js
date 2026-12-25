// Card 3106: which leg of a stitch is in front of the needle. A small piece of stockinette, its knit
// side in front, hangs from the left needle by five live stitches. The middle one has its two legs in
// two colours; the needle is then pulled out of it and put back the other way.
//
// Each row is one yarn, a path in space: x across, y up, z towards the reader. Within a stitch, u
// goes from 0 to 1, from the strand shared with the left neighbour to the one shared with the right.
// On the knit side the two legs are in front, and the top of the loop and those strands are behind:
// a loop comes out through the loop below, from back to front. A live loop goes over the needle.
export const title = 'A stitch on the needle in 3D: the right leg of the loop is in front of the needle and the left leg behind it; a stitch seated the other way has its left leg in front.';

export const steps = [
  { caption: 'The left needle, its tip on the right, with five live stitches. The knit side faces you.', state: { az: 12, el: 10, out: 0, turn: 0 } },
  { caption: 'From above: each loop goes over the needle, from the front right to the back left.', duration: 2200, state: { az: 12, el: 66, out: 0, turn: 0 } },
  { caption: 'In front: the right leg, in orange. This is the usual way to seat a stitch.', duration: 2200, state: { az: 28, el: 14, out: 0, turn: 0 } },
  { caption: 'From behind: the left leg, in green.', duration: 3000, state: { az: 196, el: 14, out: 0, turn: 0 } },
  { caption: 'In front again. Pull the needle back: the stitch is free.', duration: 4600, state: { az: 14, el: 14, out: 1, turn: 0 } },
  { caption: 'Put it back with its left leg in front: it is seated the other way.', duration: 4600, state: { az: 14, el: 14, out: 0, turn: 1 } },
];

const W = 21, H = 14, UP = 11.5, SIDE = 4.7, DEEP = 2.7, YARN = 2.05, NEEDLE = 6, STITCHES = 5, ROWS = 3;
const COLOR = { yarn: '#8fc3f4', below: '#a9cdee', right: '#f57c00', left: '#1b8a3a', needle: '#9aa3af' };
const TOP = 25; // the height of the needle above the middle of the last row

export default function build({ THREE, text }) {
  const object = new THREE.Group();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  /** The point u of a stitch of the fabric, centred at x = 0, y = 0. */
  const loop = (u) => V(W * (u - 0.5) + SIDE * Math.sin(4 * Math.PI * u), -UP * Math.cos(2 * Math.PI * u), -DEEP * Math.cos(4 * Math.PI * u));

  /**
   * A live stitch: it starts and ends like the others, and goes over the needle in between.
   * s: 1 when its right leg is in front, -1 when its left leg is; in between, the loop is turning.
   */
  function live(s) {
    const R = NEEDLE + YARN + 0.5, points = [];
    for (let k = 0; k <= 5; k++) points.push(loop(k * 0.045)); // the left leg, up to where it has come out in front
    points.push(V(-5.2, TOP - 13, 1.25 - 2.75 * s), V(-6, TOP - 4, -s * R));
    for (let k = 1; k <= 5; k++) { const a = Math.PI * k / 6; points.push(V(-6 + 2 * k, TOP + R * Math.sin(a), -s * R * Math.cos(a))); }
    points.push(V(6, TOP - 4, s * R), V(5.2, TOP - 13, 1.25 + 2.75 * s));
    for (let k = 5; k >= 0; k--) points.push(loop(1 - k * 0.045));
    return points;
  }

  const wool = (color) => new THREE.MeshLambertMaterial({ color });
  function yarn(points, color, radius = YARN) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 10, radius, 14), wool(color));
    object.add(mesh);
    return mesh;
  }
  const shift = (points, x, y) => points.map((p) => V(p.x + x, p.y + y, p.z));
  const column = (i) => (i - (STITCHES - 1) / 2) * W;

  // the rows of the fabric, from the bottom one
  for (let row = 1; row <= ROWS; row++) {
    const points = [];
    for (let i = 0; i < STITCHES; i++) for (let k = i ? 1 : 0; k <= 24; k++) points.push(loop(k / 24).add(V(column(i), -row * H, 0)));
    yarn(points, COLOR.below);
  }

  // the live row: each stitch on its own; the middle one in two halves, cut at the top of the loop
  const middle = (STITCHES - 1) / 2;
  for (let i = 0; i < STITCHES; i++) if (i !== middle) yarn(shift(live(1), column(i), 0), COLOR.yarn);
  const halves = [COLOR.left, COLOR.right].map((color) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), wool(color)); object.add(m); return m; });
  let seated = null;
  function seat(s) {
    if (seated === s) return;
    seated = s;
    const all = new THREE.CatmullRomCurve3(live(s), false, 'centripetal').getSpacedPoints(120);
    [all.slice(0, 61), all.slice(60)].forEach((points, k) => {
      halves[k].geometry.dispose();
      halves[k].geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 90, YARN, 14);
    });
  }

  // the needle, its tip on the right
  const needle = new THREE.Group();
  object.add(needle);
  const steel = new THREE.MeshLambertMaterial({ color: COLOR.needle });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(NEEDLE, NEEDLE, 128, 40), steel);
  const point = new THREE.Mesh(new THREE.CylinderGeometry(1.2, NEEDLE, 26, 40), steel);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1.3, 20, 14), steel);
  for (const [m, x] of [[shaft, -4], [point, 73], [cap, 86]]) { m.rotation.z = -Math.PI / 2; m.position.set(x, TOP, 0); needle.add(m); }

  /** Text that always faces the reader. */
  function label(str, x, y, z, color, size = 9.5) {
    const { texture, aspect } = text(str, { color });
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
    sprite.scale.set(size * aspect, size, 1);
    sprite.position.set(x, y, z);
    sprite.renderOrder = 3;
    object.add(sprite);
    return sprite;
  }
  const rightLeg = label('right leg', 26, TOP + 21, 8, COLOR.right), leftLeg = label('left leg', -26, TOP + 21, -8, COLOR.left);
  const smooth = (v) => { const u = Math.max(0, Math.min(1, v)); return u * u * (3 - 2 * u); };

  function pose({ az, out, turn }) {
    // the needle slides back out of the three stitches on the right, and in again once the loop has turned
    const away = turn > 0 ? 1 - smooth((turn - 0.45) / 0.55) : smooth((out - 0.45) / 0.55);
    needle.position.x = -100 * away;
    seat(1 - 2 * smooth(turn / 0.4));
    rightLeg.visible = turn === 0 && out === 0 && az > 20 && az < 60;
    leftLeg.visible = (turn === 0 && out === 0 && az > 170) || turn > 0.98;
    leftLeg.position.z = turn > 0 ? 8 : -8;
  }

  return { object, pose, view: { distance: 350, target: [6, 1, 0], fov: 26, ratio: 0.8 } };
}
