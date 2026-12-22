// Card 74: flat-felled seam. Two pieces are sewn right sides together and opened out, seen from the
// inside: one allowance is trimmed, the other one has its edge turned under and is folded over it,
// two rows of stitching hold everything flat, and the seam is turned to show the outside.
//
// The seam runs along z, at x = 0, y = 0; the wrong sides face up. Each piece is a profile in the
// plane (x, y) extruded along z. A position s on it is 0 at the seam: the piece itself is s > 0,
// its allowance s < 0. Piece A, on the left, has the trimmed allowance; that of B covers it.
export const title = 'Flat-felled seam in 3D: one seam allowance is trimmed, the other is folded over it with its edge turned under and stitched flat; the outside shows two parallel rows of stitching.';

export const steps = [
  { caption: 'The inside of a sewn seam, with its two seam allowances.', state: { az: -34, el: 26, zoom: 1, trim: 0, turn: 0, lay: 0, sew: 0 } },
  { caption: 'Trim one of the allowances.', duration: 2200, state: { az: -34, el: 26, zoom: 1.05, trim: 1, turn: 0, lay: 0, sew: 0 } },
  { caption: 'Turn the edge of the other one under, and fold it over the trimmed one.', duration: 4200, state: { az: -28, el: 26, zoom: 1.1, trim: 1, turn: 1, lay: 1, sew: 0 } },
  { caption: 'Stitch the fold flat to the garment, with a second row near the seam.', duration: 4200, state: { az: -28, el: 30, zoom: 1.1, trim: 1, turn: 1, lay: 1, sew: 1 } },
  { caption: 'The outside: two parallel rows of stitching. The raw edges are enclosed.', duration: 2400, state: { az: -28, el: -36, zoom: 1.1, trim: 1, turn: 1, lay: 1, sew: 1 } },
];

const LENGTH = 82, HALF = 76, STITCHES = 15;
const BODY = 3, INNER = 3, OUTER = 7;            // lengths of the bends: of the pieces, of A's and B's allowances
const SHORT = 13, FOLD = 28.5, TIP = 4, WIDE = 40; // on the allowances: A trimmed, B's fold and its bend, full width
const COLOR = { right: '#8fc3f4', wrong: ['#e9ebee', '#d5dae2'], thread: '#f57c00', edge: '#585a5e', raw: '#162142' };
const clamp = (v) => Math.max(0, Math.min(1, v));

/** Follow bends [length, turn] from a vertical start, for a length l: {x, y, t}, t the direction (turning left). */
function along(bends, l) {
  let x = 0, y = 0, t = 0;
  for (const [length, turn] of bends) {
    const u = Math.min(l, length), k = turn / length;
    if (Math.abs(turn) < 1e-5) { x -= u * Math.sin(t); y += u * Math.cos(t); }
    else { x += (Math.cos(t + k * u) - Math.cos(t)) / k; y += (Math.sin(t + k * u) - Math.sin(t)) / k; t += k * u; }
    l -= u;
    if (l <= 0) break;
  }
  return { x, y, t };
}

