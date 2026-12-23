// Card 76: clipping and notching the allowance of a curved seam. Two pieces lie flat, wrong side up,
// one with a concave edge (behind), one with a convex edge (in front). Their allowances are turned over
// without cuts, laid flat again and cut, then turned over once more.
//
// Each edge is an arc of radius R, the seam line; a point of the allowance is at an angle a on the
// arc and at a distance q from the seam line. Turning the allowance by an angle f takes this point to
// another radius, where the arc is longer (concave) or shorter (convex) than the fabric it is made
// of. Between two cuts the fabric keeps its width: the slits open and the notches close by themselves.
export const title = 'Curved seam allowances in 3D: turned over without cuts, the allowance of a concave curve is too short and that of a convex curve ripples; with slits that open and wedges that close, both lie flat.';

export const steps = [
  { caption: 'Two curved edges, wrong side up. The allowance, beyond the stitching, must be turned over.', state: { az: 0, el: 46, trial: 0, cut: 0, turn: 0 } },
  { caption: 'Turned over without cuts: one is too short and stands up, the other ripples.', duration: 3200, state: { az: 0, el: 46, trial: 1, cut: 0, turn: 0 } },
  { caption: 'Flat again. Concave: clip slits. Convex: cut out wedges. Stop before the stitching.', duration: 4600, state: { az: 0, el: 46, trial: 1, cut: 1, turn: 0 } },
  { caption: 'Turned over again: the slits spread open, the wedges close. Both lie flat.', duration: 3600, state: { az: 0, el: 46, trial: 1, cut: 1, turn: 1 } },
];

const SPAN = 66 * Math.PI / 180, WIDE = 20, KEEP = 3.5; // half of each arc; the allowance; what the cuts leave along the seam
const COLOR = { right: '#8fc3f4', wrong: '#e3e6eb', allowance: '#cfd6e0', thread: '#f57c00', edge: '#585a5e', cut: '#162142' };
const clamp = (v) => Math.max(0, Math.min(1, v));
const part = (v, from, to) => clamp((v - from) / (to - from));

