// Card 3334: C6B, a cable crossed at the back. Six stitches are on the left needle; the first three
// (on the right, group A) go onto a cable needle held behind, the next three (group B) are knitted,
// then those of the cable needle. B passes in front of A and leans to the right.
//
// x: across, y: up, z: towards the reader; row r is at the height r * H, and the crossing is made
// between the rows C and C + 1. A stitch is a path in u (0 to 1), from its left end to its right
// end. The right needle pulls it through the stitch below; it is live as long as it is on a needle (its loop goes over
// it), and settles in the fabric once the next stitch has come through it. The crossing shifts each
// column sideways, more and more from row to row, and brings B forward and A backward.
export const title = 'A cable crossing (C6B) in 3D: three stitches wait on a cable needle behind the work while the next three are knitted; once all are knitted, the front group passes over the other one and leans to the right.';

export const steps = [
  { caption: 'Six stitches on the left needle. You knit from its tip: the three orange ones come first.', state: { az: 16, el: 20, slip: 0, hold: 0, front: 0, back: 0, again: 0, whole: 0 } },
  { caption: 'Slip these three onto a cable needle, tip against tip.', duration: 3600, state: { az: 16, el: 20, slip: 1, hold: 0, front: 0, back: 0, again: 0, whole: 0 } },
  { caption: 'Hold the cable needle behind the work.', duration: 2400, state: { az: 16, el: 20, slip: 1, hold: 1, front: 0, back: 0, again: 0, whole: 0 } },
  { caption: 'Knit the next three: enter the stitch, catch the yarn, pull a new loop through.', duration: 12000, state: { az: 16, el: 20, slip: 1, hold: 1, front: 1, back: 0, again: 0, whole: 0 } },
  { caption: 'The groups change places: the blue ones pass to the right, in front.', duration: 4200, state: { az: 16, el: 20, slip: 1, hold: 1, front: 1, back: 0.4, again: 0, whole: 0 } },
  { caption: 'Bring the cable needle back up and knit its stitches, with the orange part of the yarn.', duration: 13000, state: { az: 16, el: 20, slip: 1, hold: 1, front: 1, back: 1, again: 0, whole: 0 } },
  { caption: 'Slide the stitches back to the left needle, ready for the next row. The groups have crossed.', duration: 6500, state: { az: 16, el: 20, slip: 1, hold: 1, front: 1, back: 1, again: 1, whole: 0 } },
  { caption: 'The whole picture, with plain rows added before and after: the crossing stays in the fabric.', duration: 4200, state: { az: 16, el: 20, slip: 1, hold: 1, front: 1, back: 1, again: 1, whole: 1 } },
];

const W = 19, H = 14, UP = 11.5, SIDE = 4.2, DEEP = 2.6, YARN = 1.9, NEEDLE = 4.6, TOP = 25, K = 28;
const C = 4, CROSS = 3 * W, FORWARD = 6, BEHIND = -17; // the last row below the crossing (from 0); depths
const COLOR = { front: ['#3f7fc0', '#5c98d6'], back: ['#ee8f2f', '#f7ab5c'], needle: '#9aa3af', cable: '#6f9a72' };
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => { const u = clamp(v); return u * u * (3 - 2 * u); };
const part = (v, from, to) => clamp((v - from) / (to - from));

