// Card 78: understitching. One piece of fabric, a garment and its facing joined by a seam: the
// understitching is sewn on the facing, the piece is turned to show the wrong sides, the facing is
// folded to the inside, and the piece is turned back to the outside.
//
// The piece is a profile extruded along x. A position s on the profile is 0 at the fold: the
// garment hangs below (s < 0); above, a sliver of garment takes the bend, then come the seam and
// the facing. Its right side faces +z, the outside. The seam allowances are layers at a distance d
// behind the facing, on the wrong side.
export const title = 'Understitching in 3D: the facing is stitched close to the seam, through the seam allowances; once it is folded to the inside, neither the facing nor the stitching shows from the outside.';

export const steps = [
  { caption: 'The facing is sewn to the garment and opened out. You see the two right sides.', state: { az: 28, el: 16, fold: 0, sewn: 0 } },
  { caption: 'Understitching: stitch on the facing, close to the seam.', duration: 2600, state: { az: 28, el: 16, fold: 0, sewn: 1 } },
  { caption: 'The two wrong sides: the stitching also holds the seam allowances.', state: { az: 152, el: 16, fold: 0, sewn: 1 } },
  { caption: 'Fold the facing to the inside, wrong side against wrong side.', duration: 2200, state: { az: 152, el: 16, fold: 1, sewn: 1 } },
  { caption: 'Turned back, the outside: the facing and its stitching do not show.', state: { az: 28, el: 16, fold: 1, sewn: 1 } },
];

const HALF = 110, HEM = -122, BEND = 14, SEAM = 16, FACING = 66, ALLOWANCE = 30, STITCHES = 17;
const COLOR = { garment: ['#8fc3f4', '#dcecfb'], facing: ['#b3bac5', '#eceef2'], thread: '#f57c00', line: '#162142', edge: '#585a5e' };

