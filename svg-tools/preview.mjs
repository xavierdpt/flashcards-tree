#!/usr/bin/env node
// Render card images to PNG, to look at them before committing (svg_images.md):
//
//   bin/node svg-tools/preview.mjs <key> [...] [--width 300] [--scale 2]     (key: 12, 12-q, 12-a)
//
// Writes work/svg-preview/<key>.png: the image at the width it gets on a phone (300 CSS px by
// default, the content width of a card on a 390 px screen) and pixel density (2x).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOOLS = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(TOOLS);
const require = createRequire(path.join(TOOLS, 'node', 'package.json'));
const { Resvg } = require('@resvg/resvg-js');

const argv = process.argv.slice(2);
const opt = (name, def) => {
  const i = argv.indexOf(`--${name}`);
  if (i < 0) return def;
  const v = Number(argv[i + 1]);
  argv.splice(i, 2);
  return v;
};
const width = opt('width', 300);
const scale = opt('scale', 2);
const ids = argv;
if (!ids.length || ids.some((k) => !/^[1-9]\d*(-q|-a)?$/.test(k))) {
  console.error('usage: bin/node svg-tools/preview.mjs <card id>[-q|-a] [...] [--width 300] [--scale 2]');
  process.exit(2);
}
const outDir = path.join(ROOT, 'work', 'svg-preview');
fs.mkdirSync(outDir, { recursive: true });
for (const id of ids) {
  const file = path.join(ROOT, 'svg', `${id}.svg`);
  if (!fs.existsSync(file)) { console.error(`${file} does not exist: build it first`); process.exitCode = 1; continue; }
  const png = new Resvg(fs.readFileSync(file, 'utf8'), {
    fitTo: { mode: 'width', value: Math.round(width * scale) },
    background: '#ffffff',
    font: { loadSystemFonts: true, defaultFontFamily: 'DejaVu Sans' },
  }).render().asPng();
  const out = path.join(outDir, `${id}.png`);
  fs.writeFileSync(out, png);
  console.log(out);
}
