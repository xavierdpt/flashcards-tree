// Card 3387: how the upper thread of a lockstitch gets around the bobbin. The needle brings a loop of
// upper thread below the fabric; the point of the hook enters it, carries it down and around the
// bobbin case, one strand in front and one behind; the loop leaves the hook on the other side and
// is pulled up, which draws the lower thread into the fabric.
//
// x: along the seam, the finished stitches on the left; y: up, the fabric between -5 and 0; z:
// towards the reader. The bobbin case is a disc of axis z and centre C. J is the end of the loop,
// where it turns from the back strand to the front one; it goes once around the case, clockwise.
export const title = 'The hook of a sewing machine in 3D: its point enters the loop of upper thread below the fabric and carries it around the whole bobbin case, one strand in front and one behind; pulled up, the loop holds the lower thread.';

export const steps = [
  { caption: 'The needle brings the upper thread, in red. The bobbin holds the lower thread, in green.', state: { az: 24, el: 8, eye: -30, hook: -50, loop: 0, turn: 0, pull: 0 } },
  { caption: 'The needle rises a little: its thread makes a loop, and the point of the hook enters it.', duration: 3000, state: { az: 24, el: 8, eye: -26, hook: 14, loop: 1, turn: 0, pull: 0 } },
  { caption: 'The hook turns and carries the loop down. The needle goes back up.', duration: 4200, state: { az: 24, el: 8, eye: 24, hook: 205, loop: 1, turn: 190, pull: 0 } },
  { caption: 'From the side: one strand is in front of the bobbin, the other one behind it.', duration: 2400, state: { az: 82, el: 8, eye: 24, hook: 205, loop: 1, turn: 190, pull: 0 } },
  { caption: 'The loop leaves the hook and slips up the other side: it has gone around the whole bobbin.', duration: 4600, state: { az: 24, el: 8, eye: 24, hook: 225, loop: 1, turn: 325, pull: 0 } },
  { caption: 'The upper thread is pulled up: its loop draws the lower thread into the fabric.', duration: 3800, state: { az: 24, el: 8, eye: 24, hook: 225, loop: 1, turn: 325, pull: 1 } },
];

const CY = -59, CASE = 23, THICK = 9, HOOK = 38, STITCH = 14, WIDE = 13, YARN = 0.95, DEG = Math.PI / 180;
const COLOR = { upper: '#d5204a', lower: '#1b8a3a', hook: '#5d6f88', case_: '#c3cbd6', fabric: '#8fc3f4', cut: '#cfe3f8', needle: '#8a93a0', edge: '#585a5e' };
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => { const u = clamp(v); return u * u * (3 - 2 * u); };

