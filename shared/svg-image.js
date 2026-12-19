// Card illustrations: one SVG file per card, svg/<card id>.svg, shown under the explanation (see
// svg_images.md). Card ids never change and are never reused (AUTOINCREMENT), so a file keeps its
// name when its card moves to another deck.
//
// This module holds the rules every image must follow, shared by svg-tools/build.mjs (which
// writes the files), FlashcardsTree.check() and the site export. Node-only (reads files).
import fs from 'node:fs';
import path from 'node:path';

export const IMAGE_FILE_RE = /^([1-9]\d*)\.svg$/;
/** Ecosystem folders under svg-tools/ and the generator extension each one runs. */
export const GENERATOR_KINDS = { node: ['.mjs'], python: ['.py'], shell: ['.sh'] };

/** Card ids of the images in `dir` (a Set; empty if the folder does not exist). */
export function imageIds(dir) {
  if (!dir || !fs.existsSync(dir)) return new Set();
  return new Set(fs.readdirSync(dir).map((f) => IMAGE_FILE_RE.exec(f)?.[1]).filter(Boolean).map(Number));
}

/** Generator files under svg-tools: Map card id -> [absolute paths] (more than one is a problem). */
export function generatorFiles(toolsDir) {
  const out = new Map();
  if (!toolsDir) return out;
  for (const [kind, exts] of Object.entries(GENERATOR_KINDS)) {
    const dir = path.join(toolsDir, kind, 'generators');
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      const ext = path.extname(f);
      const id = /^([1-9]\d*)$/.exec(path.basename(f, ext))?.[1];
      if (!id || !exts.includes(ext)) continue;
      const list = out.get(Number(id)) ?? [];
      list.push(path.join(dir, f));
      out.set(Number(id), list);
    }
  }
  return out;
}

const attr = (tag, name) => new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`).exec(tag)?.slice(2).find((v) => v !== undefined);

/** The opening <svg ...> tag of the document, or null. */
function rootTag(svg) {
  const body = svg.replace(/^\uFEFF?\s*(<\?xml[^>]*\?>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE[^>]*>\s*)?/i, '');
  const m = /^<svg\b[^>]*>/i.exec(body);
  return m ? m[0] : null;
}

/** The text of the root's <title> (the image's alternative text), or ''. */
export function imageTitle(svg) {
  const m = /<svg\b[^>]*>\s*<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(svg);
  if (!m) return '';
  return m[1].replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}

/** viewBox of the root as {x, y, width, height}, or null. */
export function imageViewBox(svg) {
  const tag = rootTag(svg);
  const vb = tag && attr(tag, 'viewBox');
  if (!vb) return null;
  const n = vb.trim().split(/[\s,]+/).map(Number);
  if (n.length !== 4 || n.some((x) => !Number.isFinite(x))) return null;
  return { x: n[0], y: n[1], width: n[2], height: n[3] };
}

/**
 * Problems of an SVG document ([] = fine). The image is shown with <img>, so scripts never run
 * and nothing outside the file loads: these rules keep it self-contained, scalable and accessible.
 */
export function svgProblems(svg) {
  const problems = [];
  const tag = rootTag(svg);
  if (!tag) return ['the document does not start with an <svg> element'];
  if (attr(tag, 'xmlns') !== 'http://www.w3.org/2000/svg') problems.push('the root <svg> needs xmlns="http://www.w3.org/2000/svg"');
  const vb = imageViewBox(svg);
  if (!vb) problems.push('the root <svg> needs a viewBox="x y width height"');
  else if (vb.width <= 0 || vb.height <= 0) problems.push('the viewBox width and height must be positive');
  else {
    const ratio = vb.height / vb.width;
    if (ratio > 1.5) problems.push(`the image is too tall for a phone: height/width is ${ratio.toFixed(2)} (max 1.5)`);
    if (ratio < 0.2) problems.push(`the image is too flat: height/width is ${ratio.toFixed(2)} (min 0.2)`);
  }
  for (const a of ['width', 'height']) {
    const v = attr(tag, a);
    if (v !== undefined && !/^\d+(\.\d+)?(px)?$/.test(v.trim())) problems.push(`the root ${a} must be a number of px (or absent), not "${v}"`);
  }
  if (!imageTitle(svg)) problems.push('the first child of the root must be a non-empty <title> (the alternative text)');
  if (/<script\b/i.test(svg)) problems.push('no <script>');
  if (/<foreignObject\b/i.test(svg)) problems.push('no <foreignObject> (typeset maths to paths: svg-tools/node/lib/tex.mjs)');
  if (/\son[a-z]+\s*=/i.test(svg)) problems.push('no event handler attributes (on...)');
  if (/(?:href|src)\s*=\s*["']\s*(?!#|data:image\/)[^"']/i.test(svg)) problems.push('no external references (href/src other than "#..." or data:image/)');
  if (/@import|url\(\s*["']?(?!#)/i.test(svg)) problems.push('no @import or url(...) other than url(#...)');
  return problems;
}

/** Short content hash, used to bust browser caches when an image changes. */
export function contentVersion(svg) {
  let h = 2166136261;
  for (let i = 0; i < svg.length; i++) h = Math.imul(h ^ svg.charCodeAt(i), 16777619) >>> 0;
  return h.toString(36);
}
