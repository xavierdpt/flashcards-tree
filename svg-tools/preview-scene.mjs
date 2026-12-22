#!/usr/bin/env node
// Render every step of a 3D scene to one PNG, to look at it before committing (three_scenes.md):
//
//   bin/node svg-tools/preview-scene.mjs <card id> [--width 330]
//
// Writes work/svg-preview/<id>-scene.png. Runs the real player (shared/scene-view.js) in headless
// Chromium (CHROMIUM=<path> to choose the browser), with WebGL in software.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sceneProblems, threeBundle } from '../shared/scene.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const [id, ...rest] = process.argv.slice(2);
if (!/^[1-9]\d*$/.test(id ?? '')) { console.error('usage: bin/node svg-tools/preview-scene.mjs <card id> [--width 330]'); process.exit(1); }
const width = Number(rest[rest.indexOf('--width') + 1]) || 330;
const source = fs.readFileSync(path.join(ROOT, 'scenes', `${id}.js`), 'utf8');
const problems = sceneProblems(source);
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
const { steps } = await import(path.join(ROOT, 'scenes', `${id}.js`));

const columns = Math.min(3, steps.length), rows = Math.ceil(steps.length / columns), height = Math.round(width * 0.8 + 140);
const page = `<!doctype html><meta charset="utf-8"><style>${fs.readFileSync(path.join(ROOT, 'server/site/style.css'), 'utf8')}
body { margin: 0; padding: 0; max-width: none; display: grid; grid-template-columns: repeat(${columns}, ${width}px); gap: 8px; background: #888 }
.card-scene { background: #fff; width: ${width}px; margin: 0 }</style><body><script type="module">
import { mountScene } from '/scene-view.js';
for (let step = 0; step < ${steps.length}; step++) {
  const box = document.createElement('div');
  box.className = 'card-scene';
  document.body.append(box);
  mountScene(box, { src: '/scene.js', three: '/three.js', step });
}
// the page is loaded, and photographed, once every scene is drawn or has failed
const timer = setInterval(() => {
  if ([...document.querySelectorAll('.scene')].some((e) => !e.querySelector('canvas') && /Loading/.test(e.textContent))) return;
  clearInterval(timer);
  setTimeout(() => fetch('/drawn'), 500);
}, 100);
</script><img src="/hold" alt="" style="position: absolute">`;
const files = {
  '/': ['text/html', page], '/scene.js': ['text/javascript', source], '/three.js': ['text/javascript', threeBundle()],
  '/scene-view.js': ['text/javascript', fs.readFileSync(path.join(ROOT, 'shared/scene-view.js'), 'utf8')],
};
let held = null;
const server = http.createServer((req, res) => {
  if (req.url === '/hold') { held = res; return; }
  if (req.url === '/drawn') { held?.writeHead(204).end(); res.writeHead(204).end(); return; }
  const f = files[req.url];
  if (!f) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': f[0] }).end(f[1]);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const out = path.join(ROOT, 'work', 'svg-preview', `${id}-scene.png`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.rmSync(out, { force: true });
// asynchronous: the server above must answer while the browser runs
const errors = await new Promise((done) => execFile(process.env.CHROMIUM || 'chromium', [...(process.env.CHROMIUM_FLAGS || '').split(' ').filter(Boolean), '--headless', '--hide-scrollbars', '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader', '--enable-logging=stderr', `--window-size=${columns * (width + 8) - 8},${rows * (height + 8)}`,
  `--screenshot=${out}`, `http://127.0.0.1:${server.address().port}/`], { timeout: 90000 }, (err, stdout, stderr) => done(`${err && !fs.existsSync(out) ? err.message : ''}\n${stderr}`)));
server.close();
for (const l of errors.split('\n')) if (/CONSOLE.*(error|TypeError|THREE)/i.test(l)) console.error(l);
if (!fs.existsSync(out)) { console.error(errors); process.exit(1); }
console.log(out);