export default function build({ THREE, text }) {
  const object = new THREE.Group();
  let theta = 0; // the fold, from 0 (opened out) to about 180 degrees

  // the point at x, s, at a distance d behind the fabric
  function at(x, s, d = 0) {
    const f = s <= 0 ? 0 : theta * Math.min(1, s / BEND);
    let y = s, z = 0;
    if (s > 0 && theta > 1e-4) {
      const k = theta / BEND, u = Math.min(s, BEND), v = Math.max(0, s - BEND);
      y = Math.sin(k * u) / k + v * Math.cos(f);
      z = -(1 - Math.cos(k * u)) / k - v * Math.sin(f);
    }
    return [x, y - d * Math.sin(f), z - d * Math.cos(f)];
  }

  // everything lying on the fabric is a grid of points [x, s, d], placed again when the fold changes
  const moving = [];
  function follow(points, mesh) {
    const position = new THREE.BufferAttribute(new Float32Array(points.length * 3), 3);
    mesh.geometry.setAttribute('position', position);
    mesh.frustumCulled = false;
    moving.push(() => {
      points.forEach((p, i) => position.setXYZ(i, ...at(...p)));
      position.needsUpdate = true;
      if (mesh.isMesh) mesh.geometry.computeVertexNormals();
    });
    object.add(mesh);
    return mesh;
  }

  /** A panel of fabric from s0 to s1, its right side and its wrong side in two colours. */
  function panel(s0, s1, d, [right, wrong], rows = 1) {
    const points = [], index = [];
    for (let r = 0; r <= rows; r++) for (const x of [-HALF, HALF]) points.push([x, s0 + (s1 - s0) * r / rows, d]);
    for (let r = 0; r < rows; r++) { const i = 2 * r; index.push(i, i + 1, i + 3, i, i + 3, i + 2); }
    for (const [color, side] of [[right, THREE.FrontSide], [wrong, THREE.BackSide]]) {
      const geometry = new THREE.BufferGeometry();
      geometry.setIndex(index);
      follow(points, new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color, side })));
    }
  }

  const outline = (points) => follow(points, new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: COLOR.edge })));

  /** A flat ribbon along x, seen from both sides: seam line and stitches. */
  function ribbon(x0, x1, s, width, d, color) {
    const h = width / 2, geometry = new THREE.BufferGeometry();
    geometry.setIndex([0, 1, 3, 0, 3, 2]);
    return follow([[x0, s - h, d], [x1, s - h, d], [x0, s + h, d], [x1, s + h, d]],
      new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })));
  }

  /** Text on the right side or the wrong side; flip: upside down on the fabric, upright once folded. */
  function label(str, s, { wrong = false, flip = false, d = 0, size = 19, weight = 600 } = {}) {
    const { texture, aspect } = text(str, { weight });
    const w = size * aspect / 2, h = size / 2, off = wrong ? d + 0.6 : d - 0.6;
    const dir = (wrong ? -1 : 1) * (flip ? -1 : 1), up = flip ? -1 : 1;
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex([0, 1, 3, 0, 3, 2]);
    geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2));
    return follow([[-w * dir, s - h * up, off], [w * dir, s - h * up, off], [-w * dir, s + h * up, off], [w * dir, s + h * up, off]],
      new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false })));
  }

  const end = SEAM + FACING;
  panel(HEM, 0, 0, COLOR.garment);
  panel(0, SEAM, 0, COLOR.garment, 12);
  panel(SEAM, end, 0, COLOR.facing);
  panel(SEAM, SEAM + ALLOWANCE - 4, 2, COLOR.facing);
  panel(SEAM, SEAM + ALLOWANCE, 4, COLOR.garment);
  outline([[-HALF, 0], [-HALF, HEM], [HALF, HEM], [HALF, 0]]);
  outline([[-HALF, SEAM], [-HALF, end], [HALF, end], [HALF, SEAM]]);
  outline([[-HALF, SEAM, 4], [-HALF, SEAM + ALLOWANCE, 4], [HALF, SEAM + ALLOWANCE, 4], [HALF, SEAM, 4]]);
  ribbon(-HALF, HALF, SEAM, 1.8, -0.5, COLOR.line);
  ribbon(-HALF, HALF, SEAM, 1.8, 4.5, COLOR.line);

  // the understitching, on the facing and on the allowances behind it
  const pitch = 2 * HALF / STITCHES;
  const stitches = Array.from({ length: STITCHES }, (_, k) => [-0.7, 4.7].map((d) =>
    ribbon(-HALF + k * pitch + 2.5, -HALF + (k + 1) * pitch - 2.5, SEAM + 7, 3, d, COLOR.thread)));

  label('garment, right side', -90);
  label('garment, wrong side', -98, { wrong: true });
  const opened = [label('facing, right side', SEAM + 46), label('facing, wrong side', SEAM + 48, { wrong: true })];
  const folded = label('facing, right side', SEAM + 38, { flip: true });
  label('seam allowances', SEAM + 19, { wrong: true, d: 4, size: 16, weight: 400 });

  const needle = new THREE.Mesh(new THREE.ConeGeometry(2.4, 44, 16), new THREE.MeshLambertMaterial({ color: COLOR.edge }));
  needle.rotation.x = -Math.PI / 2 - 0.5; // its point on the fabric, its eye towards the reader
  object.add(needle);

  let placed = null;
  function pose({ fold, sewn }, { moving: inMotion }) {
    theta = fold * 178 * Math.PI / 180;
    if (placed !== theta) { moving.forEach((place) => place()); placed = theta; }
    stitches.forEach((pair, k) => pair.forEach((m) => { m.visible = sewn * STITCHES >= k + 0.5; }));
    opened.forEach((m) => { m.visible = fold < 0.5; });
    folded.visible = fold >= 0.5;
    needle.visible = inMotion && sewn > 0.01 && sewn < 0.99;
    const tip = new THREE.Vector3(0, 22, 0).applyEuler(needle.rotation);
    needle.position.set(...at(-HALF + sewn * 2 * HALF, SEAM + 7, -1)).sub(tip);
  }

  return { object, pose, view: { distance: 560, target: [0, -20, 0], fov: 26, ratio: 0.8 } };
}
