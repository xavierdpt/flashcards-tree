#!/usr/bin/env node
// Build card images (svg_images.md): run the generator of each image, check the SVG it prints on
// stdout, and write it to svg/<key>.svg (only when it changed). An image key is the card id for
// the explanation's illustration, <id>-q for the question's image and <id>-a for the answer's.
//
//   node svg-tools/build.mjs <key> [<key> ...]   build these images (e.g. 12, 12-a)
//   node svg-tools/build.mjs --all               build every image that has a generator
//   node svg-tools/build.mjs --docker <key>      run the generator in its Docker image
//
// Generators: svg-tools/node/generators/<key>.mjs, svg-tools/python/generators/<key>.py,
// svg-tools/shell/generators/<key>.sh, svg-tools/lilypond/generators/<key>.ly (exactly one per
// image). They run with their ecosystem folder as the working directory, and the environment
// variables CARD_ID, IMAGE_SLOT (explanation, question or answer) and SVG_TOOLS (this folder).
// A LilyPond generator is engraved by svg-tools/lilypond/render.mjs.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlashcardsTree } from '../server/db.js';
import { generatorFiles, IMAGE_KEY_RE, imageTitle, imageViewBox, parseImageKey, svgProblems } from '../shared/svg-image.js';

const TOOLS = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(TOOLS);
const IMAGES = path.join(ROOT, 'svg');
const PYTHON = path.join(TOOLS, 'python', '.venv', 'bin', 'python');

function hostCommand(kind, file) {
  if (kind === 'node') return [process.execPath, [file]];
  if (kind === 'lilypond') return [process.execPath, [path.join(TOOLS, 'lilypond', 'render.mjs'), file]];
  if (kind === 'python') {
    if (!fs.existsSync(PYTHON)) throw new Error('no Python environment: run svg-tools/python/setup.sh first');
    return [PYTHON, [file]];
  }
  return ['bash', [file]];
}

function dockerCommand(kind, file) {
  if (kind === 'shell') throw new Error('shell generators run on the host (they may call docker themselves)');
  if (kind === 'lilypond') throw new Error('LilyPond generators run on the host (LilyPond is installed there)');
  const image = `flashcards-svg-${kind}`;
  const exists = spawnSync('docker', ['image', 'inspect', image], { stdio: 'ignore' }).status === 0;
  if (!exists) {
    console.error(`building the Docker image ${image} ...`);
    execFileSync('docker', ['build', '-q', '-t', image, '-f', path.join(TOOLS, 'docker', `${kind}.Dockerfile`), TOOLS],
      { stdio: ['ignore', 'ignore', 'inherit'] });
  }
  const inRepo = (p) => path.posix.join('/work', path.relative(ROOT, p).split(path.sep).join('/'));
  // the repository is mounted read-only; the image's own dependencies shadow the host's
  const deps = kind === 'node' ? ['-v', '/work/svg-tools/node/node_modules'] : [];
  const run = kind === 'node' ? ['node', inRepo(file)] : ['python', inRepo(file)];
  return ['docker', ['run', '--rm', '-v', `${ROOT}:/work:ro`, ...deps, '-w', inRepo(path.join(TOOLS, kind)),
    '-e', `CARD_ID=${parseImageKey(path.basename(file, path.extname(file))).id}`,
    '-e', `IMAGE_SLOT=${parseImageKey(path.basename(file, path.extname(file))).slot}`,
    '-e', 'SVG_TOOLS=/work/svg-tools', image, ...run]];
}

function build(fc, key, generators, { docker }) {
  const { id, slot } = parseImageKey(key);
  const files = generators.get(key);
  if (!files) throw new Error(`image ${key}: no generator in svg-tools/{node,python,shell,lilypond}/generators/${key}.*`);
  if (files.length > 1) throw new Error(`image ${key}: several generators: ${files.join(', ')}`);
  const file = files[0];
  const kind = path.basename(path.dirname(path.dirname(file)));
  const card = fc.db.prepare('SELECT id FROM cards WHERE id = ?').get(id);
  if (!card) throw new Error(`card ${id} does not exist`);
  if (slot === 'explanation' && fc.db.prepare('SELECT 1 FROM card_no_image WHERE card_id = ?').get(id)) {
    throw new Error(`card ${id} is marked "no image": unmark it first (unmark_no_image)`);
  }
  const [cmd, args] = docker ? dockerCommand(kind, file) : hostCommand(kind, file);
  const res = spawnSync(cmd, args, {
    cwd: path.join(TOOLS, kind), encoding: 'utf8', maxBuffer: 256 * 1024 * 1024,
    env: { ...process.env, CARD_ID: String(id), IMAGE_SLOT: slot, SVG_TOOLS: TOOLS },
  });
  if (res.error) throw new Error(`image ${key}: ${res.error.message}`);
  if (res.stderr) process.stderr.write(res.stderr);
  if (res.status !== 0) throw new Error(`image ${key}: the generator exited with status ${res.status}`);
  const svg = `${res.stdout.trim()}\n`;
  const problems = svgProblems(svg, slot);
  if (problems.length) throw new Error(`image ${key}: the SVG is refused, nothing written:\n  - ${problems.join('\n  - ')}`);
  fs.mkdirSync(IMAGES, { recursive: true });
  const out = path.join(IMAGES, `${key}.svg`);
  const changed = !fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== svg;
  if (changed) fs.writeFileSync(out, svg);
  const vb = imageViewBox(svg);
  return {
    card: id, slot, file: path.relative(ROOT, out), generator: path.relative(ROOT, file), changed,
    bytes: Buffer.byteLength(svg), viewBox: `${vb.width} x ${vb.height}`, title: imageTitle(svg),
  };
}

const argv = process.argv.slice(2);
const docker = argv.includes('--docker');
const all = argv.includes('--all');
const keys = argv.filter((a) => !a.startsWith('--'));
if ((!all && !keys.length) || keys.some((k) => !IMAGE_KEY_RE.test(k))) {
  console.error('usage: node svg-tools/build.mjs [--docker] (<card id>[-q|-a] ... | --all)');
  process.exit(2);
}
const fc = new FlashcardsTree();
const generators = generatorFiles(TOOLS);
const byKey = (a, b) => parseImageKey(a).id - parseImageKey(b).id || a.localeCompare(b);
let failed = 0;
try {
  for (const key of all ? [...generators.keys()].sort(byKey) : keys) {
    try {
      console.log(JSON.stringify(build(fc, key, generators, { docker })));
    } catch (e) {
      failed += 1;
      console.error(e.message);
    }
  }
} finally {
  fc.close();
}
process.exitCode = failed ? 1 : 0;