export default function build({ THREE, text }) {
  const object = new THREE.Group(), cloth = new THREE.Group();
  object.add(cloth);
  const quarter = Math.PI / 2;
  const A = { side: -1, body: [[BODY, -quarter], [1000, 0]], allowance: [] };
  const B = { side: 1, body: [[BODY, quarter], [1000, 0]], allowance: [] };
  let lift = 0;

  /** The point at s, z on a piece, at a distance d from it on its wrong side (d < 0: right side). */
  function at(piece, s, z, d = 0) {
    const p = along(s >= 0 ? piece.body : piece.allowance, Math.abs(s));
    if (s >= 0) { p.x = -p.x; p.y = -p.y; }
    return [p.x + piece.side * (0.1 + d * Math.cos(p.t)), p.y + piece.side * d * Math.sin(p.t), z];
  }

  // everything lying on a piece is a grid of points [s, z, d], placed again when the pieces move
  const moving = [];
  function follow(piece, points, mesh, lifted = false) {
    const position = new THREE.BufferAttribute(new Float32Array(points.length * 3), 3);
    mesh.geometry.setAttribute('position', position);
    mesh.frustumCulled = false;
    moving.push(() => {
      points.forEach((p, i) => {
        const [x, y, z] = at(piece, ...p);
        position.setXYZ(i, x - (lifted ? lift / 2 : 0), y + (lifted ? lift : 0), z);
      });
      position.needsUpdate = true;
      if (mesh.isMesh) mesh.geometry.computeVertexNormals();
    });
    cloth.add(mesh);
    return mesh;
  }
  const line = (piece, points, lifted) => follow(piece, points,
    new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: COLOR.edge })), lifted);
  function strip(piece, points, material, lifted) {
    const index = [], geometry = new THREE.BufferGeometry();
    for (let i = 0; i + 3 < points.length; i += 2) index.push(i, i + 1, i + 3, i, i + 3, i + 2);
    geometry.setIndex(index);
    return follow(piece, points, new THREE.Mesh(geometry, material), lifted);
  }

  function fabric(piece, profile, lifted) {
    const points = profile.flatMap((s) => [[s, -HALF, 0], [s, HALF, 0]]);
    const [wrong, right] = piece === B ? [THREE.FrontSide, THREE.BackSide] : [THREE.BackSide, THREE.FrontSide];
    return [[COLOR.wrong[piece === B ? 1 : 0], wrong], [COLOR.right, right]].map(([color, side]) =>
      strip(piece, points, new THREE.MeshLambertMaterial({ color, side }), lifted));
  }
  /** The cut end of a piece, facing the reader, as a band. */
  const section = (piece, profile, thickness, color) => strip(piece,
    profile.flatMap((s) => [[s, HALF + 0.3, -thickness / 2], [s, HALF + 0.3, thickness / 2]]),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));

  const steps_ = (from, to, step) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
  const profileA = [-SHORT, ...steps_(-INNER - 1, BODY + 1, 0.5), LENGTH];
  const profileB = [-WIDE, ...steps_(-FOLD - TIP - 0.5, -FOLD + 0.5, 0.5), ...steps_(-OUTER - 0.5, BODY + 1, 0.5), LENGTH];
  for (const [piece, profile] of [[A, profileA], [B, profileB]]) {
    fabric(piece, profile);
    line(piece, [...profile.map((s) => [s, HALF]), ...[...profile].reverse().map((s) => [s, -HALF])]);
    section(piece, profile.filter((s) => s >= 0), 1.1, COLOR.edge);
    section(piece, profile.filter((s) => s <= 0), 1.5, COLOR.raw);
  }
  line(B, [[-WIDE, -HALF], [-WIDE, HALF]]);
  const cutEdge = line(A, [[-SHORT, -HALF], [-SHORT, HALF]]);
  const offcut = [...fabric(A, [-WIDE, -SHORT], true),
    line(A, [[-SHORT, HALF], [-WIDE, HALF], [-WIDE, -HALF], [-SHORT, -HALF]], true)];

  /** Text on a piece, centred at s, z, read along z; side: 0.8 on the wrong side, -0.8 on the right side. */
  function label(piece, str, s, side, up, { size = 15, weight = 600, dir = -1 } = {}) {
    const { texture, aspect } = text(str, { weight });
    const w = size * aspect / 2, h = size / 2, corner = (a, b) => [s + b * h * up, a * w * dir, side];
    const mesh = strip(piece, [corner(-1, -1), corner(1, -1), corner(-1, 1), corner(1, 1)],
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    mesh.geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2));
    return mesh;
  }
  const inside = [label(A, 'wrong side', 58, 0.8, -1, { dir: 1 }), label(B, 'wrong side', 46, 0.8, 1, { dir: 1 })];
  const allowance = label(A, 'seam allowances', -27, 0.8, -1, { size: 13, weight: 400, dir: 1 });
  label(A, 'right side', 56, -0.8, 1, { dir: 1 });
  label(B, 'right side', 50, -0.8, -1, { dir: 1 });

  /** A row of stitches at s on a piece. */
  const pitch = 2 * HALF / STITCHES;
  const row = (piece, s, d) => Array.from({ length: STITCHES }, (_, k) => {
    const z = HALF - k * pitch;
    return strip(piece, [[s - 1.2, z - 2, d], [s - 1.2, z - pitch + 2, d], [s + 1.2, z - 2, d], [s + 1.2, z - pitch + 2, d]],
      new THREE.MeshBasicMaterial({ color: COLOR.thread, side: THREE.DoubleSide }));
  });
  row(A, 0, 0.7); // the seam itself
  // the two rows, on B's allowance inside and on A outside, at the same x
  const rows = [[-25, 23.5], [-8.5, 7]].map(([b, a]) => [row(B, b, 0.7), row(A, a, -0.7)]);

  const needle = new THREE.Mesh(new THREE.ConeGeometry(2.2, 42, 16), new THREE.MeshLambertMaterial({ color: COLOR.edge }));
  needle.rotation.x = Math.PI; // its point down
  cloth.add(needle);

  let placed = '';
  function pose({ zoom, trim, turn, lay, sew }, { moving: inMotion }) {
    // the edge is turned under first, then the allowances are laid flat
    const under = clamp(turn / 0.4), flat = clamp((lay - 0.45) / 0.55);
    A.allowance = [[INNER, flat * quarter], [1000, 0]];
    B.allowance = [[OUTER, flat * quarter], [FOLD - OUTER, 0], [TIP, under * Math.PI], [1000, 0]];
    lift = trim * 30;
    cloth.scale.setScalar(zoom);
    const key = [trim, under, flat].join();
    if (placed !== key) { moving.forEach((place) => place()); placed = key; }
    offcut.forEach((m) => { m.visible = trim < 0.98; });
    cutEdge.visible = trim > 0;
    allowance.visible = trim === 0;
    inside[1].visible = flat > 0.5; // hidden by the allowances before
    rows.forEach((pair, r) => pair.forEach((stitches) => stitches.forEach((m, k) => {
      m.visible = (sew * 2 - r) * STITCHES >= k + 0.5;
    })));
    needle.visible = inMotion && sew > 0.01 && sew < 0.99;
    if (needle.visible) {
      const r = sew < 0.5 ? 0 : 1, [x, y] = at(B, [-25, -8.5][r], 0);
      needle.position.set(x, y + 21, HALF - (sew * 2 - r) * 2 * HALF);
    }
  }

  return { object, pose, view: { distance: 470, target: [0, 8, 0], fov: 26, ratio: 0.8 } };
}