export default function build({ THREE, text }) {
  const object = new THREE.Group();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mix = (a, b, u) => a.clone().lerp(b, u);
  const HOLE = V(0, -5, 0), KNOT = V(0, -2.5, 0);

  /** The end of the loop. */
  function end({ loop, turn, pull }) {
    if (turn <= 0) return V(0, CY + 34.3, -1.4 - 5.6 * loop); // behind the needle
    // on the hook, then closer to the case once it has left the hook
    const r = 34.3 - 7.3 * smooth((turn - 200) / 100), a = turn * DEG;
    const p = V(r * Math.sin(a), CY + r * Math.cos(a), -7 * (1 - smooth(turn / 45)));
    return pull ? mix(p, KNOT, pull) : p;
  }

  /** The two threads in a state, as lists of points. */
  function threads(state) {
    const J = end(state), eye = V(0, state.eye, 0), inside = state.eye < -6;
    // how far the strands are spread, to pass in front of the case and behind it
    const spread = WIDE * smooth(state.turn / 70) * (1 - 0.94 * state.pull), g = (u) => Math.min(1, u / 0.3) * Math.min(1, 0.25 + (1 - u) / 0.12);
    const strand = (from, to, sign, n) => Array.from({ length: n }, (_, k) => { const u = (k + 1) / (n + 1), p = mix(from, to, u); p.z += sign * spread * g(u); return p; });
    const upper = [V(-STITCH, -2.5, 0.5), V(-STITCH + 0.9, 0.2, 0.4), V(-STITCH + 2.6, 1.2, 0), V(-3, 1.2, 0), V(-0.9, 0, -0.6), V(-0.6, -2.5, -1), V(-0.4, -5, -1.2)];
    const bulge = state.turn <= 0 ? [mix(HOLE, J, 0.5).add(V(0, 0, -1.2 * state.loop))] : strand(HOLE, J, -1, 14);
    upper.push(...bulge, J);
    if (inside) upper.push(...(state.turn > 0 ? strand(eye, J, 1, 6).reverse() : []), eye, V(0.2, state.eye + 4, 1.9), V(0.3, -5, 1.9));
    else upper.push(...strand(HOLE, J, 1, 14).reverse(), V(0.4, -5, 1.2), V(0.4, -2.5, 1));
    if (state.eye > 2) upper.push(V(0.3, state.eye / 2, 0.6), eye, V(0.2, state.eye + 4, 1.9)); else upper.push(V(0.3, 0.5, 1.9));
    upper.push(V(0.3, 62, 1.9));

    // the lower thread, from the last stitch to the front of the bobbin case; the loop catches it at the end
    const top = V(-STITCH + 0.8, -6, 0.3), rim = V(-6.5, CY + CASE + 1.5, THICK + 1.4), lower = [V(-STITCH, -2.5, -0.5), top];
    const u = (J.y - top.y) / (rim.y - top.y), on = mix(top, rim, clamp(u));
    if (state.pull > 0 && J.x + 2.3 > on.x) { // it rests on the inner side of the loop
      const k = clamp((J.x + 2.3 - on.x) / 4), c = V(J.x + 2.3, J.y + 0.4 * k, on.z * (1 - k));
      if (state.pull > 0.9) lower.push(V(-STITCH / 2, -6 , 0));
      lower.push(c);
      if (state.pull > 0.9) lower.push(V(1, -6.5, 1.5));
    }
    lower.push(rim, V(-4, CY + 12, THICK + 1.2), V(-2, CY + 5, THICK + 0.6));
    return { upper, lower, J };
  }

  const curve = (points) => new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const wool = (color) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ color })); m.frustumCulled = false; object.add(m); return m; };
  const upperYarn = wool(COLOR.upper), lowerYarn = wool(COLOR.lower);
  const fixed = (points, color) => object.add(new THREE.Mesh(new THREE.TubeGeometry(curve(points), points.length * 8, YARN, 10), new THREE.MeshLambertMaterial({ color })));

  // the fabric, cut along the seam, with the stitches already made in front of the cut
  const slab = new THREE.Mesh(new THREE.BoxGeometry(110, 5, 26), new THREE.MeshLambertMaterial({ color: COLOR.fabric }));
  slab.position.set(-4, -2.5, -15.2);
  object.add(slab);
  for (let k = 1; k <= 3; k++) {
    const x = -STITCH * k;
    fixed([V(x - STITCH, -2.5, 0.5), V(x - STITCH + 0.9, 0.2, 0.4), V(x - STITCH + 2.6, 1.2, 0), V(x - 2.6, 1.2, 0), V(x - 0.9, 0.2, 0.4), V(x, -2.5, 0.5)], COLOR.upper);
    fixed([V(x - STITCH, -2.5, -0.5), V(x - STITCH + 0.9, -5.2, 0.2), V(x - STITCH + 2.6, -6.2, 0), V(x - 2.6, -6.2, 0), V(x - 0.9, -5.2, 0.2), V(x, -2.5, -0.5)], COLOR.lower);
  }

  // the bobbin in its case: the case is open in front, the lower thread is wound inside
  const metal = (color) => new THREE.MeshLambertMaterial({ color });
  const disc = (r, h, z, color) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64), metal(color)); m.rotation.x = Math.PI / 2; m.position.set(0, CY, z); object.add(m); };
  disc(CASE, 2 * THICK, 0, COLOR.case_);
  disc(15, 0.8, THICK, COLOR.lower);
  disc(6, 1.4, THICK, COLOR.case_);

  // the hook: a blade around the case, with a point in front and a notch where the loop is held
  const outline = new THREE.Shape(), at = (r, a) => [r * Math.sin(a * DEG), r * Math.cos(a * DEG)];
  outline.moveTo(...at(HOOK - 0.6, 0));
  for (let a = -4; a >= -150; a -= 4) outline.lineTo(...at(HOOK + 0.6, a));
  for (let a = -150; a <= -18; a += 4) outline.lineTo(...at(32, a));
  outline.lineTo(...at(32, -18));
  outline.lineTo(...at(36.2, -17));
  outline.lineTo(...at(36.4, -8));
  const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth: 2, bevelEnabled: false }), metal(COLOR.hook));
  blade.position.set(0, CY, -5);
  object.add(blade);

  // the needle, its eye near the point
  const needle = new THREE.Group();
  const part = (geometry, y) => { const m = new THREE.Mesh(geometry, metal(COLOR.needle)); m.position.y = y; needle.add(m); };
  part(new THREE.CylinderGeometry(1.15, 1.15, 90, 20), 46.5);
  part(new THREE.CylinderGeometry(1.15, 0.2, 5, 20), -3.5);
  object.add(needle);

  function label(str, x, y, z, color, size = 8.5) {
    const { texture, aspect } = text(str, { color }), m = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
    m.scale.set(size * aspect, size, 1);
    m.position.set(x, y, z);
    m.renderOrder = 3;
    object.add(m);
    return m;
  }
  const names = [label('needle', 20, 24, 0, COLOR.edge), label('bobbin', 47, CY - 16, 0, COLOR.edge), label('fabric', 36, 8, 0, '#2f6fae'), label('hook', -50, CY + 12, 0, COLOR.hook)];

  let placed = '';
  function pose(state) {
    const key = [state.eye, state.loop, state.turn, state.pull].join();
    if (placed !== key) {
      const { upper, lower } = threads(state);
      for (const [mesh, points] of [[upperYarn, upper], [lowerYarn, lower]]) { mesh.geometry.dispose(); mesh.geometry = new THREE.TubeGeometry(curve(points), points.length * 7, YARN, 10); }
      placed = key;
    }
    blade.rotation.z = -state.hook * DEG;
    needle.position.y = state.eye;
    names.forEach((m) => { m.visible = state.hook < -49; });
  }

  return { object, pose, threads, view: { distance: 340, target: [0, -36, 0], fov: 26, ratio: 1 } };
}
