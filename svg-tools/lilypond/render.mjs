#!/usr/bin/env node
// Engrave a LilyPond generator into a card image (svg_images.md, README.md of this folder):
//
//   node svg-tools/lilypond/render.mjs <generator.ly>   prints the finished SVG on stdout
//
// svg-tools/build.mjs runs it for every generators/<key>.ly. It runs LilyPond (installed on the
// host) with the SVG backend, on a page that lib/card.ily fits to the music, then turns its output
// into an image that
// follows the rules of shared/svg-image.js:
//   - the 320-unit canvas: viewBox "0 0 320 H", width/height in px, 8 units of margin;
//   - a <title> taken from the generator's first "% title: ..." line (the alternative text);
//   - the palette's text colour instead of currentColor (an <img> has no colour to inherit);
//   - noteheads coloured in the source (\tweak color) keep their colour;
//   - nothing external (point-and-click links are turned off).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CANVAS = 320;
export const MARGIN = 8;
const TEXT = '#162142'; // palette.text in svg-tools/node/lib/svg.mjs

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The alternative text of a generator: its first "% title: ..." comment. */
export function lilyTitle(source) {
  return /^%+\s*title:\s*(.+)$/m.exec(source)?.[1].trim() ?? '';
}

/** Replace currentColor by the colour of the enclosing <g color="rgb(..%)"> group, or the text colour. */
function resolveColours(svg) {
  const stack = [TEXT];
  return svg.replace(/<g\b[^>]*>|<\/g>|currentColor/g, (m) => {
    if (m === 'currentColor') return stack.at(-1);
    if (m === '</g>') { stack.pop(); return m; }
    if (m.endsWith('/>')) return m;
    const rgb = /\bcolor="rgb\(([\d.]+)%, *([\d.]+)%, *([\d.]+)%\)"/.exec(m);
    stack.push(rgb ? `#${rgb.slice(1).map((v) => Math.round(Number(v) * 2.55).toString(16).padStart(2, '0')).join('')}` : stack.at(-1));
    return m.replace(/ color="[^"]*"/, '');
  });
}

/** Turn LilyPond's cropped SVG into a card image (see the header). */
export function toCardSvg(lily, title) {
  const root = /<svg\b[^>]*>/.exec(lily);
  if (!root) throw new Error('LilyPond wrote no <svg> element');
  const vb = /viewBox="([^"]+)"/.exec(root[0])?.[1].trim().split(/[\s,]+/).map(Number);
  if (!vb || vb.length !== 4 || vb.some((n) => !Number.isFinite(n))) throw new Error('LilyPond SVG without a usable viewBox');
  const [x, y, w, h] = vb;
  const k = (CANVAS - 2 * MARGIN) / w;
  const height = Math.ceil(h * k + 2 * MARGIN);
  const body = resolveColours(lily.slice(root.index + root[0].length, lily.lastIndexOf('</svg>')))
    .replace(/<a\b[^>]*>|<\/a>/g, '')
    .trim();
  const f = (n) => Number(n.toFixed(4));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS}" height="${height}" viewBox="0 0 ${CANVAS} ${height}">
<title>${esc(title)}</title>
<rect width="${CANVAS}" height="${height}" fill="#ffffff"/>
<g transform="translate(${MARGIN} ${MARGIN}) scale(${f(k)}) translate(${f(-x)} ${f(-y)})" fill="${TEXT}">
${body}
</g>
</svg>
`;
}

/** Engrave `file` and return the card image. */
export function render(file) {
  const source = fs.readFileSync(file, 'utf8');
  const title = lilyTitle(source);
  if (!title) throw new Error(`${file}: no "% title: ..." line (the image's alternative text)`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-lily-'));
  try {
    const out = path.join(tmp, 'card');
    const res = spawnSync('lilypond', ['-dbackend=svg', '-dno-point-and-click', '--loglevel=WARNING',
      '-I', path.join(HERE, 'lib'), '-o', out, path.resolve(file)], { encoding: 'utf8' });
    if (res.error) throw new Error(`cannot run lilypond: ${res.error.message}`);
    // the SVG backend always warns that it cannot also write PNG and PDF: not worth showing
    const stderr = res.stderr.split('\n').filter((l) => l && !/ignoring unsupported formats/.test(l)).join('\n');
    if (stderr) process.stderr.write(`${stderr}\n`);
    if (res.status !== 0) throw new Error(`lilypond exited with status ${res.status}`);
    const page = `${out}.svg`;
    if (!fs.existsSync(page)) {
      throw new Error('lilypond wrote no single-page SVG: include "card.ily" (it fits the page to the music)');
    }
    return toCardSvg(fs.readFileSync(page, 'utf8'), title);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) {
    console.error('usage: node svg-tools/lilypond/render.mjs <generator.ly>');
    process.exit(2);
  }
  try {
    process.stdout.write(render(file));
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
