#!/usr/bin/env node
// Build card illustrations (svg_images.md): run the generator of each card, check the SVG it
// prints on stdout, and write it to svg/<card id>.svg (only when it changed).
//
//   node svg-tools/build.mjs <card id> [<card id> ...]   build these cards
//   node svg-tools/build.mjs --all                       build every card that has a generator
//   node svg-tools/build.mjs --docker <card id>          run the generator in its Docker image
//
// Generators: svg-tools/node/generators/<id>.mjs, svg-tools/python/generators/<id>.py,
// svg-tools/shell/generators/<id>.sh (exactly one per card). They run with their ecosystem folder
// as the working directory, and the environment variables CARD_ID and SVG_TOOLS (this folder).
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlashcardsTree } from '../server/db.js';
import { generatorFiles, imageTitle, imageViewBox, svgProblems } from '../shared/svg-image.js';

const TOOLS = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(TOOLS);
const IMAGES = path.join(ROOT, 'svg');
const PYTHON = path.join(TOOLS, 'python', '.venv', 'bin', 'python');

function hostCommand(kind, file) {
  if (kind === 'node') return [process.execPath, [file]];
  if (kind === 'python') {
    if (!fs.existsSync(PYTHON)) throw new Error('no Python environment: run svg-tools/python/setup.sh first');
    return [PYTHON, [file]];
  }
  return ['bash', [file]];
}

function dockerCommand(kind, file) {
  if (kind === 'shell') throw new Error('shell generators run on the host (they may call docker themselves)');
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
    '-e', `CARD_ID=${path.basename(file, path.extname(file))}`, '-e', 'SVG_TOOLS=/work/svg-tools', image, ...run]];
}

function build(fc, id, generators, { docker }) {
  const files = generators.get(id);
  if (!files) throw new Error(`card ${id}: no generator in svg-tools/{node,python,shell}/generators/${id}.*`);
  if (files.length > 1) throw new Error(`card ${id}: several generators: ${files.join(', ')}`);
  const file = files[0];
  const kind = path.basename(path.dirname(path.dirname(file)));
  const card = fc.db.prepare('SELECT id FROM cards WHERE id = ?').get(id);
  if (!card) throw new Error(`card ${id} does not exist`);
  if (fc.db.prepare('SELECT 1 FROM card_no_image WHERE card_id = ?').get(id)) {
    throw new Error(`card ${id} is marked "no image": unmark it first (unmark_no_image)`);
  }
  const [cmd, args] = docker ? dockerCommand(kind, file) : hostCommand(kind, file);
  const res = spawnSync(cmd, args, {
    cwd: path.join(TOOLS, kind), encoding: 'utf8', maxBuffer: 256 * 1024 * 1024,
    env: { ...process.env, CARD_ID: String(id), SVG_TOOLS: TOOLS },
  });
  if (res.error) throw new Error(`card ${id}: ${res.error.message}`);
  if (res.stderr) process.stderr.write(res.stderr);
  if (res.status !== 0) throw new Error(`card ${id}: the generator exited with status ${res.status}`);
  const svg = `${res.stdout.trim()}\n`;
  const problems = svgProblems(svg);
  if (problems.length) throw new Error(`card ${id}: the SVG is refused, nothing written:\n  - ${problems.join('\n  - ')}`);
  fs.mkdirSync(IMAGES, { recursive: true });
  const out = path.join(IMAGES, `${id}.svg`);
  const changed = !fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== svg;
  if (changed) fs.writeFileSync(out, svg);
  const vb = imageViewBox(svg);
  return {
    card: id, file: path.relative(ROOT, out), generator: path.relative(ROOT, file), changed,
    bytes: Buffer.byteLength(svg), viewBox: `${vb.width} x ${vb.height}`, title: imageTitle(svg),
  };
}

const argv = process.argv.slice(2);
const docker = argv.includes('--docker');
const all = argv.includes('--all');
const ids = argv.filter((a) => !a.startsWith('--')).map(Number);
if ((!all && !ids.length) || ids.some((i) => !Number.isInteger(i) || i <= 0)) {
  console.error('usage: node svg-tools/build.mjs [--docker] (<card id> ... | --all)');
  process.exit(2);
}
const fc = new FlashcardsTree();
const generators = generatorFiles(TOOLS);
let failed = 0;
try {
  for (const id of all ? [...generators.keys()].sort((a, b) => a - b) : ids) {
    try {
      console.log(JSON.stringify(build(fc, id, generators, { docker })));
    } catch (e) {
      failed += 1;
      console.error(e.message);
    }
  }
} finally {
  fc.close();
}
process.exitCode = failed ? 1 : 0;
