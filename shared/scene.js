// 3D scenes of the cards (three_scenes.md): scenes/<card id>.js, at most one per card, shown under
// the explanation in place of an SVG illustration. This module holds the rules their files follow,
// shared by FlashcardsTree.check() and the site export. Node-only (reads files); the player that
// runs them in the browser is shared/scene-view.js.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

export const SCENE_FILE_RE = /^([1-9]\d*)\.js$/;

// Phones keep old browsers: newer syntax is rewritten for these (a syntax error in the bundle would
// stop every scene), and methods they lack are added. WebGL 2, which three.js needs, starts there too.
const BROWSERS = ['es2020', 'safari14', 'chrome80', 'firefox78'];
const POLYFILLS = `for (const C of [Array, String, Object.getPrototypeOf(Int8Array)]) if (!C.prototype.at) Object.defineProperty(C.prototype, 'at', {
  value(i) { i = Math.trunc(i) || 0; return this[i < 0 ? i + this.length : i]; }, writable: true, configurable: true });`;

let three = null;
/** three.js as one minified ES module (about 0.7 MB), built once per process from node_modules. */
export function threeBundle() {
  three ??= buildSync({
    stdin: { contents: "export * from 'three';", resolveDir: path.dirname(fileURLToPath(import.meta.url)) },
    bundle: true, minify: true, format: 'esm', target: BROWSERS, banner: { js: POLYFILLS }, legalComments: 'inline', write: false,
  }).outputFiles[0].text;
  return three;
}

/** Card ids that have a scene in `dir` (empty if the folder does not exist). */
export function sceneIds(dir) {
  if (!dir || !fs.existsSync(dir)) return new Set();
  return new Set(fs.readdirSync(dir).map((f) => SCENE_FILE_RE.exec(f)).filter(Boolean).map((m) => Number(m[1])));
}

export const sceneFile = (dir, id) => path.join(dir, `${id}.js`);

/** The scene's title (its alternative text): `export const title = '...'`, or ''. */
export function sceneTitle(source) {
  const m = /^export const title = (?:'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)");/m.exec(source);
  return m ? (m[1] ?? m[2]).replace(/\\(.)/g, '$1').trim() : '';
}

/** Problems of a scene file ([] = fine): it gets everything it uses from the player. */
export function sceneProblems(source) {
  const problems = [];
  if (!sceneTitle(source)) problems.push("needs export const title = '...'; on one line (the alternative text)");
  if (!/^export const steps = \[/m.test(source)) problems.push('needs export const steps = [...]');
  if (!/^export default function\b/m.test(source)) problems.push('needs export default function');
  if (/^\s*import\b|\bimport\s*\(|^export\s*[*{].*\bfrom\b/m.test(source)) problems.push('no imports: the player passes THREE and the helpers');
  if (/\b(fetch|XMLHttpRequest|WebSocket|eval|localStorage)\b|https?:\/\//.test(source)) problems.push('no network access, storage or eval');
  return problems;
}