export default function build({ THREE, text }) {
  const object = new THREE.Group();
  // way: how the allowance goes from the seam line: towards the centre of the arc (-1) or away from it (1)
  const concave = { way: -1, R: 48, far: () => 82, x: 0, z: -84, facing: 1, tabs: 8, fold: 0 };
  const convex = { way: 1, R: 52, far: (a) => 12 / Math.cos(a), x: 0, z: 88, facing: -1, tabs: 8, fold: 0 };

  const polar = (e, a, r, y) => [e.x + r * Math.sin(a), y, e.z + e.facing * r * Math.cos(a)];
  /** The radius and height of a point of the allowance, at q from the seam line. */
  const turned = (e, q) => [e.R + e.way * q * Math.cos(e.fold), q * Math.sin(e.fold) + 0.7 * (1 - Math.cos(e.fold))];

  /** A point of the uncut allowance: when it is longer than its place, the surplus goes into ripples. */
  function whole(e, a, q) {
    const [r, y] = turned(e, q), surplus = (e.R + e.way * q) / r - 1, waves = 6;
    const height = surplus > 0 ? Math.min(9, 2 * Math.sqrt(surplus) * r * SPAN / (Math.PI * waves)) : 0;
    return polar(e, a, r, y + height * (1 - Math.cos(Math.PI * waves * (a / SPAN + 1))) / 2);
  }
  /** A point of a tab between two cuts, at an angle d from its middle: beyond the seam it keeps its width. */
  function tab(e, middle, d, q) {
    const [r, y] = turned(e, q), p = Math.max(0, q - KEEP);
    return polar(e, middle + d * (e.R + e.way * p) / (e.R + e.way * p * Math.cos(e.fold)), r, y);
  }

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
  const line = (points, color = COLOR.edge) => follow(points, new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color })));

  /** A sheet place(u, v), u and v from 0 to 1, in two colours: the wrong side is up when u x v points up. */
  function sheet(nu, nv, place, wrong) {
    const points = [], index = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) points.push(() => place(i / nu, j / nv));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; index.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); }
    return [[wrong, THREE.FrontSide], [COLOR.right, THREE.BackSide]].map(([color, side]) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setIndex(index);
      return follow(points, new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color, side })));
    });
  }
  const samples = (n, place) => Array.from({ length: n + 1 }, (_, i) => () => place(i / n));

  for (const e of [concave, convex]) {
    // the piece itself, from its far side to the seam line
    const piece = (u, v) => {
      const a = (2 * u - 1) * SPAN, far = e.far(a);
      return polar(e, a, far + (e.R - far) * v, 0);
    };
    sheet(48, 1, piece, COLOR.wrong);
    line([...samples(48, (u) => piece(u, 0)), () => piece(1, 1)]);
    line([() => piece(0, 0), () => piece(0, 1)]);

    const uncut = (u, v) => whole(e, (2 * u - 1) * SPAN, v * WIDE);
    e.whole = [...sheet(120, 8, uncut, COLOR.allowance),
      line([...samples(8, (v) => uncut(0, v)), ...samples(120, (u) => uncut(u, 1)), ...samples(8, (v) => uncut(1, 1 - v))])];

    // the tabs; those of the convex edge are narrower at the end, so that they meet once turned
    const half = SPAN / e.tabs;
    const reach = (q) => {
      const p = Math.max(0, q - KEEP);
      return e.way < 0 ? half : half * (e.R - p) / (e.R + p) * (p > 0 ? 0.985 : 1);
    };
    e.cut = []; e.slits = []; e.wedges = [];
    const rows = [0, KEEP, KEEP + 0.01, 8, 12, 16, WIDE], at = (v) => rows[Math.round(v * (rows.length - 1))];
    for (let k = 0; k < e.tabs; k++) {
      const middle = -SPAN + (2 * k + 1) * half;
      const place = (u, v) => tab(e, middle, (2 * u - 1) * reach(at(v)), at(v));
      e.cut.push(...sheet(8, rows.length - 1, place, COLOR.allowance));
      const side = (u) => samples(4, (v) => tab(e, middle, u * reach(KEEP + 0.01 + v * (WIDE - KEEP)), KEEP + 0.01 + v * (WIDE - KEEP)));
      e.cut.push(line([...side(-1), ...samples(8, (u) => place(u, 1)), ...side(1).reverse()]));
      if (k === 0) continue;
      const border = -SPAN + 2 * k * half;
      if (e.way < 0) { // a slit, drawn as the scissors go
        e.slits.push(line([() => { const [r, y] = turned(e, WIDE); return polar(e, border, r, y + 0.6); },
          () => { const [r, y] = turned(e, WIDE - (WIDE - KEEP) * e.snip); return polar(e, border, r, y + 0.6); }], COLOR.cut));
      } else { // a wedge, which goes up and fades
        const wedge = (u, v) => {
          const q = KEEP + 0.01 + v * (WIDE - KEEP), gap = half - reach(q);
          const [x, y, z] = polar(e, border + (2 * u - 1) * gap, e.R + q, 0.05);
          return [x, y + 26 * e.snip, z];
        };
        e.wedges.push(...sheet(2, 4, wedge, COLOR.allowance),
          line([() => wedge(0.5, 0), () => wedge(0, 1), () => wedge(1, 1), () => wedge(0.5, 0)], COLOR.cut));
      }
    }

    // the stitching, along the seam line
    const stitches = 15, step = 2 * SPAN / stitches;
    for (let k = 0; k < stitches; k++) {
      const from = -SPAN + (k + 0.18) * step, to = -SPAN + (k + 0.82) * step;
      const band = (u, v) => polar(e, from + (to - from) * u, e.R - e.way * (0.6 + 1.5 * v), 0.8);
      follow([() => band(0, 0), () => band(1, 0), () => band(0, 1), () => band(1, 1)], (() => {
        const geometry = new THREE.BufferGeometry();
        geometry.setIndex([0, 1, 3, 0, 3, 2]);
        return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: COLOR.thread, side: THREE.DoubleSide }));
      })());
    }
  }

  /** Text lying on a piece, upright for the reader. */
  function label(str, x, z, size = 13, weight = 600) {
    const { texture, aspect } = text(str, { weight });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size * aspect, size), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.6, z);
    object.add(mesh);
  }
  label('concave', concave.x, concave.z + 72, 9);
  label('convex', convex.x, convex.z - 21, 9);

  let placed = '';
  function pose({ trial, cut, turn }) {
    // laid flat again first, then cut
    const back = part(cut, 0, 0.35), snip = part(cut, 0.42, 1), isCut = snip > 0;
    const tried = trial * (1 - back);
    // without cuts, the concave allowance cannot reach the piece: it stays up
    concave.fold = Math.max(tried * 78, turn * 178) * Math.PI / 180;
    convex.fold = Math.max(tried * 172, turn * 178) * Math.PI / 180;
    for (const e of [concave, convex]) {
      e.snip = snip;
      e.whole.forEach((m) => { m.visible = !isCut; });
      e.cut.forEach((m) => { m.visible = isCut && !(m.isLine && e === concave && snip < 1); });
      e.slits.forEach((m) => { m.visible = isCut && turn < 0.02; });
      e.wedges.forEach((m) => { m.visible = isCut && snip < 1; m.material.transparent = true; m.material.opacity = 1 - part(snip, 0.5, 1); });
    }
    const key = [concave.fold, convex.fold, snip].join();
    if (placed !== key) { moving.forEach((place) => place()); placed = key; }
  }

  return { object, pose, view: { distance: 345, target: [0, 2, 4], fov: 26, ratio: 0.85, free: true } };
}