export default function build({ THREE }) {
  const object = new THREE.Group(), work = new THREE.Group();
  object.add(work);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // the two shapes of a stitch, sampled at the same places: settled in the fabric, and live on a needle
  const settled = Array.from({ length: K + 1 }, (_, k) => { const u = k / K; return V(W * (u - 0.5) + SIDE * Math.sin(4 * Math.PI * u), -UP * Math.cos(2 * Math.PI * u), -DEEP * Math.cos(4 * Math.PI * u)); });
  const live = (() => {
    const R = NEEDLE + YARN + 0.4, at = (u) => V(W * (u - 0.5) + SIDE * Math.sin(4 * Math.PI * u), -UP * Math.cos(2 * Math.PI * u), -DEEP * Math.cos(4 * Math.PI * u)), points = [];
    for (let k = 0; k <= 4; k++) points.push(at(k * 0.055));
    points.push(V(-5, TOP - 12, -1.2), V(-5.4, TOP - 4, -R));
    for (let k = 1; k <= 5; k++) { const a = Math.PI * k / 6; points.push(V(-5.4 + 1.8 * k, TOP + R * Math.sin(a), -R * Math.cos(a))); }
    points.push(V(5.4, TOP - 4, R), V(5, TOP - 12, 3.6));
    for (let k = 4; k >= 0; k--) points.push(at(1 - k * 0.055));
    return new THREE.CatmullRomCurve3(points, false, 'centripetal').getSpacedPoints(K);
  })();

  const now = {};

  // Knitting a stitch, in the time p (0 to 1): the right needle goes into it from front to back
  // (until 0.3), the yarn goes around its tip and makes a new loop (0.32 to 0.5), the needle pulls this
  // loop through to the front (until 0.72), and the old stitch leaves its needle (0.74 to 0.92).
  const LIFT = H, LEVEL = C * H + TOP + LIFT, AHEAD = 10; // both needles are at the same height; the tip is a little past its last stitch
  const caught = (p) => smooth(part(p, 0.32, 0.5)), dropped = (p) => smooth(part(p, 0.74, 0.92));
  const REST = V(-1, 0, 0), INTO = V(-0.55, 0.14, -0.82).normalize();
  /** The right needle while it knits the stitch at x: its tip, its direction, and how far it is from its rest. */
  function gesture(x, p, from) {
    const hole = V(x, LEVEL - 13, 0), before = hole.clone().addScaledVector(INTO, -9), inside = hole.clone().addScaledVector(INTO, 13), rest = V(x - AHEAD, LEVEL, 9);
    const start = V(from, LEVEL, 9), go = (a, b, u) => a.clone().lerp(b, smooth(u));
    if (p < 0.18) return { tip: go(start, before, p / 0.18), way: go(REST, INTO, p / 0.18).normalize() };
    if (p < 0.5) return { tip: go(before, inside, (p - 0.18) / 0.12), way: INTO.clone() };
    if (p < 0.7) return { tip: go(inside, before, (p - 0.5) / 0.2), way: INTO.clone() };
    return { tip: go(before, rest, (p - 0.7) / 0.24), way: go(INTO, REST, (p - 0.7) / 0.24).normalize() };
  }
  /** A point of the needle at rest (its distance `along` from the tip, y and z from the axis), wherever the needle is. */
  function onNeedle(along, y, z) {
    const axis = now.right.way.clone().negate(), side = axis.clone().cross(V(0, 1, 0)).normalize(), up = side.clone().cross(axis).normalize();
    return now.right.tip.clone().addScaledVector(axis, along).addScaledVector(up, y).addScaledVector(side, z);
  }
  const shift = (r) => smooth((r - (C - 2)) / 5); // how far a column has gone across at the row r
  const apart = (r) => smooth((4.2 - Math.abs(r - C - 0.5)) / 1.8); // how much the groups are one before the other
  const columns = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((c, i) => ({ x: c * W, back: i > 2, turn: 2 - (i % 3) }));

  const turnOf = (column) => clamp((column.back ? now.back : now.front) - column.turn);
  /** How much a stitch has grown (row C + 1: when the yarn is caught), and how much the one below has left its needle. */
  const grownAt = (column, row) => (row <= C ? 1 : caught(turnOf(column)));
  const leftAt = (column, row) => (row < C ? 1 : row === C ? dropped(turnOf(column)) : 0);

  /** The path of a stitch, or null when it does not exist yet. */
  function stitch(column, row) {
    const grown = grownAt(column, row), laid = row <= C ? 1 : smooth(part(turnOf(column), 0.2, 0.32)); // laid: the yarn brought behind the stitch
    if (laid <= 0) return null;
    const live_ = 1 - leftAt(column, row), side = column.back ? -1 : 1;
    const held = column.back && row === C ? now.hold : 0, lifted = row === C ? (column.back ? now.liftBack : now.liftFront) : 0;
    const here = column.x + side * CROSS * now.cross;
    return settled.map((s, k) => {
      const p = s.clone().lerp(live[k], live_), high = live_ * clamp((p.y - 1) / (TOP - 6)), r = row + Math.max(-UP, Math.min(UP, p.y)) / H;
      // its place in the fabric
      const low = V(p.x + column.x + side * CROSS * now.cross * shift(r), p.y + row * H, p.z + side * FORWARD * now.cross * apart(r));
      // its place on a needle: the left one, the cable needle, or the right one, which moves
      let top = V(p.x + here, p.y + row * H + LIFT * lifted, p.z + BEHIND * held);
      if (row === C + 1 && now.right) {
        const t = turnOf(column), away = t >= 1 ? here - now.restTip : 4 + (AHEAD - 4) * smooth(part(t, 0.5, 0.9));
        top = onNeedle(away + p.x, p.y - TOP, p.z);
        // at the end, each stitch passes from the right needle to the left one
        if (now.again > 0) top.lerp(V(p.x + here, p.y + row * H, p.z), smooth((now.leftTip - here + 8) / 14));
      }
      const q = low.lerp(top, high);
      // a new stitch comes from the yarn, behind the one it goes through
      if (grown < 1) q.lerp(V(column.x + side * CROSS * now.cross * shift(row - 0.8) + W * (0.5 - (1 - k / K) * laid), row * H - UP, -DEEP + side * FORWARD * now.cross * apart(row - 0.8)), 1 - grown);
      return q;
    });
  }

  /**
   * A yarn in one piece: a tube swept along the points, whatever their number, with a colour for each
   * point and round ends. There are no joints between the stitches, so none can show.
   */
  const RADIAL = 10, yarns = new Map(), palette = new Map();
  const rgb = (color) => { if (!palette.has(color)) palette.set(color, new THREE.Color(color)); return palette.get(color); };
  function yarn(key, points, colors, parent = work) {
    // the same place twice would give the curve no direction
    const kept = points.map((p, i) => i).filter((i) => i === 0 || points[i].distanceToSquared(points[i - 1]) > 1e-4);
    const curve = new THREE.CatmullRomCurve3(kept.map((i) => points[i]), false, 'centripetal'), n = (kept.length - 1) * 2;
    const path = curve.getPoints(n), rings = [], up = V(0, 0, 1), way = V(0, 0, 0);
    path.forEach((p, i) => {
      way.copy(path[Math.min(n, i + 1)]).sub(path[Math.max(0, i - 1)]).normalize();
      // the ring turns with the yarn without twisting
      up.addScaledVector(way, -up.dot(way));
      if (up.lengthSq() < 1e-6) up.set(way.y, -way.x, 0);
      up.normalize();
      rings.push({ p, up: up.clone(), side: way.clone().cross(up), way: way.clone(), color: rgb(colors[kept[Math.round(i / 2)]]), r: YARN });
    });
    const round = (ring, sign) => [0.45, 0.8, 1].map((h) => ({ ...ring, p: ring.p.clone().addScaledVector(ring.way, sign * YARN * h), r: YARN * Math.sqrt(1 - h * h) }));
    rings.unshift(...round(rings[0], -1).reverse());
    rings.push(...round(rings[rings.length - 1], 1));

    let m = yarns.get(key);
    if (!m) {
      m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
      m.frustumCulled = false;
      parent.add(m);
      yarns.set(key, m);
    }
    const count = rings.length * RADIAL;
    if (m.geometry.attributes.position?.count !== count) {
      m.geometry.dispose();
      m.geometry = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'color']) m.geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      const index = [];
      for (let a = 0; a + 1 < rings.length; a++) for (let b = 0; b < RADIAL; b++) { const c = (b + 1) % RADIAL, e = a * RADIAL, f = e + RADIAL; index.push(e + b, e + c, f + b, e + c, f + c, f + b); }
      m.geometry.setIndex(index);
    }
    const { position, normal, color } = m.geometry.attributes;
    let v = 0;
    for (const ring of rings) for (let b = 0; b < RADIAL; b++) {
      const t = 2 * Math.PI * b / RADIAL, c = Math.cos(t), q = Math.sin(t);
      const x = c * ring.up.x + q * ring.side.x, y = c * ring.up.y + q * ring.side.y, z = c * ring.up.z + q * ring.side.z;
      position.setXYZ(v, ring.p.x + x * ring.r, ring.p.y + y * ring.r, ring.p.z + z * ring.r);
      normal.setXYZ(v, x, y, z);
      color.setXYZ(v++, ring.color.r, ring.color.g, ring.color.b);
    }
    position.needsUpdate = normal.needsUpdate = color.needsUpdate = true;
  }

  /** Two stitches that follow each other, given in the direction of the yarn: pulled apart, each gives some yarn. */
  function share(a, b) {
    const pull = b[0].clone().sub(a[K]), give = pull.length() > 12 ? 6 / pull.length() : 0.5, reach = 11;
    for (let k = 0; k < reach; k++) { const w = smooth(1 - k / reach) * give; a[K - k].addScaledVector(pull, w); b[k].addScaledVector(pull, -w); }
  }
  function knit() {
    const shade = (i, row) => COLOR[columns[i].back ? 'back' : 'front'][row % 2];
    for (let row = 0; row <= C; row++) {
      const points = [], colors = [], add = (list, color) => { for (const p of list) { points.push(p); colors.push(color); } };
      const paths = columns.map((c) => stitch(c, row));
      share(paths[2], paths[3]);
      paths.forEach((p, i) => add(p, shade(i, row)));
      if (row === C) {
        // this yarn goes on: it is brought to the blue stitches, in front of the waiting ones, makes the
        // new stitches from right to left, and goes to the ball, far behind on the right
        const next = row + 1, from = paths[5][K], blue = COLOR.front[next % 2], order = [2, 1, 0, 5, 4, 3];
        const made = order.map((i) => stitch(columns[i], next)?.reverse());
        const begin = (i) => {
          const c = columns[i], side = c.back ? -1 : 1;
          return V(c.x + side * CROSS * now.cross * shift(next - 0.8) + W / 2, next * H - UP, -DEEP + side * FORWARD * now.cross * apart(next - 0.8));
        };
        const to = made[0] ? made[0][0] : from.clone().lerp(begin(2), now.brought), far = Math.abs(to.x - from.x) / CROSS, out = Math.min(1, 8 * now.brought);
        if (now.brought > 0) add([from.clone().add(V(5 * out, 3 * out, 3 * out)), from.clone().lerp(to, 0.35).add(V(4 * out, 0, 7.5 * far)), from.clone().lerp(to, 0.7).add(V(0, 0, 7.5 * far)), to], blue);
        let last = to.clone();
        order.forEach((i, n) => {
          const t = turnOf(columns[i]);
          if (made[n]) { if (n === 3) share(made[2], made[3]); last = made[n][K].clone(); } else if (t > 0) last.lerp(begin(i), smooth(t / 0.2)); // the yarn goes to the next one with the needle
        });
        made.forEach((p, n) => { if (p) add(p, shade(order[n], next)); });
        // the yarn still to be knitted: blue for the length that the blue stitches need, then orange, so
        // that the orange part comes closer as the blue stitches use up the blue one
        const incoming = new THREE.CatmullRomCurve3([last, last.clone().add(V(-3, 0, -5)), last.clone().add(V(4, 5, -20)), V(70, last.y + 22, -70), V(150, last.y + 40, -120)], false, 'centripetal').getPoints(80);
        let ahead = 330 * (1 - [0, 1, 2].reduce((sum, k) => sum + caught(clamp(now.front - k)), 0) / 3), before = null;
        for (const p of incoming) {
          if (before) ahead -= p.distanceTo(before);
          before = p;
          add([p], ahead > 0 ? blue : COLOR.back[next % 2]);
        }
        now.end = last;
      }
      yarn(row, points, colors);
    }
  }

  /**
   * The whole picture, shown at the end: the crossing once it has settled in the fabric, with plain rows
   * below and above, the last one on a needle. It fades in over the scene; nothing is knitted there.
   */
  const FIRST = -4, LAST = C + 6, whole = new THREE.Group();
  work.add(whole);
  function buildWhole() {
    for (let row = FIRST; row <= LAST; row++) {
      if (row >= 0 && row < C) continue; // those rows are there already
      const paths = columns.map((c) => {
        const side = c.back ? -1 : 1;
        return (row === LAST ? live : settled).map((s) => { const r = row + Math.max(-UP, Math.min(UP, s.y)) / H; return V(s.x + c.x + side * CROSS * shift(r), s.y + row * H, s.z + side * FORWARD * apart(r)); });
      });
      const order = row <= C ? [0, 1, 2, 3, 4, 5] : [3, 4, 5, 0, 1, 2], points = [], colors = [];
      share(paths[order[2]], paths[order[3]]);
      for (const i of order) for (const p of paths[i]) { points.push(p); colors.push(COLOR[columns[i].back ? 'back' : 'front'][Math.abs(row) % 2]); }
      yarn(`whole/${row}`, points, colors, whole);
    }
    const needle = pointed(170, false, COLOR.needle);
    needle.position.set(74, LAST * H + TOP, 0);
    whole.add(needle);
  }
  function fade(thing, opacity) {
    thing.visible = opacity > 0;
    thing.traverse((m) => { if (m.material) { m.material.transparent = opacity < 1; m.material.opacity = opacity; } });
  }

  // the needles; `tip` is the position of the point: on the right for the left needle, on the left for the right one
  const steel = (color) => new THREE.MeshLambertMaterial({ color });
  function pointed(length, both, color) {
    const g = new THREE.Group(), cone = 20;
    const add = (geometry, x, turn) => { const m = new THREE.Mesh(geometry, steel(color)); m.rotation.z = turn; m.position.x = x; g.add(m); };
    const body = length - (both ? 2 : 1) * cone;
    add(new THREE.CylinderGeometry(NEEDLE, NEEDLE, body, 28), -cone - body / 2, -Math.PI / 2);
    add(new THREE.CylinderGeometry(0.7, NEEDLE, cone, 28), -cone / 2, -Math.PI / 2);
    if (both) add(new THREE.CylinderGeometry(0.7, NEEDLE, cone, 28), -length + cone / 2, Math.PI / 2);
    work.add(g);
    return g;
  }
  const SHORT = 74;
  const leftNeedle = pointed(170, false, COLOR.needle), rightNeedle = pointed(170, false, COLOR.needle), cable = pointed(SHORT, true, COLOR.cable);

  let placed = '';
  function pose({ slip, hold, front, back, again, whole: added }) {
    now.hold = smooth(hold) * (1 - smooth(part(back, 0.42, 0.5))); // the cable needle comes forward again to be knitted
    now.liftFront = smooth(part(front, 0, 0.08));
    now.brought = smooth(part(front, 0, 0.13)); // just before the first stitch
    now.liftBack = smooth(part(back, 0.42, 0.5));
    now.front = 3 * part(front, 0.08, 0.97);
    now.cross = smooth(part(back, 0, 0.4));
    now.back = 3 * part(back, 0.5, 0.98);

    // the right needle: it comes, knits three stitches, moves with them, knits the three others, and rises with the rows
    const knitting = back > 0.5 ? now.back : now.front, across = back > 0.5 ? CROSS * -1 : 0, group = columns.filter((c) => c.back === back > 0.5);
    now.right = null;
    if (front > 0) {
      const which = Math.min(2, Math.floor(knitting)), p = knitting - which, column = group.find((c) => c.turn === which), x = column.x + across;
      const from = which || back > 0.5 ? x + W - AHEAD : x + W - AHEAD + 150 * (1 - now.liftFront);
      now.right = gesture(x, p, from);
      now.restTip = from + (x - AHEAD - from) * smooth(part(p, 0, 0.18));
      if (back > 0 && back <= 0.5) { now.restTip += CROSS * now.cross; now.right.tip.x += CROSS * now.cross; }
    }
    // back to the left needle: it comes up to the tip of the right one, and pushes it back
    now.again = again;
    const start = -CROSS - AHEAD - 2;
    now.leftTip = again < 0.2 ? start - 110 * (1 - smooth(part(again, 0, 0.2))) : start + (74 - start) * smooth(part(again, 0.22, 1));
    if (again > 0) {
      const pushed = now.leftTip + 2 - now.right.tip.x;
      if (pushed > 0) { now.right.tip.x += pushed; now.restTip += pushed; } // the stitches stay where they are
    }
    const key = [again, now.brought, now.hold, now.front, now.cross, now.back, now.liftFront, now.liftBack].join();
    if (placed !== key) { knit(); placed = key; }

    // the left needle and the cable needle let their stitches go one by one
    const gone = (t) => [0, 1, 2].reduce((n, k) => n + dropped(clamp(t - k)), 0), high = C * H + TOP;
    const left = slip < 1 ? 74 - 74 * smooth(slip) : -W * gone(now.front) - 150 * smooth(part(back, 0, 0.3));
    leftNeedle.position.set(again > 0 ? now.leftTip : left, high + LIFT * now.liftFront, 0);
    // tip against tip with the left needle, then behind, then to the left with its stitches, and out
    cable.position.set((slip < 1 ? left : 0) + SHORT - CROSS * now.cross - W * gone(now.back) - 150 * smooth(part(back, 0.985, 1)), high + LIFT * now.liftBack, BEHIND * now.hold);
    rightNeedle.visible = !!now.right;
    if (now.right) {
      rightNeedle.position.copy(now.right.tip);
      rightNeedle.quaternion.setFromUnitVectors(V(1, 0, 0), now.right.way);
    }

    // the whole picture comes first, then what it replaces goes; the view moves back
    if (added > 0 && !whole.children.length) buildWhole();
    fade(whole, part(added, 0.05, 0.6));
    const left_ = 1 - part(added, 0.45, 1);
    fade(yarns.get(C), left_);
    fade(leftNeedle, left_);
    if (now.right) fade(rightNeedle, left_);
    const size = 1 - 0.4 * smooth(added);
    work.scale.setScalar(size);
    work.position.y = (-66 - LIFT * smooth(part(again, 0.2, 1))) * (1 - smooth(added)) - 58 * size * smooth(added); // the needle ends where it started
  }

  return { object, pose, now, view: { distance: 390, target: [0, 0, 0], fov: 26, ratio: 0.9, free: true } };
}
